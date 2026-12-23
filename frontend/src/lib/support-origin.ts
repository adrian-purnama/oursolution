import type { AnyRouter } from '@tanstack/react-router'

const KEY = 'support-origin'

const isSupport = (pathname: string) => /^\/support(\/|$)/.test(pathname)
/** Pages there is no use going back to once signed in. */
const isAuth = (pathname: string) =>
  /^\/(login|register|forgot-password|reset-password|auth)(\/|$)/.test(pathname)

/**
 * Remembers the page someone was on before they opened support. The
 * browser's own "back" will not do: after reading a ticket it goes to
 * that ticket again. Kept for the tab, so it survives a reload.
 */
export function trackSupportOrigin(router: AnyRouter): void {
  if (typeof window === 'undefined') return
  router.subscribe('onBeforeNavigate', ({ fromLocation, toLocation }) => {
    if (!fromLocation || isSupport(fromLocation.pathname)) return
    if (!isSupport(toLocation.pathname)) return
    try {
      if (isAuth(fromLocation.pathname)) window.sessionStorage.removeItem(KEY)
      else window.sessionStorage.setItem(KEY, fromLocation.publicHref)
    } catch {
      // Back goes to the dashboard instead.
    }
  })
}

/** Where to go back to from support: the dashboard when it is not known. */
export function supportOrigin(): string {
  try {
    return window.sessionStorage.getItem(KEY) ?? '/dashboard'
  } catch {
    return '/dashboard'
  }
}
