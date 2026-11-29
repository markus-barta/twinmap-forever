const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { loadAddon } = require('./client');

const DIR = path.join(__dirname, '..', 'TwinmapForever');
const setting = (addon, key) => addon.lua(`local ns = ...; return ns.db.${key}`);
const label = (addon, i) => addon.lua(`return TwinmapForeverOption${i}.text`);

test("the addon's page is registered with the game under its name, the strip's page under it", () => {
  const addon = loadAddon(DIR);
  assert.equal(addon.lua('return SETTINGS_CATEGORY.name'), 'Twinmap Forever');
  assert.equal(addon.lua('return SETTINGS_SUBCATEGORY.name'), 'Strip');
  assert.equal(addon.lua('return SETTINGS_SUBCATEGORY.parent == SETTINGS_CATEGORY'), 'true');
});

test("the box on the addon's page turns Alt and click on the game's map off and on again", () => {
  const addon = loadAddon(DIR);
  addon.fire('PLAYER_LOGIN');
  addon.lua('local panel = SETTINGS_CATEGORY.panel; rawget(panel, "OnShow")(panel)');
  assert.equal(addon.lua('return TwinmapForeverAltClick.checked'), 'true');
  addon.lua('TwinmapForeverAltClick:SetChecked(false); rawget(TwinmapForeverAltClick, "OnClick")(TwinmapForeverAltClick)');
  assert.equal(setting(addon, 'altClick'), 'false');
  addon.lua('TwinmapForeverAltClick:SetChecked(true); rawget(TwinmapForeverAltClick, "OnClick")(TwinmapForeverAltClick)');
  assert.equal(setting(addon, 'altClick'), 'true');
});

test('a fresh install starts on, on the top edge', () => {
  const addon = loadAddon(DIR);
  addon.fire('PLAYER_LOGIN');
  assert.deepEqual(['paused', 'position'].map((k) => setting(addon, k)), ['false', 'TOP']);
});

test('each button cycles its setting and shows the current value', () => {
  const addon = loadAddon(DIR);
  addon.fire('PLAYER_LOGIN');
  addon.lua('local panel = SETTINGS_SUBCATEGORY.panel; rawget(panel, "OnShow")(panel)');
  assert.deepEqual([1, 2].map((i) => label(addon, i)), ['Strip: On', 'Position: Top edge']);
  assert.equal(addon.lua('return TwinmapForeverOption3 == nil and TwinmapForeverTune1 == nil and TwinmapForeverTuneReset == nil'), 'true', 'the page has these two buttons only');

  [1, 2].forEach((i) => addon.click(`TwinmapForeverOption${i}`));
  assert.deepEqual(['paused', 'position'].map((k) => setting(addon, k)), ['true', 'BOTTOM']);
  assert.deepEqual([1, 2].map((i) => label(addon, i)), ['Strip: Paused', 'Position: Bottom edge']);

  addon.click('TwinmapForeverOption1');
  assert.equal(setting(addon, 'paused'), 'false');
});
