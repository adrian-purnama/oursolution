import { useState } from 'react'
import toast from 'react-hot-toast'
import { KeyRound, LoaderCircle } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { websiteOwnerLink } from '#/lib/website'

/**
 * Admin: opens the customer's website admin signed in as its Owner (us),
 * with a one-time link that works for 60 seconds.
 */
export default function WebsiteOwnerButton({
  apiBase,
  productId,
  slot,
}: {
  apiBase: string
  productId: string
  /** Which of the customer's websites. */
  slot: number
}) {
  const [opening, setOpening] = useState(false)

  async function open() {
    setOpening(true)
    // Opened before the request, so the browser does not block it.
    const tab = window.open('about:blank', '_blank')
    try {
      const response = await websiteOwnerLink(apiBase, productId, slot)
      if (!response.success || !response.data) {
        tab?.close()
        toast.error(response.message || 'Could not make the sign-in link')
        return
      }
      if (tab) {
        tab.opener = null
        tab.location.href = response.data.url
      } else {
        toast.error('Allow pop-ups for this site to open the website admin')
      }
    } catch {
      tab?.close()
      toast.error('Unable to reach the server')
    } finally {
      setOpening(false)
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={opening}
      onClick={() => void open()}
    >
      {opening ? (
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
      ) : (
        <KeyRound className="size-4" aria-hidden />
      )}
      Open website admin as owner
    </Button>
  )
}
