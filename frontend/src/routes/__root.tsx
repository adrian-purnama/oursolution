import {
  HeadContent,
  Scripts,
  createRootRoute,
  useRouterState,
} from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import { Toaster } from 'react-hot-toast'
import Footer from '../components/Footer'
import Header from '../components/Header'
import NotFound from '../components/NotFound'
import WhatsAppFloat from '../components/WhatsAppFloat'
import { AuthProvider } from '../context/authContext'
import { BrandingProvider } from '../context/brandingContext'

import {
  ORGANIZATION_LD,
  THEME_COLOR,
  WEBSITE_LD,
  jsonLd,
  seo,
} from '../lib/seo'

import { getLocale } from '../paraglide/runtime'

import appCss from '../styles.css?url'

const UMAMI_URL = 'https://umami-adrianpurnama209.oursolution.id'
const UMAMI_WEBSITE_ID = '72cfcf48-5034-475d-885a-175d6e07526e'

export const Route = createRootRoute({
  head: () => {
    const defaults = seo()
    return {
      meta: [
        { charSet: 'utf-8' },
        {
          name: 'viewport',
          content: 'width=device-width, initial-scale=1, viewport-fit=cover',
        },
        { name: 'theme-color', content: THEME_COLOR },
        { name: 'application-name', content: 'Our Solution' },
        { name: 'apple-mobile-web-app-title', content: 'Our Solution' },
        { name: 'format-detection', content: 'telephone=no' },
        ...defaults.meta,
      ],
      links: [
        { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
        {
          rel: 'icon',
          type: 'image/png',
          sizes: '32x32',
          href: '/favicon-32x32.png',
        },
        {
          rel: 'icon',
          type: 'image/png',
          sizes: '16x16',
          href: '/favicon-16x16.png',
        },
        {
          rel: 'apple-touch-icon',
          sizes: '180x180',
          href: '/apple-touch-icon.png',
        },
        { rel: 'manifest', href: '/manifest.json' },
        ...defaults.links,
      ],
      scripts: [
        jsonLd(ORGANIZATION_LD),
        jsonLd(WEBSITE_LD),
        {
          src: `${UMAMI_URL}/script.js`,
          defer: true,
          'data-website-id': UMAMI_WEBSITE_ID,
        },
        {
          src: `${UMAMI_URL}/recorder.js`,
          defer: true,
          'data-website-id': UMAMI_WEBSITE_ID,
        },
      ],
    }
  },
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
})

function AppThemeShell({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  const theme =
    pathname === '/' || pathname.startsWith('/services') ? 'home' : 'app'

  return (
    <div
      data-theme={theme}
      className="min-w-0 bg-[var(--surface)] text-[var(--ink)]"
    >
      {children}
    </div>
  )
}

/** The site around a page; a template's demo fills the window instead. */
function SiteChrome({ children }: { children: React.ReactNode }) {
  const isDemo = useRouterState({
    select: (state) => state.location.pathname.startsWith('/demo/'),
  })
  if (isDemo) return <AppThemeShell>{children}</AppThemeShell>
  return (
    <>
      <Header />
      <AppThemeShell>{children}</AppThemeShell>
      <Footer />
      <WhatsAppFloat />
    </>
  )
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang={getLocale()}>
      <head>
        <HeadContent />
        <link rel="stylesheet" href={appCss} />
      </head>

      <body className="grid min-h-dvh grid-rows-[auto_1fr_auto] bg-[var(--surface)] text-[var(--ink)] antialiased">
        <AuthProvider>
          <BrandingProvider>
            <SiteChrome>{children}</SiteChrome>
          </BrandingProvider>
        </AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              border: '1px solid var(--line)',
              background: '#fff',
              color: 'var(--ink)',
              fontSize: '0.875rem',
              borderRadius: 'var(--radius-sm)',
            },
            success: {
              style: {
                border: '1px solid #bbf7d0',
                background: '#f0fdf4',
                color: 'var(--ink)',
              },
              iconTheme: {
                primary: '#16a34a',
                secondary: '#f0fdf4',
              },
            },
            error: {
              style: {
                border: '1px solid #fecaca',
                background: '#fef2f2',
                color: 'var(--ink)',
              },
              iconTheme: {
                primary: '#dc2626',
                secondary: '#fef2f2',
              },
            },
          }}
        />
        <TanStackDevtools
          config={{
            position: 'bottom-right',
          }}
          plugins={[
            {
              name: 'Tanstack Router',
              render: <TanStackRouterDevtoolsPanel />,
            },
          ]}
        />
        <Scripts />
      </body>
    </html>
  )
}
