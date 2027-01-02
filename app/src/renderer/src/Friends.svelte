<script lang="ts">
  // The friends online in Forever (M38-F4): two lines each, the zone as the game names it. To read only: where exactly a
  // friend is the game does not say, so nothing here leads to the map.
  import { t } from '../../shared/i18n'
  import { friendsFrom } from '../../shared/friends'
  import { coloursFor } from '../../shared/group'
  import { companionPin } from './marks'

  let { section, live }: { section: unknown; live: boolean } = $props()
  const friends = $derived(friendsFrom(section))
  let colours = new Map<string, string>()
  const coloured = $derived((colours = coloursFor(friends ?? [], colours)))
</script>

<main class="surface">
  <h2 class="band">{t('app.friends.title')}{#if friends?.length}<span class="count">{friends.length}</span>{/if}</h2>
  {#each friends ?? [] as f (f.name)}
    <div class="friend">
      <span class="disc" style:color={coloured.get(f.name)}>{@html companionPin(undefined, f.name)}</span>
      <span class="name" style:color={coloured.get(f.name)}>{f.name}</span><span class="dim">{f.level ?? ''}</span>
      <span class="small">{f.zone ?? ''}</span><span class="small {f.state ?? ''}">{f.state ? t(f.state === 'away' ? 'app.friends.away' : 'app.friends.busy') : ''}</span>
    </div>
  {:else}
    <p class="empty">{#if live && friends}<b>{t('app.friends.none')}</b>{t('app.friends.noneLine')}{:else}{t('app.friends.asking')}{/if}</p>
  {/each}
</main>

<style>
  main {
    position: absolute;
    inset: 0;
    overflow-y: auto;
    padding-bottom: 8px;
    font-variant-numeric: tabular-nums;
  }
  .friend {
    display: grid;
    grid-template-columns: 32px minmax(0, 1fr) auto;
    align-items: center;
    padding: calc(5px - var(--dense) * 3px) 16px;
    font: var(--t-body);
  }
  .disc {
    grid-row: span 2;
    line-height: 0;
  }
  .name,
  .small {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .dim,
  .small {
    color: var(--text-dim);
  }
  .dim,
  .friend > :last-child {
    margin-left: 10px;
    text-align: right;
  }
  .small {
    min-height: 17px;
    font: var(--t-small);
  }
  .away {
    color: var(--gold);
  }
  .busy {
    color: var(--objective);
  }
  .empty {
    max-width: 520px;
    margin: 48px auto;
    padding: 0 20px;
    color: var(--text-dim);
    text-align: center;
    text-wrap: pretty;
  }
  .empty b {
    display: block;
    margin-bottom: 6px;
    font: var(--t-title);
    color: var(--gold);
  }
</style>
