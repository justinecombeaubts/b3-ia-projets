import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { APP_NAME, AppMark } from '#/lib/app.ts'

/**
 * The frame around the login and sign-up pages. It owns only the look. The route `src/routes/_auth.tsx`
 * owns the guard, the auth settings and the not-found card.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div data-kit="auth-shell" className="relative isolate flex min-h-svh flex-col bg-background">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-112 bg-radial-[at_top] from-muted to-transparent to-70%"
      />
      <header className="flex h-16 shrink-0 items-center px-4 md:px-10">
        <Link to="/" className="flex items-center gap-2 font-medium">
          <div className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <AppMark className="size-4" />
          </div>
          {APP_NAME}
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-sm">{children}</div>
      </main>
      <footer className="flex shrink-0 justify-center px-4 py-6 text-xs text-muted-foreground md:justify-start md:px-10">
        <p>{APP_NAME}</p>
      </footer>
    </div>
  )
}
