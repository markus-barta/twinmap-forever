// Puts a menu of the top layer (popover) under its button, in line with its right end, or over it where there is more room
// above: as wide as `most` at the most, and no taller than the room there is.
export function under(button: HTMLElement, menu: HTMLElement, most: number): void {
  const r = button.getBoundingClientRect(), below = innerHeight - r.bottom, up = below < 260 && r.top > below
  const width = Math.min(most, innerWidth - 16)
  menu.style.left = `${Math.max(8, Math.min(r.right - width, innerWidth - width - 8))}px`
  menu.style.width = `${width}px`
  menu.style.top = up ? '' : `${r.bottom + 4}px`
  menu.style.bottom = up ? `${innerHeight - r.top + 4}px` : ''
  menu.style.maxHeight = `${(up ? r.top : below) - 12}px`
}
