-- Inside a dungeon or a raid the game tells addons no place, and since Forever's build 71309 (5 December 2026) no
-- distance to a flight master either (Distance.lua). The place is found here from where the game draws its
-- navigation mark on the screen: pins whose place in the world is known (the flight masters, FlightMasters.lua, and
-- places of the map, AreaPOIs.lua) are super-tracked one at a time, the centre of the mark is read for each, and the
-- camera (yaw and pitch, no roll) and the point it turns around, the character, at the end of its boom
-- (GetCameraZoom), are fitted to four to six of those reads. The places found are smoothed, and between two fits the
-- place goes on at the speed found. Distance.lua decides when it runs, keeps what the player tracked and gives it back.
--
-- It gives up for the session when the game hides or refuses what it reads (the mark's centre, whether the mark has a
-- place on the screen or is held at its edge, the camera's zoom, the screen's size: secret, or a call that fails),
-- when a pin cannot be super-tracked at all, and when too few pins are accepted; for the dungeon when no pose is found
-- for a minute.
--
-- Adapted from MapUtils 1.10.8, shared/InstanceMap/instance_pos.lua, Copyright (c) 2026 D4KiR, GPL-3.0 (see
-- THIRD-PARTY-LICENSES): the camera model, the fit of the pose (Levenberg-Marquardt), how the pins in view are chosen,
-- the hops and the reads, how a pose is taken and smoothed, how sure it is. Left out: their map and arrow, the places of
-- the group, leases, the focal length learnt, pins held at the edge of the screen, the camera pushed in by walls, naps,
-- the facing, debug.
local _, ns = ...

local TAXI = Enum and Enum.SuperTrackingMapPinType and Enum.SuperTrackingMapPinType.TaxiNode or 2
local AREAPOI = Enum and Enum.SuperTrackingMapPinType and Enum.SuperTrackingMapPinType.AreaPOI or 0
local MAP_PIN = Enum and Enum.SuperTrackingType and Enum.SuperTrackingType.MapPin or 6
local atan2 = math.atan2 or math.atan
local abs, sqrt, cos, sin, min, max = math.abs, math.sqrt, math.cos, math.sin, math.min, math.max

-- MapUtils' numbers (its KF), those kept. Pixels are those of the interface, as GetCenter tells them.
local KF = {
  rotation = 6, -- pins read in turn
  bootMin = 4, -- reads a pose is fitted to (MapUtils: 3, with the pins held at the edge it reads too)
  obsAge = 0.14, -- seconds a read stays in a fit once the camera is known
  bootAge = 0.40, -- and before
  maxPxRms = 1.8, -- a fit missing its reads by more is not taken
  confirmPx = 0.8, -- sure at once: five reads or more, missed by this at most
  confirmAfter = 2, -- or that many poses in a row
  maxJump = 50, -- yards: a pose farther than this and a run from the last is a jump, taken on its third time
  jumpStrikes = 3,
  loseAfter = 8, -- fits missed in a row: the pins in view are chosen again from nothing
  refuseAfter = 3, -- reads of a pin with no place on the screen: that pin is left out
  drAfter = 0.4, -- seconds the place goes on at the speed found after a fit
  vcap = 40, -- yards a second
  covPx = 0.03, -- the least error of a read, for how sure a pose is
  wander = 0.3, -- yards a second the place may drift standing still, for the smoothing
}
local IDLE = 60 -- seconds without a pose: the game gives too little here (the camera looking down, all the pins out of
-- view), nothing more in this dungeon
local FEW = 8 -- pins left once the refused are out: fewer, nothing more this session

local function IsSecret(v) return issecretvalue ~= nil and issecretvalue(v) == true end

local L = {}
ns.Locator = L

local pool, refused, anchors, cur, current = {}, {}, {}, 0, nil
local waiting, waitFrames, hopAt, beforeU, beforeV, beforeC = false, 0, 0, nil, nil, nil
local obs = {} -- the reads by pin: { a = pin, u, v, t, zoom }
local cam -- the camera once a pose was taken: x, y, z, yaw, pitch, wyaw (yaw a second), t
local camOn -- the camera is known well enough to choose the pins in view
local s -- the character: x, y, z, vx, vy, P (how sure, Filter), and t and rms of the last pose
local confirmed, okCount, rejects, strikes, jumpX, jumpY, jumpT = false, 0, 0, 0, nil, nil, 0
local burst, clampedStreak, blockedUntil, lastPose = 0, 0, 0, 0
local selectT, selectYaw, selectPitch, needReselect = 0, nil, nil, false
local broken -- the game hid or refused a read: nothing more this session
local placeOf = {} -- the last place sure in each instance, to start from on the way back in

-- The pins of ours, by key.
local OURS = {}
local function Key(kind, id) return kind * 100000 + id end
for _, n in ipairs(ns.FLIGHT_MASTERS or {}) do OURS[Key(TAXI, n[1])] = true end
for _, n in ipairs(ns.AREA_POIS or {}) do OURS[Key(AREAPOI, n[1])] = true end
function L.Ours(kind, id) return type(kind) == "number" and type(id) == "number" and OURS[Key(kind, id)] == true end

-- The camera's zoom; a secret or a call that fails breaks it.
local function Zoom()
  local ok, z = pcall(GetCameraZoom)
  if not ok or IsSecret(z) or type(z) ~= "number" or z ~= z or z < 0 then
    broken = true
    return 0
  end
  return z
end

-- The middle of the screen and the focal length, in pixels of the interface: the vertical field of view is 0.6 of
-- the cameraFov setting, as MapUtils measured it.
local function Metrics()
  local okW, w = pcall(GetScreenWidth)
  local okH, h = pcall(GetScreenHeight)
  if not (okW and okH) or IsSecret(w) or IsSecret(h) or type(w) ~= "number" or type(h) ~= "number" or w <= 10 or h <= 10 then
    broken = true
    return
  end
  local get = C_CVar and C_CVar.GetCVar or GetCVar
  local okF, raw = pcall(get, "cameraFov")
  if okF and IsSecret(raw) then
    broken = true
    return
  end
  local fov = okF and tonumber(raw) or nil
  if fov == nil or fov < 40 or fov > 120 then fov = 90 end
  return w * 0.5, h * 0.5, h / (2 * math.tan(math.rad(fov * 0.6) * 0.5)), w, h
end

-- Where a point of the world is on the screen from a camera, and how far ahead of it; nil behind or too near.
local function ProjectPoint(cx, cy, cz, yaw, pitch, cx0, cy0, f, x, y, z)
  local cp, sp = cos(pitch), sin(pitch)
  local cya, sya = cos(yaw), sin(yaw)
  local dx, dy, dz = x - cx, y - cy, z - cz
  local df = dx * cp * cya + dy * cp * sya + dz * sp
  if df <= 5 then return nil, nil, df end
  local dr = dx * sya - dy * cya
  local du = -dx * sp * cya - dy * sp * sya + dz * cp
  return cx0 + f * dr / df, cy0 + f * du / df, df
end

-- The fit: p = north, west, height of the point the camera turns around (the character), yaw and pitch of the
-- camera, and in mode 1 the yaw it turns a second; each read at its own time (tRef the newest) and from the camera
-- at the end of the boom as long as the zoom was then. MapUtils fits the camera's own place and puts the character
-- at the end of the boom after; fitting the character keeps the camera on its orbit while it turns, and the zoom of
-- each read. A prior may pull the place toward where it was expected.
local A, M, aug, g, ju, jv, P, pTry, dp = {}, {}, {}, {}, {}, {}, {}, {}, {}
for i = 1, 36 do A[i], M[i] = 0, 0 end
for i = 1, 42 do aug[i] = 0 end
for i = 1, 6 do g[i], ju[i], jv[i], P[i], pTry[i], dp[i] = 0, 0, 0, 0, 0, 0 end

local function SolveN(Am, gv, n, out)
  local cols = n + 1
  for r = 0, n - 1 do
    for c = 1, n do aug[r * cols + c] = Am[r * n + c] end
    aug[r * cols + cols] = gv[r + 1]
  end
  for c = 1, n do
    local pivRow, pivAbs = c, abs(aug[(c - 1) * cols + c])
    for r = c + 1, n do
      local v = abs(aug[(r - 1) * cols + c])
      if v > pivAbs then pivRow, pivAbs = r, v end
    end
    if pivAbs < 1e-16 then return false end
    if pivRow ~= c then
      local r1, r2 = (c - 1) * cols, (pivRow - 1) * cols
      for k = 1, cols do aug[r1 + k], aug[r2 + k] = aug[r2 + k], aug[r1 + k] end
    end
    local r1 = (c - 1) * cols
    local piv = aug[r1 + c]
    for r = 1, n do
      if r ~= c then
        local r2 = (r - 1) * cols
        local fac = aug[r2 + c] / piv
        if fac ~= 0 then
          for k = c, cols do aug[r2 + k] = aug[r2 + k] - fac * aug[r1 + k] end
        end
      end
    end
  end
  for i = 1, n do
    local v = aug[(i - 1) * cols + cols] / aug[(i - 1) * cols + i]
    if v ~= v or abs(v) > 1e12 then return false end
    out[i] = v
  end
  return true
end

local function EvalCost(list, n, p, cx0, cy0, f, tRef, mode, prior)
  local cx, cy, cz, yaw0, pitch = p[1], p[2], p[3], p[4], p[5]
  local wyaw = mode == 1 and p[6] or 0
  local cp, sp = cos(pitch), sin(pitch)
  local cost = 0
  for i = 1, n do
    local r = list[i]
    local a = r.a
    local yaw = yaw0 + wyaw * (r.t - tRef)
    local cya, sya = cos(yaw), sin(yaw)
    local zc = r.zoom * cp
    local dx, dy, dz = a.x - cx - r.ox + zc * cya, a.y - cy - r.oy + zc * sya, a.z - cz + r.zoom * sp
    local df = dx * cp * cya + dy * cp * sya + dz * sp
    if df <= 5 then return nil end
    local inv = f / df
    local eu = (cx0 + (dx * sya - dy * cya) * inv) - r.u
    local ev = (cy0 + (-dx * sp * cya - dy * sp * sya + dz * cp) * inv) - r.v
    cost = cost + eu * eu + ev * ev
  end
  if prior then
    local dpx, dpy, dpz = cx - prior.x, cy - prior.y, cz - prior.z
    cost = cost + prior.wxy * (dpx * dpx + dpy * dpy) + prior.wz * dpz * dpz
  end
  return cost
end

local function AccumNormal(list, n, p, cx0, cy0, f, tRef, mode, prior)
  local dim = mode == 1 and 6 or 5
  for i = 1, dim * dim do A[i] = 0 end
  for i = 1, dim do g[i] = 0 end
  local cx, cy, cz, yaw0, pitch = p[1], p[2], p[3], p[4], p[5]
  local wyaw = mode == 1 and p[6] or 0
  local cp, sp = cos(pitch), sin(pitch)
  local cost = 0
  for i = 1, n do
    local r = list[i]
    local a = r.a
    local dt = r.t - tRef
    local yaw = yaw0 + wyaw * dt
    local cya, sya = cos(yaw), sin(yaw)
    local fx, fy, fz = cp * cya, cp * sya, sp
    local rx, ry = sya, -cya
    local ux, uy, uz = -sp * cya, -sp * sya, cp
    local Z = r.zoom
    local dx, dy, dz = a.x - cx - r.ox + Z * fx, a.y - cy - r.oy + Z * fy, a.z - cz + Z * fz
    local df = dx * fx + dy * fy + dz * fz
    if df <= 5 then return nil end
    local dr = dx * rx + dy * ry
    local du = dx * ux + dy * uy + dz * uz
    local inv = 1 / df
    local su, sv = f * dr * inv, f * du * inv
    ju[1] = (-f * rx + su * fx) * inv
    ju[2] = (-f * ry + su * fy) * inv
    ju[3] = (su * fz) * inv
    ju[4] = (f * (cp * df - sp * du - Z * cp) + su * cp * dr) * inv
    ju[5] = (-su * du) * inv
    jv[1] = (-f * ux + sv * fx) * inv
    jv[2] = (-f * uy + sv * fy) * inv
    jv[3] = (-f * uz + sv * fz) * inv
    jv[4] = (f * sp * dr + sv * cp * dr) * inv
    jv[5] = (f * (Z - df) - sv * du) * inv
    if mode == 1 then ju[6], jv[6] = ju[4] * dt, jv[4] * dt end
    local eu, ev = (cx0 + su) - r.u, (cy0 + sv) - r.v
    cost = cost + eu * eu + ev * ev
    for ai = 1, dim do
      local jua, jva = ju[ai], jv[ai]
      g[ai] = g[ai] - (jua * eu + jva * ev)
      local row = (ai - 1) * dim
      for bi = ai, dim do A[row + bi] = A[row + bi] + jua * ju[bi] + jva * jv[bi] end
    end
  end
  for ai = 1, dim do
    local row = (ai - 1) * dim
    for bi = 1, ai - 1 do A[row + bi] = A[(bi - 1) * dim + ai] end
  end
  if prior then
    local wx, wz = prior.wxy, prior.wz
    A[1] = A[1] + wx
    A[dim + 2] = A[dim + 2] + wx
    A[2 * dim + 3] = A[2 * dim + 3] + wz
    local dpx, dpy, dpz = cx - prior.x, cy - prior.y, cz - prior.z
    g[1], g[2], g[3] = g[1] - wx * dpx, g[2] - wx * dpy, g[3] - wz * dpz
    cost = cost + wx * (dpx * dpx + dpy * dpy) + wz * dpz * dpz
  end
  return cost
end

-- Levenberg-Marquardt from a pose; the pose found and how far, on the average, it misses the reads (pixels).
local function FitPnP(list, n, cx, cy, cz, yaw, pitch, cx0, cy0, f, tRef, mode, wyaw, prior)
  local dim = mode == 1 and 6 or 5
  P[1], P[2], P[3], P[4], P[5], P[6] = cx, cy, cz, yaw, pitch, mode == 1 and (wyaw or 0) or 0
  local cost = AccumNormal(list, n, P, cx0, cy0, f, tRef, mode, prior)
  if cost == nil then return nil end
  local lam = 1e-2
  for _ = 1, 30 do
    local moved = false
    for _ = 1, 10 do
      for i = 1, dim * dim do M[i] = A[i] end
      for d = 1, dim do
        local idx = (d - 1) * dim + d
        M[idx] = M[idx] + lam * max(A[idx], 1e-6)
      end
      if SolveN(M, g, dim, dp) then
        for d = 1, dim do pTry[d] = P[d] + dp[d] end
        if dim < 6 then pTry[6] = 0 end
        local nc = abs(pTry[5]) < 1.54 and abs(pTry[6]) < 12 and EvalCost(list, n, pTry, cx0, cy0, f, tRef, mode, prior) or nil
        if nc ~= nil and nc < cost then
          local step = dp[1] * dp[1] + dp[2] * dp[2] + dp[3] * dp[3] + 1e4 * (dp[4] * dp[4] + dp[5] * dp[5])
          for d = 1, dim do P[d] = pTry[d] end
          cost = nc
          lam = max(lam * 0.25, 1e-8)
          moved = step > 1e-6
          break
        end
      end
      lam = lam * 8
      if lam > 1e10 then break end
    end
    if not moved then break end
    cost = AccumNormal(list, n, P, cx0, cy0, f, tRef, mode, prior)
    if cost == nil then return nil end
  end
  if abs(P[1]) > 25000 or abs(P[2]) > 25000 or abs(P[3]) > 6000 then return nil end
  local pix = EvalCost(list, n, P, cx0, cy0, f, tRef, mode, nil)
  if pix == nil then return nil end
  return P[1], P[2], P[3], P[4], P[5], sqrt(pix / (2 * n)), P[6]
end

-- How sure the character's place is: its covariance from the fit's normal matrix and its error in pixels (MapUtils'
-- PoseCov), in yards squared: north-north, north-west, north-height, west-west, west-height, height-height. Far pins
-- seen from inside a dungeon fix the place across the view well and along it poorly.
local E, X = { {}, {}, {} }, { {}, {}, {} }
local function Cov(list, n, cx, cy, cz, yaw, pitch, wyaw, rms, cx0, cy0, f, tRef, mode)
  P[1], P[2], P[3], P[4], P[5], P[6] = cx, cy, cz, yaw, pitch, wyaw or 0
  if AccumNormal(list, n, P, cx0, cy0, f, tRef, mode, nil) == nil then return end
  local dim = mode == 1 and 6 or 5
  for d = 1, dim do A[(d - 1) * dim + d] = A[(d - 1) * dim + d] + 1e-6 end
  for k = 1, 3 do
    for d = 1, dim do E[k][d] = 0 end
    E[k][k] = 1
    if not SolveN(A, E[k], dim, X[k]) then return end
  end
  local s2 = max(rms, KF.covPx) ^ 2
  return { s2 * X[1][1], s2 * X[1][2], s2 * X[1][3], s2 * X[2][2], s2 * X[2][3], s2 * X[3][3] }
end

-- The pins, spread by the way they lie from (cx, cy): one from each sixteenth of the circle in turn.
local ORDER = { 1, 9, 5, 13, 3, 11, 7, 15, 2, 10, 6, 14, 4, 12, 8, 16 }
local function BuildPool(cx, cy)
  local buckets = {}
  for i = 1, 16 do buckets[i] = {} end
  local function Add(kind, list)
    for _, n in ipairs(list or {}) do
      local key = Key(kind, n[1])
      if not refused[key] then
        local b = math.floor(((atan2(n[3] - cy, n[2] - cx) + math.pi) / (2 * math.pi)) * 16) % 16 + 1
        local l = buckets[b]
        l[#l + 1] = { key = key, kind = kind, id = n[1], x = n[2], y = n[3], z = n[4], misses = 0 }
      end
    end
  end
  Add(TAXI, ns.FLIGHT_MASTERS)
  Add(AREAPOI, ns.AREA_POIS)
  pool = {}
  local idx, added = 1, true
  while added do
    added = false
    for oi = 1, 16 do
      local p = buckets[ORDER[oi]][idx]
      if p then
        pool[#pool + 1] = p
        added = true
      end
    end
    idx = idx + 1
  end
end

-- Where the character was last: this place, the last sure one in this instance, or the middle of the world.
local function Ref()
  if s then return s.x, s.y, s.z end
  local inst = select(3, ns.Instance())
  local last = inst and placeOf[inst]
  if last then return last[1], last[2], last[3] end
  return 0, 0, 0
end

-- With no camera known: the pins ahead of where it looked last first, the lowest first, then the others.
local function RescanList()
  if not cam then
    local list = {}
    for i = 1, #pool do list[i] = pool[i] end
    return list
  end
  local rx, ry, rz = Ref()
  local ahead, rest = {}, {}
  for _, a in ipairs(pool) do
    local dx, dy = a.x - rx, a.y - ry
    local az = atan2(dy, dx)
    if abs(atan2(sin(az - cam.yaw), cos(az - cam.yaw))) <= 1.40 then
      ahead[#ahead + 1] = { a = a, el = (a.z - rz) / max(1, sqrt(dx * dx + dy * dy)) }
    else
      rest[#rest + 1] = a
    end
  end
  table.sort(ahead, function(p, q) return p.el < q.el end)
  local list = {}
  for i, c in ipairs(ahead) do list[i] = c.a end
  for _, a in ipairs(rest) do list[#list + 1] = a end
  return list
end

-- The pins to read in turn: with the camera known, those it shows, the farthest apart on the screen first; with too
-- few in view, those nearest to it too, outside the edge (MapUtils reads all the others then).
local function ChooseVisible(now)
  selectT, needReselect = now, false
  selectYaw, selectPitch = cam and cam.yaw, cam and cam.pitch
  cur = 0
  local cx0, cy0, f, w, h = Metrics()
  if not (camOn and cx0) then
    anchors = RescanList()
    return
  end
  -- Where the camera will look a moment from now, when it turns: the pins still in view then.
  local yaw = cam.yaw + cam.wyaw * min(1, now - cam.t + 0.15)
  local vis, near = {}, {}
  for _, a in ipairs(pool) do
    local pu, pv, df = ProjectPoint(cam.x, cam.y, cam.z, yaw, cam.pitch, cx0, cy0, f, a.x, a.y, a.z)
    if pu then
      local out = max(abs(pu - cx0) / w, abs(pv - cy0) / h)
      if out < 0.46 then vis[#vis + 1] = { a = a, u = pu, v = pv, df = df } end
      near[#near + 1] = { a = a, out = out }
    end
  end
  local list = {}
  if #vis < KF.bootMin then
    table.sort(near, function(p, q) return p.out < q.out end)
    for i = 1, min(KF.rotation, #near) do list[i] = near[i].a end
    anchors = list
    return
  end
  local topSafe = h * 0.90
  local function TakeExtreme(better, pred)
    local best
    for _, c in ipairs(vis) do
      if not c.taken and (pred == nil or pred(c)) and (best == nil or better(c, best)) then best = c end
    end
    if best == nil and pred then
      for _, c in ipairs(vis) do if not c.taken and (best == nil or better(c, best)) then best = c end end
    end
    if best then
      best.taken = true
      list[#list + 1] = best.a
    end
  end
  local function BelowTop(c) return c.v < topSafe end
  TakeExtreme(function(p, q) return p.df < q.df end)
  TakeExtreme(function(p, q) return p.v < q.v end)
  TakeExtreme(function(p, q) return p.u < q.u end, BelowTop)
  TakeExtreme(function(p, q) return p.u > q.u end, BelowTop)
  TakeExtreme(function(p, q) return p.v > q.v end, BelowTop)
  for _, c in ipairs(vis) do
    if #list >= KF.rotation then break end
    if not c.taken then
      c.taken = true
      list[#list + 1] = c.a
    end
  end
  anchors = list
end

-- The first pin with a place on the screen, the camera not yet known: the pins that lie near it, as seen from where
-- the character was last, are read next, the farthest apart first.
local function PrioritizeNear(target)
  local rx, ry, rz = Ref()
  local base = atan2(target.y - ry, target.x - rx)
  local near, far = {}, {}
  for _, a in ipairs(pool) do
    if a.key ~= target.key then
      local dx, dy = a.x - rx, a.y - ry
      local da = atan2(sin(atan2(dy, dx) - base), cos(atan2(dy, dx) - base))
      if abs(da) <= 1.35 then
        local dh = sqrt(dx * dx + dy * dy)
        near[#near + 1] = { a = a, el = (a.z - rz) / max(1, dh), da = da, dh = dh }
      else
        far[#far + 1] = a
      end
    end
  end
  if #near < KF.bootMin - 1 then return end
  local list = {}
  local function Take(better)
    local best
    for _, c in ipairs(near) do if not c.taken and (best == nil or better(c, best)) then best = c end end
    if best then
      best.taken = true
      list[#list + 1] = best.a
    end
  end
  Take(function(p, q) return p.dh < q.dh end)
  Take(function(p, q) return p.el < q.el end)
  Take(function(p, q) return p.da < q.da end)
  Take(function(p, q) return p.da > q.da end)
  Take(function(p, q) return p.el < q.el end)
  list[#list + 1] = target
  table.sort(near, function(p, q) return abs(p.da) < abs(q.da) end)
  for _, c in ipairs(near) do if not c.taken then list[#list + 1] = c.a end end
  for _, a in ipairs(far) do list[#list + 1] = a end
  anchors, cur = list, 0
end

-- Where the game draws the mark for the pin tracked: u, v and whether it is held at the edge; nothing when it has no
-- place on the screen. A secret or a call that fails breaks it.
local function ReadScreen()
  local nav = C_Navigation
  local okV, valid = pcall(nav.HasValidScreenPosition)
  if not okV or IsSecret(valid) then broken = true return end
  if not valid then return end
  local okC, clamped = pcall(nav.WasClampedToScreen)
  if not okC or IsSecret(clamped) then broken = true return end
  local okF, frame = pcall(nav.GetFrame)
  if not okF then broken = true return end
  if frame == nil then return end
  local okP, u, v = pcall(frame.GetCenter, frame)
  if not okP or IsSecret(u) or IsSecret(v) then broken = true return end
  if type(u) ~= "number" or type(v) ~= "number" or u ~= u or v ~= v then return nil, nil, clamped == true end
  return u, v, clamped == true
end

-- Whether the game follows the pin: another kind of tracking above map pins, or another pin.
local function PinState(a)
  local st = C_SuperTrack
  if st.GetHighestPrioritySuperTrackingType then
    local ok, top = pcall(st.GetHighestPrioritySuperTrackingType)
    if ok and top ~= nil and not IsSecret(top) and top ~= MAP_PIN then return "outranked" end
  end
  local ok, kind, id = pcall(st.GetSuperTrackedMapPin)
  if ok and id ~= nil and (kind ~= a.kind or id ~= a.id) then return "refused" end
  return "ok"
end

local function Refuse(a, now)
  refused[a.key] = true
  obs[a.key] = nil
  BuildPool(Ref())
  if #pool < FEW then
    broken = true
    return
  end
  ChooseVisible(now)
end

local function Hop(now)
  if #anchors == 0 then ChooseVisible(now) end
  if #anchors == 0 then
    broken = true
    return
  end
  cur = cur % #anchors + 1
  local a = anchors[cur]
  beforeU, beforeV, beforeC = ReadScreen()
  if broken then return end
  hopAt, waitFrames, current = now, 0, a
  if not pcall(C_SuperTrack.SetSuperTrackedMapPin, a.kind, a.id) then
    broken = true
    return
  end
  local state = PinState(a)
  if state == "outranked" then
    blockedUntil = now + 1.5
  elseif state == "refused" then
    Refuse(a, now)
  else
    waiting = true
  end
end

-- Each read moved by the run of the character between it and the newest.
local function SetObsOffsets(list, n, tRef)
  local vx, vy = 0, 0
  if s then vx, vy = s.vx, s.vy end
  for i = 1, n do
    local r = list[i]
    r.ox, r.oy = vx * (r.t - tRef), vy * (r.t - tRef)
  end
end

-- The character's speed, as the game tells it; nil when it does not.
local function Speed()
  local ok, v = pcall(GetUnitSpeed, "player")
  if ok and type(v) == "number" and not IsSecret(v) and v == v and v >= 0 then return v end
end

-- The place is smoothed by a Kalman filter on north, west and height: each pose a measure with the covariance it has
-- (Cov), the place before carried on at the speed found and made less sure by a few yards a second, more when running.
-- A pose far off what was expected (four times its spread, and three yards) is left out, and taken the third time in
-- a row near the same place, the place before then made less sure at once. In place of MapUtils' GainStep and its
-- checks of weak poses, the same ideas.
local IDX = { { 1, 2, 3 }, { 2, 4, 5 }, { 3, 5, 6 } }
local Si, K = {}, { {}, {}, {} }
local odd, oddN = nil, 0 -- the last pose far off what was expected, how far, and how many in a row
local function Inverse(S)
  local c11, c12, c13 = S[4] * S[6] - S[5] * S[5], S[3] * S[5] - S[2] * S[6], S[2] * S[5] - S[3] * S[4]
  local det = S[1] * c11 + S[2] * c12 + S[3] * c13
  if det ~= det or det <= 1e-12 then return false end
  Si[1], Si[2], Si[3] = c11 / det, c12 / det, c13 / det
  Si[4], Si[5], Si[6] = (S[1] * S[6] - S[3] * S[3]) / det, (S[2] * S[3] - S[1] * S[5]) / det, (S[1] * S[4] - S[2] * S[2]) / det
  return true
end
local function Filter(e, R, q)
  local P = s.P
  for i = 1, 3 do P[IDX[i][i]] = P[IDX[i][i]] + q end
  local S = {}
  for i = 1, 6 do S[i] = P[i] + R[i] end
  if not Inverse(S) then return false end
  local d2 = 0
  for i = 1, 3 do for j = 1, 3 do d2 = d2 + e[i] * Si[IDX[i][j]] * e[j] end end
  local m = e[1] * e[1] + e[2] * e[2] + e[3] * e[3]
  if d2 > 16 and m > 9 then
    local coherent = odd and sqrt((e[1] - odd[1]) ^ 2 + (e[2] - odd[2]) ^ 2 + (e[3] - odd[3]) ^ 2) < 5
    odd, oddN = e, coherent and oddN + 1 or 1
    if oddN < 3 then
      for i = 1, 3 do P[IDX[i][i]] = P[IDX[i][i]] - q end
      return "odd"
    end
    for i = 1, 3 do P[IDX[i][i]], S[IDX[i][i]] = P[IDX[i][i]] + m, S[IDX[i][i]] + m end
    if not Inverse(S) then return false end
  end
  for i = 1, 3 do
    for j = 1, 3 do
      local acc = 0
      for k = 1, 3 do acc = acc + P[IDX[i][k]] * Si[IDX[k][j]] end
      K[i][j] = acc
    end
  end
  odd, oddN = nil, 0
  local dx = { 0, 0, 0 }
  for i = 1, 3 do for j = 1, 3 do dx[i] = dx[i] + K[i][j] * e[j] end end
  local nP = {}
  for i = 1, 3 do
    for j = i, 3 do
      local acc = 0
      for k = 1, 3 do acc = acc + K[i][k] * P[IDX[k][j]] end
      nP[IDX[i][j]] = P[IDX[i][j]] - acc
    end
  end
  s.P = nP
  return dx[1], dx[2], dx[3]
end

-- A pose found: the character at the end of the boom, smoothed with the place before and its speed.
local function AcceptPose(px, py, pz, yaw, pitch, wyaw, rms, n, now, R, zoom)
  local wasCamOn = camOn
  if not s then
    s = { x = px, y = py, z = pz, vx = 0, vy = 0, P = { R[1], R[2], R[3], R[4], R[5], R[6] } }
    confirmed, okCount, strikes = n >= 5 and rms <= KF.confirmPx, 1, 0
  else
    local dt = max(now - s.t, 0.001)
    local ahead = min(dt, 0.5)
    local bx, by, bz = s.x + s.vx * ahead, s.y + s.vy * ahead, s.z
    local dist = sqrt((px - bx) ^ 2 + (py - by) ^ 2 + (pz - bz) ^ 2)
    local told = Speed()
    local spd = told or sqrt(s.vx * s.vx + s.vy * s.vy)
    if confirmed and not wasCamOn and n < 5 and dist > 12 then return end -- a fit from nothing on four reads, far off
    if not confirmed and dist > 20 then
      -- Not yet sure, and far from the pose before: from this one again.
      s.x, s.y, s.z, s.vx, s.vy, okCount = px, py, pz, 0, 0, 1
      s.P = { R[1], R[2], R[3], R[4], R[5], R[6] }
    elseif confirmed and dist > max(KF.maxJump, (spd + 15) * dt) then
      -- A jump: taken when the same place comes three times in a row from clean fits (a portal, a fall), not for
      -- one bad fit.
      if not ((n >= 5 and rms <= 1.0) or (n >= 4 and rms <= 0.5)) then return end
      local coherent = jumpX and now - jumpT < 1.5 and sqrt((px - jumpX) ^ 2 + (py - jumpY) ^ 2) < 25
      strikes = coherent and strikes + 1 or 1
      if not coherent then jumpX, jumpY = px, py end
      jumpT = now
      if strikes < KF.jumpStrikes then return end
      strikes, jumpX = 0, nil
      s.x, s.y, s.z, s.vx, s.vy, s.P = px, py, pz, 0, 0, { R[1], R[2], R[3], R[4], R[5], R[6] }
    else
      strikes, jumpX = 0, nil
      local gx, gy, gz = Filter({ px - bx, py - by, pz - bz }, R, (KF.wander + 0.5 * spd) ^ 2 * dt)
      if gx == "odd" then return end
      if not gx then gx, gy, gz = px - bx, py - by, pz - bz end
      local nx, ny, nz = bx + gx, by + gy, bz + gz
      -- The speed from the places found, no faster than the game says the character goes (MapUtils' vlim).
      local vx, vy = (nx - s.x) / dt, (ny - s.y) / dt
      local aVel = min(0.6, dt / (0.25 + dt))
      vx, vy = s.vx + aVel * (vx - s.vx), s.vy + aVel * (vy - s.vy)
      local vm, cap = sqrt(vx * vx + vy * vy), told and told * 1.02 + 0.2 or KF.vcap
      if told == 0 then vx, vy = 0, 0 elseif vm > cap then vx, vy = vx * cap / vm, vy * cap / vm end
      s.vx, s.vy = vx, vy
      s.x, s.y, s.z = nx, ny, nz
      if not confirmed then
        okCount = okCount + 1
        confirmed = okCount >= KF.confirmAfter or (n >= 5 and rms <= KF.confirmPx)
      end
    end
  end
  s.t, s.rms = now, rms
  local cp = cos(pitch)
  cam = cam or {}
  cam.x, cam.y, cam.z = s.x - zoom * cp * cos(yaw), s.y - zoom * cp * sin(yaw), s.z - zoom * sin(pitch)
  cam.yaw, cam.pitch, cam.wyaw, cam.t = yaw, pitch, wyaw or 0, now
  camOn, rejects, lastPose = true, 0, now
  if confirmed then
    local inst = select(3, ns.Instance())
    if inst then placeOf[inst] = { s.x, s.y, s.z } end
  end
  local turned = abs(atan2(sin(yaw - (selectYaw or yaw)), cos(yaw - (selectYaw or yaw)))) > 0.12 or abs(pitch - (selectPitch or pitch)) > 0.10
  local age = now - selectT
  if not wasCamOn or needReselect or (#anchors < KF.rotation and age > 0.35) or (turned and age > 0.20) or age > 2.0 then ChooseVisible(now) end
end

-- A pose from the reads not too old: from where the camera was expected, or else from nothing, trying four ways
-- for the camera to look; then with the worst read left out. Taken if it misses the reads by maxPxRms at most.
local list, sub = {}, {}
local OFFSETS = { 0, 1.0, -1.0, math.pi }
local function Solve(now)
  local cx0, cy0, f = Metrics()
  if not cx0 then return end
  local maxAge = camOn and KF.obsAge or KF.bootAge
  local n, tRef = 0, 0
  for key, r in pairs(obs) do
    if now - r.t > maxAge then
      obs[key] = nil
    else
      n = n + 1
      list[n] = r
      tRef = max(tRef, r.t)
    end
  end
  for i = n + 1, #list do list[i] = nil end
  if n > KF.rotation then
    table.sort(list, function(p, q) return p.t > q.t end)
    for i = KF.rotation + 1, n do
      obs[list[i].a.key] = nil
      list[i] = nil
    end
    n = KF.rotation
  end
  if n < KF.bootMin then return end
  local zoom = Zoom()
  if broken then return end
  SetObsOffsets(list, n, tRef)
  local limit = KF.maxPxRms
  local cx, cy, cz, yaw, pitch, rms, wyaw, mode
  if camOn and now - cam.t < 3.0 then
    local dtCam = max(0, min(0.5, tRef - cam.t))
    local vx, vy = s and s.vx or 0, s and s.vy or 0
    local x0, y0, z0 = s.x + vx * dtCam, s.y + vy * dtCam, s.z
    mode = (abs(cam.wyaw) > 0.05 or sqrt(vx * vx + vy * vy) > 1) and 1 or 0
    -- Turning, the place is pulled toward where it was expected (MapUtils' prior): the reads of a turn hold the
    -- place less. Standing, it is not: the smoothing already holds it, and a pull toward itself would keep an error.
    local prior
    if mode == 1 and confirmed and dtCam < 1.0 then
      prior = { x = x0, y = y0, z = z0, wxy = n >= 5 and 0.002 or 0.02, wz = n >= 5 and 0.01 or 0.08 }
    end
    cx, cy, cz, yaw, pitch, rms, wyaw = FitPnP(list, n, x0, y0, z0, cam.yaw + cam.wyaw * dtCam, cam.pitch, cx0, cy0, f, tRef, mode, cam.wyaw, prior)
    if (cx == nil or rms > limit) and mode == 0 then
      -- The camera may have started turning: its turn a second fitted too.
      local held = confirmed and { x = x0, y = y0, z = z0, wxy = n >= 5 and 0.002 or 0.02, wz = n >= 5 and 0.01 or 0.08 } or nil
      local tx, ty, tz, tyaw, tpitch, trms, tw = FitPnP(list, n, x0, y0, z0, cam.yaw, cam.pitch, cx0, cy0, f, tRef, 1, 0, held)
      if tx and trms < (rms or math.huge) then cx, cy, cz, yaw, pitch, rms, wyaw, mode = tx, ty, tz, tyaw, tpitch, trms, tw, 1 end
    end
  end
  local restarted = cx == nil or rms > limit
  if restarted then
    -- From nothing: the character at the place before, the camera looking at the read nearest the middle of the
    -- screen.
    local x0, y0, z0 = Ref()
    local best, bestD = list[1], math.huge
    for i = 1, n do
      local d2 = (list[i].u - cx0) ^ 2 + (list[i].v - cy0) ^ 2
      if d2 < bestD then best, bestD = list[i], d2 end
    end
    local ba = best.a
    local ddx, ddy, ddz = ba.x - x0, ba.y - y0, ba.z - z0
    local yaw0 = atan2(ddy, ddx)
    local pitch0 = max(-1.3, min(1.3, atan2(ddz, sqrt(ddx * ddx + ddy * ddy)) - atan2(best.v - cy0, f)))
    -- Near the place before, if it was sure; with five reads or more, the camera may be turning too.
    local prior = confirmed and { x = x0, y = y0, z = z0, wxy = 0.01, wz = 0.05 } or nil
    local m0 = n >= 5 and 1 or 0
    local bestRms = math.huge
    for _, off in ipairs(OFFSETS) do
      local tx, ty, tz, tyaw, tpitch, trms, tw = FitPnP(list, n, x0, y0, z0, yaw0 + off, pitch0, cx0, cy0, f, tRef, m0, cam and cam.wyaw or 0, prior)
      if tx and trms < bestRms then
        cx, cy, cz, yaw, pitch, rms, wyaw, mode, bestRms = tx, ty, tz, tyaw, tpitch, trms, tw, m0, trms
        if bestRms <= 1.0 then break end
      end
    end
  end
  if cx and rms > limit and n >= 5 and not restarted then
    -- One read may be off (the mark not yet moved to its pin): the best fit with one left out; not in the frame of a
    -- fit from nothing, which costs enough.
    local bestRms, drop, b = math.huge, nil, nil
    for d = 1, n do
      local k = 0
      for i = 1, n do
        if i ~= d then
          k = k + 1
          sub[k] = list[i]
        end
      end
      local sx, sy, sz, syaw, spitch, srms, sw = FitPnP(sub, k, cx, cy, cz, yaw, pitch, cx0, cy0, f, tRef, mode, wyaw, nil)
      if sx and srms < bestRms then bestRms, drop, b = srms, d, { sx, sy, sz, syaw, spitch, srms, sw } end
    end
    if b and bestRms <= limit then
      obs[list[drop].a.key] = nil
      table.remove(list, drop)
      n = n - 1
      cx, cy, cz, yaw, pitch, rms, wyaw = b[1], b[2], b[3], b[4], b[5], b[6], b[7]
    end
  end
  if cx == nil or rms > limit then
    rejects = rejects + 1
    if rejects >= KF.loseAfter then
      rejects, camOn = 0, false
      for key in pairs(obs) do obs[key] = nil end
      ChooseVisible(now)
    end
    return
  end
  local R = Cov(list, n, cx, cy, cz, yaw, pitch, wyaw, rms, cx0, cy0, f, tRef, mode)
  if not R then return end
  AcceptPose(cx, cy, cz, yaw, pitch, mode == 1 and wyaw or 0, rms, n, now, R, zoom)
end

local function Fresh(now)
  local c = 0
  for _, r in pairs(obs) do if now - r.t <= KF.bootAge then c = c + 1 end end
  return c
end

-- A read of the pin hopped to, with a place on the screen.
local function Take(a, u, v, now)
  local zoom = Zoom()
  if broken then return end
  local first = not camOn and next(obs) == nil
  local r = obs[a.key] or {}
  obs[a.key] = r
  r.a, r.u, r.v, r.t, r.zoom = a, u, v, now, zoom
  burst, clampedStreak = burst + 1, 0
  if first then PrioritizeNear(a) end
  local trigger = camOn and min(#anchors, 5) or KF.bootMin
  if burst >= trigger or (not camOn and Fresh(now) >= KF.bootMin) then
    burst = 0
    Solve(now)
  end
end

-- Whether it can run: the calls it needs are there and none of what it reads is hidden. Asked before anything is
-- pinned, so that what the player tracks is not touched for nothing.
function L.Ready()
  if not (GetCameraZoom and GetScreenWidth and GetScreenHeight and C_Navigation and C_Navigation.GetFrame
    and C_Navigation.HasValidScreenPosition and C_Navigation.WasClampedToScreen and C_SuperTrack and C_SuperTrack.SetSuperTrackedMapPin) then
    return false
  end
  broken = false
  Zoom()
  Metrics()
  ReadScreen()
  return not broken
end

-- From nothing, at the way in: the first pin is super-tracked at once. "broken" when the game refuses it.
function L.Begin(now)
  broken, cam, camOn, s, current = false, nil, false, nil, nil
  confirmed, okCount, rejects, strikes, jumpX = false, 0, 0, 0, nil
  burst, clampedStreak, blockedUntil, lastPose = 0, 0, 0, now
  waiting, obs = false, {}
  BuildPool(Ref())
  if #pool < FEW then return "broken" end
  ChooseVisible(now)
  Hop(now)
  if broken then return "broken" end
end

-- A frame: the mark of the pin hopped to is read, maybe a pose fitted, and the next pin hopped to. "broken" when it
-- is over for the session, "idle" when no pose came for a while.
function L.Step(now)
  if broken then return "broken" end
  if waiting then
    waitFrames = waitFrames + 1
    local a = current
    local u, v, clamped = ReadScreen()
    if broken then return "broken" end
    if not clamped and u == nil then
      -- No place on the screen: the game may be a few frames late; then the pin is passed, and left out after a few.
      if waitFrames < 3 and now - hopAt < 0.12 then return end
      waiting = false
      if PinState(a) == "outranked" then
        blockedUntil = now + 1.5
      else
        a.misses = a.misses + 1
        if a.misses >= KF.refuseAfter then Refuse(a, now) end
      end
    else
      -- The mark where it was before the hop: the game has not moved it yet.
      local same = u ~= nil and beforeU ~= nil and clamped == (beforeC == true) and abs(u - beforeU) < 0.005 and abs(v - beforeV) < 0.005
      if same and waitFrames < 2 then return end
      waiting, a.misses = false, 0
      if not clamped then
        Take(a, u, v, now)
      else
        obs[a.key] = nil
        if camOn then
          needReselect, clampedStreak = true, clampedStreak + 1
          if clampedStreak >= 4 then
            camOn, clampedStreak = false, 0
            ChooseVisible(now)
          elseif now - selectT > 0.2 then
            ChooseVisible(now) -- the camera turned on since the pins were chosen
          end
        end
      end
    end
    if broken then return "broken" end
  end
  if now - lastPose > IDLE then return "idle" end
  if camOn and now - cam.t > 3 then
    -- No pose for a while with the camera known: it may have turned away; the pins are chosen from nothing.
    camOn = false
    ChooseVisible(now)
  end
  if now < blockedUntil then return end
  Hop(now)
  if broken then return "broken" end
end

-- The place, once sure: north, west, height in yards of the instance, how far off it may be in yards (the spread of
-- the smoothed place, one standard deviation of the three together, and a yard for each second since the last
-- pose), its age in seconds. Between poses it goes on at the speed found.
function L.Place(now)
  if not (s and confirmed) then return end
  local age = max(0, now - s.t)
  local ahead = min(age, KF.drAfter)
  return s.x + s.vx * ahead, s.y + s.vy * ahead, s.z, sqrt(max(0, s.P[1] + s.P[4] + s.P[6])) + age, age
end
