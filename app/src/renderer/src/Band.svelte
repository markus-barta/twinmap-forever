<script lang="ts" module>
  // The bands folded away, remembered from one run to the next: those of Now, and the Guide under it.
  export const folded = $state<Record<string, boolean>>((() => {
    try {
      return JSON.parse(localStorage.getItem('folded') ?? '{}') as Record<string, boolean>
    } catch {
      return {}
    }
  })())
  export function fold(band: string): void {
    folded[band] = !folded[band]
    localStorage.setItem('folded', JSON.stringify(folded))
  }
</script>

<script lang="ts">
  // The title of a band: a click folds what is under it away, + and - say which way it goes. What is under it is left out
  // by who shows it, with folded.
  import type { Snippet } from 'svelte'
  import Glyph from './Glyph.svelte'

  // children: what stands at the end of the title, past the sign: a button of its own.
  let { id, text, count, children }: { id: string; text: string; count?: string | number; children?: Snippet } = $props()
</script>

<h2 class="band">
  <button class="fold" aria-expanded={!folded[id]} onclick={() => fold(id)}>
    {text}
    {#if count !== undefined}<span class="count">{count}</span>{/if}
    <span class="sign" class:alone={count === undefined}><Glyph name={folded[id] ? 'plus' : 'minus'} size={14} /></span>
  </button>
  {@render children?.()}
</h2>

<style>
  /* The whole title band is the button that folds it. */
  .fold {
    display: flex;
    flex: 1;
    align-items: center;
    align-self: stretch;
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    color: inherit;
    text-shadow: inherit;
    text-align: left;
    cursor: pointer;
  }
  .fold:focus-visible {
    outline: 1px solid var(--gold-pale);
    outline-offset: -2px;
  }
  .sign {
    display: flex;
    margin-left: 10px;
    color: var(--text-dim);
  }
  .sign.alone {
    margin-left: auto;
  }
  .fold:hover .sign {
    color: var(--gold);
  }
</style>
