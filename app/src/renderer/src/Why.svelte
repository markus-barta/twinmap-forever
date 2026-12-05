<script lang="ts">
  // A number worked out from others (M26, design/ui.md section 7): dotted under, and under the pointer or the keyboard's
  // focus it says where it comes from. The box is a popover, in the top layer: no list or panel cuts it.
  import type { Snippet } from 'svelte'
  let { children, tip }: { children: Snippet; tip: Snippet } = $props()
  let at: HTMLElement, box: HTMLElement
  function show(): void {
    if (!box.matches(':popover-open')) box.showPopover()
    const r = at.getBoundingClientRect(), b = box.getBoundingClientRect()
    box.style.left = `${Math.max(4, Math.min(innerWidth - b.width - 4, r.left + r.width / 2 - b.width / 2))}px`
    box.style.top = `${r.bottom + 6 + b.height > innerHeight ? r.top - b.height - 6 : r.bottom + 6}px`
  }
  const hide = (): void => void (box.matches(':popover-open') && box.hidePopover())
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<span class="why" tabindex="0" role="note" bind:this={at} onmouseenter={show} onmouseleave={hide} onfocus={show} onblur={hide}>{@render children()}<span class="box" popover="manual" bind:this={box}>{@render tip()}</span></span>

<style>
  .why {
    text-decoration: underline dotted var(--bronze-400);
    text-underline-offset: 3px;
    cursor: help;
  }
  .why:focus-visible {
    outline: 1px solid var(--gold);
    outline-offset: 2px;
  }
  .box {
    inset: auto;
    margin: 0;
    max-width: 320px;
    padding: 8px 10px;
    border: 1px solid var(--bronze-600);
    border-radius: 4px;
    background: var(--stone-800);
    color: var(--text);
    font: var(--t-small);
    text-align: left;
    white-space: normal;
    pointer-events: none;
    box-shadow: 0 4px 14px var(--shade-aa);
  }
  .box :global(b) {
    display: block;
    margin-bottom: 4px;
    color: var(--gold);
    font-weight: 500;
  }
  .box :global(.row) {
    display: flex;
    justify-content: space-between;
    gap: 16px;
  }
</style>
