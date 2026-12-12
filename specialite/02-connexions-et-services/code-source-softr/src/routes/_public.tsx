import { useEffect, useState } from 'react'
import { ThemeSwitchButton } from '#/components/ThemeSwitchButton.tsx'
import { Link, createFileRoute, redirect } from '@tanstack/react-router'
import type { LinkProps } from '@tanstack/react-router'
import { createServerFn, useServerFn } from '@tanstack/react-start'
import {
  AuthSettingsProvider,
  definePage,
  getAuthSettings,
  guardRoute,
  pageHead,
  useCurrentUser,
} from '@softr/sdk'
import type { User } from '@softr/sdk'
import { auth } from '@softr/sdk/server'
import { ArrowRight, LogOut, Menu, UserCog } from 'lucide-react'
import {
  NavigationProgress,
  PageOutlet,
} from '#/components/kit/navigation-progress.tsx'
import { initials } from '#/components/kit/initials.ts'
import { Avatar, AvatarFallback, AvatarImage } from '#/components/ui/avatar.tsx'
import { Button } from '#/components/ui/button.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu.tsx'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '#/components/ui/sheet.tsx'
import { APP_HOME, AppMark } from '#/lib/app.ts'

/**
 * The layout every public page sits in. Pages go under src/routes/_public/, and read the auth settings
 * this layout loads with useAuthSettings.
 *
 * The header stays at the top while the page scrolls, and shows its border only after the page moves.
 * It holds the app's mark and name, the links in NAVIGATION, and Connexion administrateur and Créer un compte for a visitor. Créer un compte
 * shows only when the app lets visitors register. Someone already signed in sees Accéder à mon espace and their photo.
 * The photo opens a menu with their settings and Se déconnecter. A long name wraps to two lines before it is cut.
 *
 * On a phone or a tablet the links move into a menu behind a button, with Connexion administrateur, or the settings and Sign
 * out. With no links there is no menu, and the header keeps everything.
 *
 * The footer holds the details in FOOTER_DETAILS, then the mark, the name, the tagline and a copyright line.
 */

const APP_NAME = 'nocturne.tech_'

const APP_TAGLINE = ''

/** The landing page takes '/', so the signed-in home that Accéder à mon espace goes to is somewhere else. */
const SIGNED_IN_HOME: Exclude<typeof APP_HOME, '/'> = APP_HOME

type NavItem = {
  label: string
  to: NonNullable<LinkProps['to']>
  /** The id of a section on the page `to` names. The link scrolls to that section. */
  hash?: string
}

/**
 * The public pages and landing-page sections the header links to, in order. A page is { label, to }.
 * A section is { label, to: '/', hash }, and its element has that id. Connexion administrateur, Créer un compte and Accéder à mon espace are
 * not items here: the header renders them itself.
 */
const NAVIGATION: ReadonlyArray<NavItem> = [
  { label: 'Accueil', to: '/' },
  { label: 'Services', to: '/', hash: 'services' },
  { label: 'Faire une demande', to: '/demande' },
]

type FooterDetail = {
  label: string
  /** A line break in the value starts a new line, as in an address. */
  value: string
  /** A mailto: link for an email, a tel: link for a phone, or the address of a map. */
  href?: string
}

/**
 * The facts a visitor looks for at the bottom of a page, in order, such as the address, the email and the
 * opening hours. With none, the footer is one row.
 */
const FOOTER_DETAILS: ReadonlyArray<FooterDetail> = []

const pageSettings = definePage({
  visibility: { userGroupTypes: ['NON_LOGGED_IN_USERS', 'LOGGED_IN_USERS'] },
})

/** Ends every session the visitor has in this app. They stay on the public side, signed out. */
const signOut = createServerFn({ method: 'POST' }).handler(async () => {
  await auth.signOut()
  throw redirect({ to: '/' })
})

export const Route = createFileRoute('/_public')({
  beforeLoad: guardRoute(pageSettings),
  head: pageHead(pageSettings),
  // The year comes from the loader, so the server and the browser show the same one.
  loader: async () => ({
    authSettings: await getAuthSettings(),
    year: new Date().getFullYear(),
  }),
  staleTime: 60_000,
  component: PublicShell,
})

function PublicShell() {
  const user = useCurrentUser()
  const { authSettings, year } = Route.useLoaderData()
  const scrolled = useScrolled()
  // Below the lg width the menu holds what the header has no room for.
  const inMenuWhenNarrow = NAVIGATION.length > 0 ? 'max-lg:hidden' : undefined

  return (
    <div className="flex min-h-svh flex-col">
      <NavigationProgress />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-background focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:shadow-md focus:ring-2 focus:ring-ring"
      >
        Aller au contenu
      </a>
      <header
        data-scrolled={scrolled || undefined}
        className="sticky top-0 z-40 border-b border-transparent bg-background/85 backdrop-blur-md transition-[border-color,box-shadow] data-scrolled:border-border data-scrolled:shadow-xs"
      >
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-2 px-4 lg:gap-8">
          <Brand />
          {NAVIGATION.length > 0 ? (
            <nav
              aria-label="Navigation principale"
              className="hidden items-center gap-6 text-sm whitespace-nowrap lg:flex"
            >
              {NAVIGATION.map((item) => (
                <NavLink
                  key={`${item.to}#${item.hash ?? ''}`}
                  item={item}
                  className="font-medium text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-foreground"
                />
              ))}
            </nav>
          ) : null}
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <ThemeSwitchButton />
            {user === null ? (
              <>
                <Button
                  variant="ghost"
                  className={inMenuWhenNarrow}
                  nativeButton={false}
                  render={<Link to="/login" />}
                >
                  Connexion administrateur
                </Button>
                {authSettings.signUp ? (
                  <Button nativeButton={false} render={<Link to="/sign-up" />}>
                    Créer un compte
                    <ArrowRight
                      data-icon="inline-end"
                      className="motion-safe:transition-transform motion-safe:group-hover/button:translate-x-0.5"
                    />
                  </Button>
                ) : null}
              </>
            ) : (
              <>
                <Button
                  nativeButton={false}
                  render={<Link to={SIGNED_IN_HOME} />}
                >
                  Accéder à mon espace
                  <ArrowRight
                    data-icon="inline-end"
                    className="motion-safe:transition-transform motion-safe:group-hover/button:translate-x-0.5"
                  />
                </Button>
                <UserMenu user={user} className={inMenuWhenNarrow} />
              </>
            )}
            {NAVIGATION.length > 0 ? <MobileMenu user={user} /> : null}
          </div>
        </div>
      </header>
      {/* A link to an element with an id stops it below the sticky header, h-16. This wins over a scroll-mt-* on the element. */}
      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 outline-none [&_[id]]:scroll-mt-16"
      >
        <AuthSettingsProvider value={authSettings}>
          <PageOutlet />
        </AuthSettingsProvider>
      </main>
      <footer className="border-t bg-muted/40">
        {FOOTER_DETAILS.length > 0 ? (
          <dl className="mx-auto flex w-full max-w-6xl flex-wrap gap-x-12 gap-y-4 px-4 pt-8 text-sm">
            {FOOTER_DETAILS.map((detail) => (
              <div key={detail.label}>
                <dt className="font-medium">{detail.label}</dt>
                <dd className="mt-1 whitespace-pre-line text-muted-foreground">
                  {detail.href !== undefined ? (
                    <a
                      href={detail.href}
                      className="transition-colors hover:text-foreground"
                    >
                      {detail.value}
                    </a>
                  ) : (
                    detail.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <Brand />
            <p className="text-sm text-muted-foreground empty:hidden sm:border-l sm:pl-4">
              {APP_TAGLINE}
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            © {year} {APP_NAME}
          </p>
        </div>
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 pb-6 text-xs text-muted-foreground">
          <Link
            to="/confidentialite"
            className="underline underline-offset-4 transition-colors hover:text-foreground"
          >
            Politique de confidentialité
          </Link>
          <span>Notice provisoire — informations légales à compléter</span>
        </div>
      </footer>
    </div>
  )
}

function Brand() {
  return (
    <Link to="/" title={APP_NAME} className="flex min-w-0 items-center gap-2.5">
      <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg shadow-xs">
        <AppMark className="size-10 rounded-lg object-cover" />
      </span>
      <span className="line-clamp-2 text-sm leading-tight font-semibold tracking-tight text-balance sm:text-base">
        {APP_NAME}
      </span>
    </Link>
  )
}

/** A link to a page, or to a section on it. A section link is current only while the address names it. */
function NavLink({
  item,
  className,
  onClick,
}: {
  item: NavItem
  className: string
  onClick?: () => void
}) {
  return (
    <Link
      to={item.to}
      hash={item.hash}
      hashScrollIntoView={{ behavior: 'smooth', block: 'start' }}
      activeOptions={{ includeHash: item.hash !== undefined }}
      className={className}
      onClick={onClick}
    >
      {item.label}
    </Link>
  )
}

function UserMenu({ user, className }: { user: User; className?: string }) {
  const submitSignOut = useServerFn(signOut)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label="Votre compte"
            className={className}
          />
        }
      >
        <UserAvatar user={user} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="min-w-56">
        <div className="p-2">
          <UserIdentity user={user} />
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link to="/settings" />}>
          <UserCog />
          Paramètres du compte
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => void submitSignOut()}>
          <LogOut />
          Se déconnecter
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function MobileMenu({ user }: { user: User | null }) {
  const [open, setOpen] = useState(false)
  const submitSignOut = useServerFn(signOut)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label="Ouvrir le menu"
            className="lg:hidden"
          />
        }
      >
        <Menu />
      </SheetTrigger>
      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle>{APP_NAME}</SheetTitle>
        </SheetHeader>
        <nav
          aria-label="Navigation principale"
          className="flex flex-col gap-1 px-2"
        >
          {NAVIGATION.map((item) => (
            <NavLink
              key={`${item.to}#${item.hash ?? ''}`}
              item={item}
              className="rounded-lg px-3 py-2.5 text-base text-muted-foreground transition-colors hover:bg-muted hover:text-foreground data-[status=active]:bg-muted data-[status=active]:text-foreground"
              onClick={() => setOpen(false)}
            />
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-1 border-t p-4">
          {user === null ? (
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link to="/login" />}
              onClick={() => setOpen(false)}
            >
              Connexion administrateur
            </Button>
          ) : (
            <>
              <div className="px-2.5 pb-2">
                <UserIdentity user={user} />
              </div>
              <Button
                variant="ghost"
                className="justify-start"
                nativeButton={false}
                render={<Link to="/settings" />}
                onClick={() => setOpen(false)}
              >
                <UserCog />
                Paramètres du compte
              </Button>
              <Button
                variant="ghost"
                className="justify-start"
                onClick={() => {
                  setOpen(false)
                  void submitSignOut()
                }}
              >
                <LogOut />
                Se déconnecter
              </Button>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

function UserIdentity({ user }: { user: User }) {
  return (
    <div className="flex items-center gap-3">
      <UserAvatar user={user} />
      <div className="grid min-w-0 text-sm leading-tight">
        <span className="truncate font-medium empty:hidden">
          {user.fullName.trim()}
        </span>
        <span className="truncate text-xs text-muted-foreground">
          {user.email}
        </span>
      </div>
    </div>
  )
}

/** The visitor's photo, or their initials without one or while it loads. With no name, the email's first letter. */
function UserAvatar({ user }: { user: User }) {
  return (
    <Avatar>
      <AvatarImage src={user.avatarUrl ?? undefined} alt="" />
      <AvatarFallback>
        {initials(user.fullName.trim() || user.email)}
      </AvatarFallback>
    </Avatar>
  )
}

/** Whether the page has scrolled away from its top. False on the server, and on the first render. */
function useScrolled(): boolean {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 0)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  return scrolled
}
