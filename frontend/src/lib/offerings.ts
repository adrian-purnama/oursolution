import {
  BadgeCheck,
  BellRing,
  Bot,
  Boxes,
  Building2,
  ClipboardList,
  Clock,
  CreditCard,
  Database,
  EyeOff,
  FilePenLine,
  FileQuestion,
  FileText,
  Globe,
  Headset,
  HeartHandshake,
  KeyRound,
  Languages,
  LayoutGrid,
  ListChecks,
  ListX,
  Lock,
  MapPin,
  Megaphone,
  MessageCircle,
  Moon,
  MousePointerClick,
  Receipt,
  Search,
  Share2,
  ShoppingCart,
  Sprout,
  Store,
  TrendingUp,
  UserCheck,
  Users,
  Workflow,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ComponentType } from 'react'
import { WhatsAppMark } from '#/components/BrandMarks'
import { GoogleMark } from '#/components/forms/auth/GoogleButton'
import type { Service } from '#/lib/services'
import { m } from '#/paraglide/messages'

/**
 * The software offerings that have their own page under
 * /services/software/<slug>.
 */
export type OfferingSlug =
  'website' | 'umkm-catalog' | 'web-store' | 'erp-crm' | 'business-automation'

export type Offering = {
  slug: OfferingSlug
  icon: LucideIcon
  /** The page's own colour, beside the brand blue. */
  tint: string
  /** Short name, as in the menus. */
  name: string
  title: string
  intro: string
  /** "What it does", four or six items. */
  what: {
    icon: LucideIcon
    /** A brand's own logo, shown instead of the icon. */
    logo?: ComponentType<{ className?: string }>
    title: string
    body: string
  }[]
  /** "Why it matters", three or four items. */
  why: { icon: LucideIcon; title: string; body: string }[]
  /** A way to start on your own, shown before "Start a project". */
  start?: Service['primary']
  /** Show the "Know who visits" section. */
  insights?: boolean
  /** Examples by department, after "What it does". */
  ideas?: {
    title: string
    copy: string
    groups: { icon: LucideIcon; title: string; tasks: string[] }[]
  }
}

/** Text fields are getters so they follow the current language. */
export const OFFERINGS: Offering[] = [
  {
    slug: 'website',
    tint: '#16a34a',
    insights: true,
    icon: Globe,
    get name() {
      return m.svc_software_o1_title()
    },
    get title() {
      return m.off_website_title()
    },
    get intro() {
      return m.off_website_intro()
    },
    get start() {
      return { label: m.off_website_start(), to: '/websites/new' as const }
    },
    get what() {
      return [
        {
          icon: Search,
          logo: GoogleMark,
          title: m.off_website_w1_title(),
          body: m.off_website_w1_body(),
        },
        {
          icon: Building2,
          title: m.off_website_w2_title(),
          body: m.off_website_w2_body(),
        },
        {
          icon: MessageCircle,
          logo: WhatsAppMark,
          title: m.off_website_w3_title(),
          body: m.off_website_w3_body(),
        },
        {
          icon: Lock,
          title: m.off_website_w4_title(),
          body: m.off_website_w4_body(),
        },
      ]
    },
    get why() {
      return [
        {
          icon: EyeOff,
          title: m.off_website_y1_title(),
          body: m.off_website_y1_body(),
        },
        {
          icon: FileQuestion,
          title: m.off_website_y2_title(),
          body: m.off_website_y2_body(),
        },
        {
          icon: Languages,
          title: m.off_website_y3_title(),
          body: m.off_website_y3_body(),
        },
        {
          icon: MapPin,
          title: m.off_website_y4_title(),
          body: m.off_website_y4_body(),
        },
      ]
    },
  },
  {
    slug: 'umkm-catalog',
    tint: '#0d9488',
    insights: true,
    icon: Store,
    get name() {
      return m.svc_software_o5_title()
    },
    get title() {
      return m.off_catalog_title()
    },
    get intro() {
      return m.off_catalog_intro()
    },
    get what() {
      return [
        {
          icon: LayoutGrid,
          title: m.off_catalog_w1_title(),
          body: m.off_catalog_w1_body(),
        },
        {
          icon: Building2,
          title: m.off_catalog_w2_title(),
          body: m.off_catalog_w2_body(),
        },
        {
          icon: MessageCircle,
          logo: WhatsAppMark,
          title: m.off_catalog_w3_title(),
          body: m.off_catalog_w3_body(),
        },
        {
          icon: Search,
          logo: GoogleMark,
          title: m.off_catalog_w4_title(),
          body: m.off_catalog_w4_body(),
        },
      ]
    },
    get why() {
      return [
        {
          icon: ListX,
          title: m.off_catalog_y1_title(),
          body: m.off_catalog_y1_body(),
        },
        {
          icon: Share2,
          title: m.off_catalog_y2_title(),
          body: m.off_catalog_y2_body(),
        },
        {
          icon: Sprout,
          title: m.off_catalog_y3_title(),
          body: m.off_catalog_y3_body(),
        },
      ]
    },
  },
  {
    slug: 'web-store',
    tint: '#f97316',
    insights: true,
    icon: ShoppingCart,
    get name() {
      return m.svc_software_o2_title()
    },
    get title() {
      return m.off_store_title()
    },
    get intro() {
      return m.off_store_intro()
    },
    get what() {
      return [
        {
          icon: LayoutGrid,
          title: m.off_store_w1_title(),
          body: m.off_store_w1_body(),
        },
        {
          icon: CreditCard,
          title: m.off_store_w2_title(),
          body: m.off_store_w2_body(),
        },
        {
          icon: ClipboardList,
          title: m.off_store_w3_title(),
          body: m.off_store_w3_body(),
        },
        {
          icon: HeartHandshake,
          title: m.off_store_w4_title(),
          body: m.off_store_w4_body(),
        },
      ]
    },
    get why() {
      return [
        {
          icon: MousePointerClick,
          title: m.off_store_y1_title(),
          body: m.off_store_y1_body(),
        },
        {
          icon: BadgeCheck,
          title: m.off_store_y2_title(),
          body: m.off_store_y2_body(),
        },
        {
          icon: KeyRound,
          title: m.off_store_y3_title(),
          body: m.off_store_y3_body(),
        },
      ]
    },
  },
  {
    slug: 'erp-crm',
    tint: '#8b5cf6',
    icon: Boxes,
    get name() {
      return m.svc_software_o3_title()
    },
    get title() {
      return m.off_erp_title()
    },
    get intro() {
      return m.off_erp_intro()
    },
    get what() {
      return [
        { icon: Boxes, title: m.off_erp_w1_title(), body: m.off_erp_w1_body() },
        {
          icon: Receipt,
          title: m.off_erp_w2_title(),
          body: m.off_erp_w2_body(),
        },
        { icon: Users, title: m.off_erp_w3_title(), body: m.off_erp_w3_body() },
        {
          icon: BellRing,
          title: m.off_erp_w4_title(),
          body: m.off_erp_w4_body(),
        },
        {
          icon: FilePenLine,
          title: m.off_erp_w5_title(),
          body: m.off_erp_w5_body(),
        },
        {
          icon: UserCheck,
          title: m.off_erp_w6_title(),
          body: m.off_erp_w6_body(),
        },
      ]
    },
    get why() {
      return [
        {
          icon: Database,
          title: m.off_erp_y1_title(),
          body: m.off_erp_y1_body(),
        },
        {
          icon: ListChecks,
          title: m.off_erp_y2_title(),
          body: m.off_erp_y2_body(),
        },
        {
          icon: Workflow,
          title: m.off_erp_y3_title(),
          body: m.off_erp_y3_body(),
        },
      ]
    },
  },
  {
    slug: 'business-automation',
    tint: '#db2777',
    icon: Bot,
    get name() {
      return m.svc_software_o4_title()
    },
    get title() {
      return m.off_auto_title()
    },
    get intro() {
      return m.off_auto_intro()
    },
    get what() {
      return [
        { icon: Bot, title: m.off_auto_w1_title(), body: m.off_auto_w1_body() },
        {
          icon: Workflow,
          title: m.off_auto_w2_title(),
          body: m.off_auto_w2_body(),
        },
        {
          icon: FileText,
          title: m.off_auto_w3_title(),
          body: m.off_auto_w3_body(),
        },
        {
          icon: BellRing,
          title: m.off_auto_w4_title(),
          body: m.off_auto_w4_body(),
        },
      ]
    },
    get why() {
      return [
        {
          icon: Clock,
          title: m.off_auto_y1_title(),
          body: m.off_auto_y1_body(),
        },
        {
          icon: ListChecks,
          title: m.off_auto_y2_title(),
          body: m.off_auto_y2_body(),
        },
        {
          icon: Moon,
          title: m.off_auto_y3_title(),
          body: m.off_auto_y3_body(),
        },
      ]
    },
    get ideas() {
      return {
        title: m.off_auto_ideas_title(),
        copy: m.off_auto_ideas_copy(),
        groups: [
          {
            icon: TrendingUp,
            title: m.off_auto_g1_title(),
            tasks: [m.off_auto_g1_t1(), m.off_auto_g1_t2(), m.off_auto_g1_t3()],
          },
          {
            icon: Headset,
            title: m.off_auto_g2_title(),
            tasks: [m.off_auto_g2_t1(), m.off_auto_g2_t2(), m.off_auto_g2_t3()],
          },
          {
            icon: Receipt,
            title: m.off_auto_g3_title(),
            tasks: [m.off_auto_g3_t1(), m.off_auto_g3_t2(), m.off_auto_g3_t3()],
          },
          {
            icon: Boxes,
            title: m.off_auto_g4_title(),
            tasks: [m.off_auto_g4_t1(), m.off_auto_g4_t2(), m.off_auto_g4_t3()],
          },
          {
            icon: Users,
            title: m.off_auto_g5_title(),
            tasks: [m.off_auto_g5_t1(), m.off_auto_g5_t2(), m.off_auto_g5_t3()],
          },
          {
            icon: Megaphone,
            title: m.off_auto_g6_title(),
            tasks: [m.off_auto_g6_t1(), m.off_auto_g6_t2(), m.off_auto_g6_t3()],
          },
        ],
      }
    },
  },
]

export function getOffering(slug: string): Offering | undefined {
  return OFFERINGS.find((offering) => offering.slug === slug)
}
