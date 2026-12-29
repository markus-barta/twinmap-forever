<script lang="ts">
  // A small sketch of a workspace an addon suggests (M37): its columns and their cells, those with a panel of the addon full.
  import { extOf, type Columns } from '../../shared/ext'
  import { sharesOf } from '../../shared/workspaces'

  let { columns }: { columns: Columns } = $props()
  const W = 52, H = 34
  const cells = $derived.by(() => {
    const wide = sharesOf(columns.map((c) => c.width))
    let x = 0
    return columns.flatMap((c, i) => {
      const high = sharesOf(c.cells.map((k) => k.height)), left = x
      let y = 0
      x += wide[i]! * W
      return c.cells.map((k, j) => {
        const top = y
        y += high[j]! * H
        return { x: left + 1, y: top + 1, w: wide[i]! * W - 2, h: Math.max(high[j]! * H - 2, 1), own: k.panels.some((p) => extOf(p) !== null) }
      })
    })
  })
</script>

<svg width={W} height={H} viewBox="0 0 {W} {H}" aria-hidden="true">
  {#each cells as c, i (i)}<rect x={c.x} y={c.y} width={c.w} height={c.h} rx="1.5" class:own={c.own} />{/each}
</svg>

<style>
  svg {
    flex: none;
  }
  rect {
    fill: var(--shade-88);
    stroke: var(--text-dim);
  }
  rect.own {
    fill: var(--gold);
    fill-opacity: 0.75;
  }
</style>
