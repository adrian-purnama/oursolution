import { Link } from '@tanstack/react-router'
import type { ComponentProps } from 'react'

/**
 * Link to a software offering's own page. Other props, a ref included, go to
 * the link, so it works inside a menu item with asChild.
 */
export default function OfferingLink({
  id,
  ...props
}: { id: string } & Omit<ComponentProps<'a'>, 'href'>) {
  return (
    <Link
      {...props}
      to="/services/software/$offering"
      params={{ offering: id }}
    />
  )
}
