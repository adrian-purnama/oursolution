import { createFileRoute, notFound } from '@tanstack/react-router'
import OfferingDetail from '#/components/services/OfferingDetail'
import { getOffering } from '#/lib/offerings'
import { seo } from '#/lib/seo'
import { m } from '#/paraglide/messages'

export const Route = createFileRoute('/services/software/$offering')({
  beforeLoad: ({ params }) => {
    if (!getOffering(params.offering)) throw notFound()
  },
  head: ({ params }) => {
    const offering = getOffering(params.offering)
    if (!offering) return seo({ title: m.offering_not_found(), noindex: true })
    return seo({
      title: offering.name,
      description: `${offering.title} ${offering.intro}`,
      path: `/services/software/${offering.slug}`,
    })
  },
  component: OfferingPage,
})

function OfferingPage() {
  const { offering: slug } = Route.useParams()
  const offering = getOffering(slug)
  return offering ? <OfferingDetail offering={offering} /> : null
}
