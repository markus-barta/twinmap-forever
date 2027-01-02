<script lang="ts">
  // The items a boss drops, a row each: picture, name, chance where one is known, and the + that puts it on the shopping list.
  import { num, t } from '../../shared/i18n'
  import { QUALITY_COLORS } from '../../shared/items'
  import type { LootRow } from '../../shared/loot'
  import Glyph from './Glyph.svelte'
  import { itemTip } from './item-tip.svelte'
  import { TILES } from './web'

  // listed: the items on the shopping list of the character picked; onlist puts one on it, or takes it off (M10-F20).
  let { rows, listed, onlist }: { rows: LootRow[]; listed?: Set<number>; onlist?: (item: number) => void } = $props()
</script>

<ul>
  {#each rows as r (r.id)}
    <li class="row" use:itemTip={{ item: r.id }}>
      <span class="ico"><img src="{TILES}/items/{r.id}.png" alt="" onerror={(e) => e.currentTarget.remove()} /></span>
      <span class="name" style:color={QUALITY_COLORS[r.quality]}>{r.name}</span>
      {#if r.chance}<span class="chance">{num(r.chance / 100, { style: 'percent', maximumFractionDigits: 2 })}</span>{/if}
      {#if onlist}
        {@const on = !!listed?.has(r.id)}
        {@const say = t(on ? 'items.shopping.remove' : 'items.shopping.add', { item: r.name })}
        <button class="plus" class:on aria-pressed={on} aria-label={say} title={say} onclick={() => onlist(r.id)}>{#if on}<Glyph name="check" size={12} />{:else}+{/if}</button>
      {/if}
    </li>
  {/each}
</ul>

<style>
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .row {
    display: grid;
    grid-template-columns: 26px minmax(0, 1fr) auto;
    gap: 8px;
    align-items: center;
    height: 31px;
    padding: 0 16px;
  }
  .row:hover {
    background: var(--glint-0f);
  }
  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .chance {
    color: var(--text-dim);
  }
  /* The + of a row, after its chance: shown on the row under the pointer, or reached with the keyboard; the check of an item listed stays. */
  .row:has(.plus) {
    grid-template-columns: 26px minmax(0, 1fr) auto 20px;
  }
  .plus {
    grid-column: 4;
    opacity: 0;
  }
  .plus.on {
    color: var(--done);
  }
  .row:hover .plus,
  .plus.on,
  .plus:focus-visible {
    opacity: 1;
  }
  @media (hover: none) {
    .plus {
      opacity: 1;
    }
  }
  .ico {
    width: 26px;
    height: 26px;
    border-radius: 3px;
    box-shadow:
      0 0 0 1px var(--ink),
      0 0 0 2px var(--bronze-700);
  }
  .ico img {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: 3px;
  }
</style>
