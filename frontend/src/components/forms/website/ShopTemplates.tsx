import TemplateGallery from '#/components/forms/website/TemplateGallery'
import UseTemplateButton from '#/components/forms/website/UseTemplateButton'
import { useWebsiteProduct } from '#/components/forms/website/WizardParts'
import { formatDays, shopPriceText } from '#/lib/product'
import type { PricingProduct } from '#/lib/product'
import { hintClassName } from '#/lib/ui-classes'
import { m } from '#/paraglide/messages'

function hostingPrice(product: PricingProduct): string {
  const price = shopPriceText(product)
  // An admin's own text already says for how long.
  return product.pricingText || !product.durationDays
    ? price
    : `${price} ${m.pricing_per_period({ period: formatDays(product.durationDays) })}`
}

/** The shop's Templates: designs for websites that we host. */
export default function ShopTemplates() {
  const { state } = useWebsiteProduct()

  return (
    <section className="space-y-6">
      <div className={`max-w-prose space-y-1 text-sm ${hintClassName}`}>
        <p>
          {state.status === 'ready'
            ? m.shop_templates_hosting_price({
                price: hostingPrice(state.product),
              })
            : m.shop_templates_hosting()}
        </p>
        <p>{m.shop_templates_have_website()}</p>
      </div>
      <TemplateGallery
        action={({ id, name }) => <UseTemplateButton id={id} name={name} />}
        demoAction={({ id, name }) => <UseTemplateButton id={id} name={name} />}
      />
    </section>
  )
}
