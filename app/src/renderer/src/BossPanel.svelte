<script lang="ts">
  // What a boss drops, at the top of the side panel once its skull is clicked on the map of a dungeon (M10-F18, preview in
  // design/loot): its own items, the rarest first, each with its popup and its chance where one is known; at the foot, folded,
  // what many others drop too. The logic is in shared/loot.ts.
  import { t } from '../../shared/i18n'
  import type { Boss } from '../../shared/loot'
  import Glyph from './Glyph.svelte'
  import { lootRowsOf, type Loot } from './loot-rows'
  import LootLines from './LootLines.svelte'

  // listed: the items on the shopping list of the character picked; onlist puts one on it, or takes it off (M10-F20).
  let { boss, listed, onlist, onclose }: { boss: Boss; listed?: Set<number>; onlist?: (item: number) => void; onclose: () => void } = $props()

  let rows = $state.raw<Loot | null>(null)
  $effect(() => {
    void lootRowsOf(boss.map, boss.name).then((r) => (rows = r)).catch(() => {})
  })
  let open = $state(false)
</script>

<section class="loot" aria-label={boss.shown}>
  <h2 class="band">{boss.shown}<button class="x" aria-label={t('common.close')} onclick={onclose}><Glyph name="close" size={14} /></button></h2>
  <p class="place">{rows?.own.length ? t('items.loot.place', { place: boss.place, count: rows.own.length }) : boss.place}</p>
  {#if rows && !rows.own.length && !rows.shared.length}
    <p class="foot">{t('items.loot.none')}</p>
  {:else if rows}
    <div class="list">
      <LootLines rows={rows.own} {listed} {onlist} />
      {#if open}<div class="shared"><LootLines rows={rows.shared} {listed} {onlist} /></div>{/if}
    </div>
    {#if rows.shared.length}
      <button class="fold" aria-expanded={open} onclick={() => (open = !open)}><span>{t('items.loot.shared', { count: rows.shared.length })}</span><b>{open ? t('items.npc.hide') : t('items.npc.show')}</b></button>
    {/if}
    <p class="foot">{t('items.loot.chance')}</p>
  {/if}
</section>

<style>
  .loot {
    display: flex;
    flex-direction: column;
    max-height: min(70vh, 640px);
    margin-bottom: 8px;
    font-variant-numeric: tabular-nums;
  }
  .band {
    flex: none;
  }
  .x {
    margin-left: auto;
    padding: 4px;
    border: 0;
    background: none;
    color: var(--text-dim);
    cursor: pointer;
  }
  .x:hover {
    color: var(--text);
  }
  .place {
    margin: 0;
    padding: 8px 16px 6px;
    color: var(--text-dim);
  }
  .list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
  .shared {
    border-top: 1px solid var(--glint-14);
  }
  .fold {
    display: flex;
    justify-content: space-between;
    flex: none;
    width: 100%;
    padding: 9px 16px;
    border: 0;
    background: none;
    font: var(--t-body);
    color: var(--text-dim);
    box-shadow: 0 -1px 0 var(--glint-14);
    cursor: pointer;
  }
  .fold b {
    font-weight: 400;
    color: var(--gold);
  }
  .foot {
    flex: none;
    margin: 0;
    padding: 8px 16px 10px;
    font: var(--t-small);
    color: var(--text-dim);
    box-shadow:
      0 -1px 0 var(--bronze-600),
      0 -2px 0 var(--ink);
  }
</style>
