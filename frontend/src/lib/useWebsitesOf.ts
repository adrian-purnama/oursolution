import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { apiFetch } from '#/lib/api'
import type { WebsitesOf } from '#/lib/billDraft'
import type { Deployment } from '#/lib/deployment'

/**
 * Admin: the websites a user has, by product, to say which one is billed.
 * None without a user; null while they are not loaded.
 */
export function useWebsitesOf(userId: string | null): WebsitesOf | null {
  const [loaded, setLoaded] = useState<{
    userId: string
    websites: WebsitesOf
  } | null>(null)

  useEffect(() => {
    if (!userId) return
    const run = { cancelled: false }
    void (async () => {
      const res = await apiFetch<Deployment[]>(
        `/admin/users/${userId}/deployments`,
      ).catch(() => null)
      if (run.cancelled) return
      if (!res?.success || !res.data) {
        toast.error(res?.message || "Could not load the user's websites")
        return
      }
      const websites: WebsitesOf = {}
      for (const { product, site } of res.data) {
        if (!site) continue
        websites[product.id] = [...(websites[product.id] ?? []), site]
      }
      setLoaded({ userId, websites })
    })()
    return () => {
      run.cancelled = true
    }
  }, [userId])

  if (!userId) return {}
  return loaded?.userId === userId ? loaded.websites : null
}
