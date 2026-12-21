import { Link } from '@tanstack/react-router'
import type { ComponentProps } from 'react'
import { CONTACT_URL } from '#/lib/config'
import { getOffering } from '#/lib/offerings'

/**
 * Link to a software offering: its own page when it has one, otherwise
 * (custom software) the contact page to start a project. Other props, a ref
 * included, go to the link, so it works inside a menu item with asChild.
 */
export default function OfferingLink({
  id,
  ...props
}: { id: string } & Omit<ComponentProps<'a'>, 'href'>) {
  const offering = getOffering(id)
  if (offering) {
    return (
      <Link
        {...props}
        to="/services/software/$offering"
        params={{ offering: offering.slug }}
      />
    )
  }
  return <Link {...props} to={CONTACT_URL} />
}
