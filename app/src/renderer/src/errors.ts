// The errors nothing in the page caught, told on the console with their stack, for the app's health (pageError in
// main/health.ts): Chromium's own line for them, which this one takes the place of, has the place they were thrown at alone,
// and that is often inside a library, with nothing of who called it.
export function tellErrors(): void {
  Error.stackTraceLimit = 20 // a move of the map is more than ten calls deep in Leaflet
  const tell = (event: Event, error: unknown, where = ''): void => {
    if (!(error instanceof Error) || !error.stack) return // as Chromium tells it
    event.preventDefault()
    console.error(`Uncaught ${where}${error.stack}`)
  }
  addEventListener('error', (e) => tell(e, e.error))
  addEventListener('unhandledrejection', (e) => tell(e, e.reason, '(in promise) '))
}
