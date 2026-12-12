import {
  HeadContent,
  Link,
  Scripts,
  createRootRouteWithContext,
} from '@tanstack/react-router'
import {
  definePage,
  getSoftrContext,
  pageHead,
  useIdleTimeout,
  useUserTimezone,
  useFormatting,
} from '@softr/sdk'
import type { SoftrContext } from '@softr/sdk'

import { APP_NAME } from '#/lib/app.ts'
import { NotFound } from '#/components/NotFound.tsx'
import { ThemeProvider } from '#/components/ThemeProvider.tsx'
import { Toaster } from '#/components/ui/sonner.tsx'
import appCss from '../styles.css?url'
import '#/softr-fields.ts'

const pageSettings = definePage({})

export const Route = createRootRouteWithContext<SoftrContext>()({
  beforeLoad: async () => await getSoftrContext(),
  errorComponent: ({ reset }) => (
    <main className="mx-auto max-w-xl space-y-4 px-6 py-16">
      <h1 className="text-2xl font-semibold">
        Cette page n’a pas pu être chargée
      </h1>
      <p role="alert">
        Réessayez ou revenez à l’accueil si le problème persiste.
      </p>
      <button
        type="button"
        className="rounded border px-4 py-2"
        onClick={() => reset()}
      >
        Réessayer
      </button>
      <Link className="ml-4 underline" to="/">
        Retour à l’accueil
      </Link>
    </main>
  ),
  notFoundComponent: NotFound,
  head: (ctx) => {
    const page = pageHead(pageSettings)(ctx)
    return {
      meta: [
        {
          charSet: 'utf-8',
        },
        {
          name: 'viewport',
          content: 'width=device-width, initial-scale=1',
        },
        {
          title: APP_NAME,
        },
        ...page.meta,
      ],
      links: [
        {
          rel: 'stylesheet',
          href: appCss,
        },
        ...page.links,
      ],
    }
  },
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  useUserTimezone()
  useIdleTimeout()
  const { language, rtl } = useFormatting()

  return (
    <html
      lang={language}
      dir={rtl ? 'rtl' : 'ltr'}
      className="overscroll-none"
      suppressHydrationWarning
    >
      <head>
        <HeadContent />
      </head>
      <body className="font-sans antialiased [overflow-wrap:anywhere]">
        <ThemeProvider>
          {children}
          <Toaster />
        </ThemeProvider>
        <Scripts />
      </body>
    </html>
  )
}
