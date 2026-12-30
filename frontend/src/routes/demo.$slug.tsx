import { createFileRoute, notFound } from '@tanstack/react-router'
import { UseDemoTemplate } from '#/components/forms/website/UseTemplateButton'
import TemplateDemo from '#/components/TemplateDemo'
import { apiFetch } from '#/lib/api'
import type { TemplateDemoInfo } from '#/lib/product'
import { seo } from '#/lib/seo'
import { m } from '#/paraglide/messages'

export const Route = createFileRoute('/demo/$slug')({
  loader: async ({ params }) => {
    const response = await apiFetch<TemplateDemoInfo>(
      `/products/demos/${encodeURIComponent(params.slug)}`,
    )
    if (!response.success || !response.data) throw notFound()
    return response.data
  },
  head: ({ loaderData }) =>
    seo({
      title: loaderData
        ? m.demo_title({ name: loaderData.name })
        : m.not_found_title(),
      noindex: true,
    }),
  component: DemoPage,
})

function DemoPage() {
  const { slug } = Route.useParams()
  const { name } = Route.useLoaderData()
  return (
    <TemplateDemo
      key={slug}
      slug={slug}
      name={name}
      action={<UseDemoTemplate slug={slug} />}
    />
  )
}
