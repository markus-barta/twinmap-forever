<script lang="ts">
  // What a panel shows, kept apart: an error inside it (a list with two rows of the same key, as players met on 9 and 10
  // December 2026) stops this panel alone, which says so and can start again, instead of the whole page. The error goes to
  // the console as "Uncaught (in <panel>) ...", the line main/index.ts reads for the app's health, so a report says which
  // panel it was. The panel's element (frame.svelte.ts moves it between workspaces) stays outside, untouched.
  import type { Snippet } from 'svelte'
  import { titleOf } from './frame.svelte'
  import { t } from '../../shared/i18n'

  let { id, children }: { id: string; children: Snippet } = $props()
  const said = (error: unknown): void => console.error(`Uncaught (in ${id}) ${error instanceof Error ? error.message : String(error)}`)
</script>

<svelte:boundary onerror={said}>
  {@render children()}
  {#snippet failed(_error, reset)}
    <div class="stopped" role="alert">
      <h2>{t('app.stopped.title', { panel: titleOf(id) })}</h2>
      <p>{t('app.stopped.line')}</p>
      <button class="btn" onclick={reset}>{t('app.stopped.again')}</button>
    </div>
  {/snippet}
</svelte:boundary>

<style>
  /* As the Auction House says it has no prices (Auction.svelte, .center and .ask). */
  .stopped {
    align-self: center;
    justify-self: center;
    max-width: 560px;
    margin: auto;
    padding: 24px;
  }
  .stopped h2 {
    margin: 0 0 8px;
    font: var(--t-name);
    color: var(--gold);
  }
  .stopped p {
    margin: 0 0 12px;
    color: var(--text-dim);
    text-wrap: pretty;
  }
</style>
