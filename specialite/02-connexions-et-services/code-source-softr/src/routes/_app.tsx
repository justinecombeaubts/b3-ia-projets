import {
  Link,
  createFileRoute,
  redirect,
  useLocation,
} from '@tanstack/react-router'
import type { LinkProps } from '@tanstack/react-router'
import { createServerFn, useServerFn } from '@tanstack/react-start'
import {
  definePage,
  defineVisibility,
  guardRoute,
  isAuthorized,
  pageHead,
  useCurrentUser,
} from '@softr/sdk'
import type { PageSettings } from '@softr/sdk'
import { auth } from '@softr/sdk/server'
import {
  ChevronsUpDown,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Sun,
  UserCog,
  LayoutDashboard,
  Inbox,
  ClipboardCheck,
  Archive,
  FileArchive,
  ScrollText,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import {
  NavigationProgress,
  PageOutlet,
} from '#/components/kit/navigation-progress.tsx'
import { initials } from '#/components/kit/initials.ts'
import { Avatar, AvatarFallback, AvatarImage } from '#/components/ui/avatar.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu.tsx'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from '#/components/ui/sidebar.tsx'
import { Tabs, TabsList, TabsTrigger } from '#/components/ui/tabs.tsx'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#/components/ui/tooltip.tsx'
import { useTheme } from '#/components/ThemeProvider.tsx'
import { APP_HOME, AppMark } from '#/lib/app.ts'

/**
 * The signed-in shell: a sidebar on a desktop that becomes a drawer behind a trigger on
 * a phone, one menu item per page with the current one marked, and the visitor's photo
 * and name with a menu holding their name and email, a theme switch, their settings and Sign out.
 * Without a photo, or while it loads, the visitor's initials show instead.
 *
 * On a desktop a drag on the rail at the sidebar's edge resizes it, and opens it when it is
 * collapsed. A click on the rail or Cmd/Ctrl+B collapses the sidebar to its icons. Each item
 * then shows its label as a tooltip.
 *
 * The app's name takes at most two lines and the tagline one. A hover shows the full text.
 *
 * The top bar shows only on a phone. It stays at the top while the page scrolls. It holds
 * the trigger that opens the drawer, and the app's mark and name, which link to the home
 * page. A tap on a menu item closes the drawer.
 *
 * An item with a group shows under that group's label, and the groups keep the order of
 * their first items. Items with no group show under no label.
 *
 * The menu is typed against the route tree, so an item pointing at a page the app does
 * not have is a type error rather than a dead link. Sign out ends every session the
 * visitor has in this app, then lands on the login page.
 *
 * An item with a badge shows it as a pill on the right, for example a count of open
 * records. The shell reads no data, so no item has a badge until the app sets one.
 *
 * An item with a visibility shows only to the visitors it admits. Give it the same rule as
 * the page's route, so no one sees a link to a page that refuses them. Hiding the link
 * restricts nothing: the route's own rule does.
 *
 * The theme switch is not a menu item, so a click changes the theme and keeps the menu open.
 */

const APP_NAME = 'nocturne.tech_'

const APP_TAGLINE = 'Pilotage commercial'

type NavItem = {
  to: NonNullable<LinkProps['to']>
  label: string
  icon: LucideIcon
  badge?: number
  group?: string
  visibility?: PageSettings['visibility']
}

const NAVIGATION: ReadonlyArray<NavItem> = [
  {
    to: '/journal',
    label: 'Journal',
    icon: ScrollText,
    visibility: {
      userGroupTypes: ['LOGGED_IN_USERS'],
      customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
    },
  },
  {
    to: '/dashboard',
    label: 'Tableau de bord',
    icon: LayoutDashboard,
    visibility: {
      userGroupTypes: ['LOGGED_IN_USERS'],
      customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
    },
  },
  {
    to: '/demandes',
    label: 'Demandes',
    icon: Inbox,
    visibility: {
      userGroupTypes: ['LOGGED_IN_USERS'],
      customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
    },
  },
  {
    to: '/validation',
    label: 'Validation',
    icon: ClipboardCheck,
    visibility: {
      userGroupTypes: ['LOGGED_IN_USERS'],
      customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
    },
  },
]

const CONSERVATION_LINK: NavItem = {
  to: '/conservation',
  label: 'Conservation',
  icon: Archive,
  visibility: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
}

const SOURCE_BACKUP_LINK: NavItem = {
  to: '/sauvegarde-code',
  label: 'Sauvegardes',
  icon: FileArchive,
  visibility: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
}

const THEMES = [
  { value: 'system', label: 'Automatique', icon: Monitor },
  { value: 'light', label: 'Clair', icon: Sun },
  { value: 'dark', label: 'Sombre', icon: Moon },
] as const

const pageSettings = definePage({
  visibility: { userGroupTypes: ['LOGGED_IN_USERS'] },
})

const signOut = createServerFn({ method: 'POST' }).handler(async () => {
  await auth.signOut()
  throw redirect({ to: '/login', search: { signedOut: true } })
})

export const Route = createFileRoute('/_app')({
  beforeLoad: guardRoute(pageSettings),
  head: pageHead(pageSettings),
  component: AppShell,
})

function AppShell() {
  return (
    <SidebarProvider className="font-sans [&_h1]:font-sans [&_h2]:font-sans [&_h3]:font-sans [&_.font-heading]:font-sans">
      <NavigationProgress />
      <AppSidebar />
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-12 shrink-0 items-center gap-2 border-b bg-background px-4 md:hidden">
          <SidebarTrigger className="-ml-1.5" />
          <Link to={APP_HOME} className="flex min-w-0 items-center gap-2">
            <div className="flex size-6 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground shadow-xs">
              <AppMark className="size-3.5" />
            </div>
            <span className="truncate font-semibold tracking-tight">
              {APP_NAME}
            </span>
          </Link>
        </header>
        <main className="@container/main mx-auto flex w-full max-w-screen-2xl flex-1 flex-col gap-4 p-4 md:p-8">
          <PageOutlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}

function AppSidebar() {
  const { pathname } = useLocation()
  const user = useCurrentUser()
  const { setOpenMobile } = useSidebar()
  const items = [...NAVIGATION, CONSERVATION_LINK, SOURCE_BACKUP_LINK].filter(
    (item) =>
      item.visibility === undefined ||
      isAuthorized(defineVisibility(item.visibility), { user }),
  )
  // A group whose items are all hidden from this visitor has no entry, so its label is hidden too.
  const groups = new Map<string | undefined, NavItem[]>()
  for (const item of items)
    groups.set(item.group, [...(groups.get(item.group) ?? []), item])

  function matches(to: string): boolean {
    return to === '/'
      ? pathname === '/'
      : pathname === to || pathname.startsWith(`${to}/`)
  }
  // A page under an item is that item's, as a record under its list. When two items match, as a list and
  // its board at `<list>/board`, only the longer one is current.
  const current = items
    .filter((item) => matches(item.to))
    .sort((a, b) => b.to.length - a.to.length)[0]?.to

  function isCurrent(to: string): boolean {
    return to === current
  }

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader>
        {/* The collapse control lives here, not in a bar of its own above the page: on a desktop that bar held one icon. */}
        <div className="flex items-center gap-2.5 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:gap-1">
          {/* The brand links home. The collapse control stays outside the link. Its label keeps a name when the collapsed sidebar hides the text. */}
          <Link
            to={APP_HOME}
            aria-label={APP_NAME}
            className="flex min-w-0 flex-1 items-center gap-2.5"
            onClick={() => setOpenMobile(false)}
          >
            <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg shadow-xs">
              <AppMark className="size-10 rounded-lg object-cover" />
            </div>
            <div className="grid min-w-0 flex-1 leading-tight group-data-[collapsible=icon]:hidden">
              <span
                title={APP_NAME}
                className="line-clamp-2 text-sm font-semibold tracking-tight"
              >
                {APP_NAME}
              </span>
              <span
                title={APP_TAGLINE}
                className="truncate text-xs text-muted-foreground empty:hidden"
              >
                {APP_TAGLINE}
              </span>
            </div>
          </Link>
          <Tooltip>
            {/* The trigger renders the tooltip's trigger, not the other way round, so it keeps its own data-slot for the theme. */}
            <SidebarTrigger
              className="hidden md:flex"
              render={<TooltipTrigger />}
            />
            <TooltipContent side="right">
              Toggle sidebar (Ctrl or ⌘ + B)
            </TooltipContent>
          </Tooltip>
        </div>
      </SidebarHeader>
      <SidebarContent>
        {[...groups].map(([group, groupItems]) => (
          <SidebarGroup key={group ?? ''}>
            {group !== undefined && (
              <SidebarGroupLabel>{group}</SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {groupItems.map((item) => (
                  <SidebarMenuItem key={item.to}>
                    <SidebarMenuButton
                      isActive={isCurrent(item.to)}
                      tooltip={item.label}
                      render={<Link to={item.to} />}
                      onClick={() => setOpenMobile(false)}
                    >
                      <item.icon />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                    {item.badge !== undefined && (
                      <SidebarMenuBadge>{item.badge}</SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        {/* On a phone the drawer reaches the screen's bottom edge, where iOS takes the first tap for its own controls. */}
        <div className="pb-[max(0.5rem,env(safe-area-inset-bottom))] md:pb-0">
          <UserMenu />
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

function UserIdentity() {
  const user = useCurrentUser()
  // A visitor with no name shows their email instead, once.
  const fullName = user?.fullName.trim()
  const name = fullName || user?.email || 'Signed in'

  return (
    <>
      <Avatar>
        <AvatarImage src={user?.avatarUrl ?? undefined} alt="" />
        <AvatarFallback>{initials(name)}</AvatarFallback>
      </Avatar>
      <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
        <span className="truncate font-medium">{name}</span>
        {fullName ? (
          <span className="truncate text-xs text-muted-foreground">
            {user?.email}
          </span>
        ) : null}
      </div>
    </>
  )
}

function UserMenu() {
  const { theme, setTheme } = useTheme()
  const { setOpenMobile } = useSidebar()
  const submitSignOut = useServerFn(signOut)

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger render={<SidebarMenuButton size="lg" />}>
            <UserIdentity />
            <ChevronsUpDown className="ml-auto" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="top"
            align="start"
            sideOffset={8}
            className="min-w-56"
          >
            <div className="flex items-center gap-3 px-1.5 py-2">
              <UserIdentity />
            </div>
            <DropdownMenuSeparator />
            {/* The same inset as the menu items below, so the icon and the label line up with theirs. */}
            <div className="flex items-center gap-2 px-1.5 text-sm">
              <Palette className="size-4" />
              Thème
              <Tabs
                value={theme}
                onValueChange={(value) => {
                  const next = THEMES.find((option) => option.value === value)
                  if (next !== undefined) setTheme(next.value)
                }}
                className="ml-auto"
              >
                <TabsList>
                  {THEMES.map((option) => (
                    <Tooltip key={option.value}>
                      <TabsTrigger
                        value={option.value}
                        aria-label={option.label}
                        render={<TooltipTrigger />}
                      >
                        <option.icon />
                      </TabsTrigger>
                      <TooltipContent>{option.label}</TooltipContent>
                    </Tooltip>
                  ))}
                </TabsList>
              </Tabs>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              render={<Link to="/settings" />}
              onClick={() => setOpenMobile(false)}
            >
              <UserCog />
              Paramètres du compte
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void submitSignOut()}>
              <LogOut />
              Se déconnecter
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
