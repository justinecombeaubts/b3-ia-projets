import { Link, createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import {
  defineQuery,
  definePage,
  guardRoute,
  pageHead,
  useCurrentUser,
  DefaultErrorOverlay,
  formatDate,
  formatNumber,
  isForbiddenError,
  useFormatting,
} from '@softr/sdk'
import { ds } from '@softr/sdk/server'
import { Skeleton } from '#/components/ui/skeleton.tsx'
import { PageHeader } from '#/components/kit/page-header.tsx'
import { todayIn } from '#/lib/today.ts'
import { Button } from '#/components/ui/button.tsx'
import { BarPanel, DonutPanel } from '#/components/kit/charts.tsx'
import { Panel } from '#/components/kit/panel.tsx'
import { StatTile } from '#/components/kit/stat-tile.tsx'
import { StatusBadge } from '#/components/kit/status-badge.tsx'
import { Item } from '#/components/ui/item.tsx'
import { fieldText } from '#/lib/field-text.ts'
import { labelOf, toneOf, byChoices, relativeTime } from '#/lib/figures.ts'
import { LocaleText } from '#/components/kit/locale-text.tsx'

/**
 * A dashboard from a list of panels over one or more tables, every number a server-side aggregate rather
 * than a count of fetched rows: a page holds at most 100 records, so `records.length` would understate any
 * real table and the number would quietly be wrong rather than visibly missing.
 *
 * One query per table the panels read, one server function running every panel's request at once, and a
 * tile, a chart or a list per panel. The panels are the call's; this file holds what every dashboard has.
 */

const pageSettings = definePage({
  visibility: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
  title: 'Suivi commercial',
})

const demandesQuery = defineQuery({
  id: 'metricsDashboardDemandes',
  datasourceId: '58877e9e-6197-4940-81cf-d5a46f108921',
  fields: {
    statut: 'UWyjJ',
    type: 'Tr7Cp',
    service: 'U2MoK',
    nom: 'SdlMZ',
    'Created At': 'E9oMf',
  },
  permissions: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
})

/** The headline, in the business's words, and the line under it on what the page shows. */
const TITLE = 'Suivi commercial'
const SUBTITLE = 'Demandes, devis et commandes en temps réel'

/** True when the headline greets the signed-in visitor by name: a home that is their own work. */
const GREET = false as boolean

const loadDashboard = createServerFn().handler(async ({ context }) => {
  // Read on the server, so the header's date and every overdue row agree with the figures. It is today in
  // the app's time zone, and in UTC while a first visit has not reported the visitor's zone.
  const today = todayIn(context.formatting.timeZone).day
  const [
    p1,
    p2,
    p3,
    p4,
    p5,
    p6,
    p7,
    demandesTypeChoices,
    demandesServiceChoices,
    demandesStatutChoices,
  ] = await Promise.all([
    ds.metric(demandesQuery, (q) => q.$count),
    ds
      .metric(demandesQuery, (q) => q.$count)
      .where((q) => q['statut'].is('d3eef1c3-939a-4a3d-be5e-72bda33252ba')),
    ds
      .metric(demandesQuery, (q) => q.$count)
      .where((q) => q['statut'].is('d3eef1c3-939a-4a3d-be5e-72bda33252ba')),
    ds
      .metric(demandesQuery, (q) => q.$count)
      .where((q) => q['statut'].is('300f2a01-d4cf-4011-b283-786c4c3ae522')),
    ds
      .chart(demandesQuery)
      .groupBy((q) => ({ x: q['type'] }))
      .metrics((q) => ({ v: q.$count }))
      .orderBy((q) => q.v.desc),
    ds.list(demandesQuery).limit(500),
    ds
      .list(demandesQuery)
      .orderBy((q) => q['Created At'].desc)
      .limit(5),
    ds.choices(demandesQuery, 'type'),
    ds.choices(demandesQuery, 'service'),
    ds.choices(demandesQuery, 'statut'),
  ])
  return {
    today,
    now: new Date().toISOString(),
    p1: p1.value,
    p2: p2.value,
    p3: p3.value,
    p4: p4.value,
    p5: byChoices(
      p5.data.map((row) => ({
        x: labelOf(row.x, 'Type non renseigné'),
        v: row.v,
      })),
      demandesTypeChoices,
    ),
    p6: byChoices(
      demandesServiceChoices.map((choice) => ({
        x: choice.label.replace(/\s*[—–-]\s*\d+[\s\u00a0]*€\s*$/, ''),
        v: p6.records.filter((record) =>
          record.fields.service.some((service) => service.id === choice.id),
        ).length,
      })),
      demandesServiceChoices,
    ),
    p7: p7.records,
    demandesStatutChoices,
  }
})

export const Route = createFileRoute('/_app/dashboard')({
  beforeLoad: guardRoute(pageSettings),
  head: pageHead(pageSettings),
  loader: () => loadDashboard(),
  pendingComponent: LoadingSkeleton,
  errorComponent: ({ error, reset }: { error: unknown; reset: () => void }) =>
    isForbiddenError(error) ? (
      <div className="flex flex-col items-center gap-4 py-12 text-center">
        <p className="text-sm text-muted-foreground">
          You do not have access to this page.
        </p>
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link to="/" />}
        >
          Go to home
        </Button>
      </div>
    ) : (
      <DefaultErrorOverlay error={error} reset={reset} />
    ),
  component: DashboardPage,
})

function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-6 sm:gap-4 xl:grid-cols-4">
          <Skeleton className="h-32 rounded-xl sm:col-span-3 xl:col-span-1" />
          <Skeleton className="h-32 rounded-xl sm:col-span-3 xl:col-span-1" />
          <Skeleton className="h-32 rounded-xl sm:col-span-3 xl:col-span-1" />
          <Skeleton className="h-32 rounded-xl sm:col-span-3 xl:col-span-1" />
        </div>
        <div className="flex flex-wrap gap-4">
          <Skeleton className="h-80 rounded-xl min-w-[16rem] grow basis-[calc(33.333%-0.667rem)]" />
          <Skeleton className="h-80 rounded-xl min-w-[20rem] grow basis-[calc(50%-0.5rem)]" />
        </div>
        <div className="flex flex-wrap gap-4">
          <Skeleton className="h-80 rounded-xl min-w-[16rem] grow basis-[calc(33.333%-0.667rem)]" />
        </div>
      </div>
    </div>
  )
}

function DashboardPage() {
  const data = Route.useLoaderData()
  const formatting = useFormatting()
  const firstName = useCurrentUser()?.fullName.trim().split(/\s+/)[0] ?? ''
  const headline =
    GREET && firstName !== '' ? `Welcome back, ${firstName}` : TITLE
  const dateLine = formatDate(
    data.today,
    { ...formatting, dateLocale: 'fr-FR', language: 'fr' },
    { dateStyle: 'full' },
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title={headline}
        description={
          <LocaleText>
            {[dateLine, SUBTITLE].filter((text) => text !== '').join(' · ')}
          </LocaleText>
        }
      ></PageHeader>
      {/* One gap between the tiles and the panels, the same as between the panels' rows. */}
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-6 sm:gap-4 xl:grid-cols-4">
          <Link
            to="/demandes"
            className="block h-full sm:col-span-3 xl:col-span-1"
          >
            <StatTile
              label="Demandes"
              value={formatNumber(data.p1, formatting)}
            />
          </Link>
          <Link
            to="/demandes"
            className="block h-full sm:col-span-3 xl:col-span-1"
          >
            <StatTile
              label="Devis envoyés"
              value={formatNumber(data.p2, formatting)}
            />
          </Link>
          <Link
            to="/demandes"
            className="block h-full sm:col-span-3 xl:col-span-1"
          >
            <StatTile
              label="À relancer"
              value={formatNumber(data.p3, formatting)}
            />
          </Link>
          <Link
            to="/demandes"
            className="block h-full sm:col-span-3 xl:col-span-1"
          >
            <StatTile
              label="Payées"
              value={formatNumber(data.p4, formatting)}
            />
          </Link>
        </div>
        <div className="space-y-4">
          <div className="flex flex-wrap gap-4">
            <Panel
              title="Répartition des demandes"
              action={
                <Link
                  to="/demandes"
                  className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  Tout voir →
                </Link>
              }
              className="min-w-[16rem] grow basis-[calc(33.333%-0.667rem)]"
            >
              <DonutPanel
                rows={data.p5.map((row, index) => ({
                  ...row,
                  c:
                    (
                      {
                        Devis: 'var(--chart-1)',
                        Info: 'var(--chart-3)',
                        Commande: 'var(--chart-2)',
                      } as Record<string, string>
                    )[row.x] ??
                    ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)'][
                      index % 3
                    ],
                }))}
                format={(value) => formatNumber(value, formatting)}
              />
            </Panel>
            <Panel
              title="Services demandés"
              action={
                <Link
                  to="/demandes"
                  className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  Tout voir →
                </Link>
              }
              className="min-w-[20rem] grow basis-[calc(50%-0.5rem)]"
            >
              <BarPanel
                rows={data.p6.map((row, index) => ({
                  ...row,
                  c:
                    ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)'][
                      index % 3
                    ] ?? 'var(--chart-1)',
                }))}
                colors={{ v: 'var(--chart-1)' }}
                series={['v']}
                labels={{ v: 'Nombre de demandes' }}
                stacked={false}
                format={(value) => formatNumber(value, formatting)}
              />
            </Panel>
          </div>
          <div className="flex flex-wrap gap-4">
            <Panel
              title="Dernières demandes"
              className="min-w-[16rem] grow basis-[calc(33.333%-0.667rem)]"
            >
              {data.p7.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Nothing here yet.
                </p>
              ) : (
                <ul className="divide-y [&>li:has(+li>a:hover)]:border-transparent [&>li:has(>a:hover)]:border-transparent">
                  {data.p7.map((row) => (
                    <li key={row.id}>
                      <Item
                        className="flex-nowrap"
                        render={
                          <Link to="/demandes" search={{ record: row.id }} />
                        }
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {fieldText(row.fields['nom']) || 'Untitled'}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {[
                              fieldText(row.fields['service']).replace(
                                /\s*[—–-]\s*\d+[\s\u00a0]*€/g,
                                '',
                              ),
                            ]
                              .filter((text) => text !== '')
                              .join(' · ')}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                            <LocaleText>
                              {relativeTime(
                                row.fields['Created At'],
                                data.now,
                                {
                                  ...formatting,
                                  dateLocale: 'fr-FR',
                                  language: 'fr',
                                },
                              )}
                            </LocaleText>
                          </span>
                          {fieldText(row.fields['statut']) === '' ? null : (
                            <StatusBadge
                              label={fieldText(row.fields['statut'])}
                              color={toneOf(
                                data.demandesStatutChoices,
                                fieldText(row.fields['statut']),
                              )}
                            />
                          )}
                        </div>
                      </Item>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      </div>
    </div>
  )
}
