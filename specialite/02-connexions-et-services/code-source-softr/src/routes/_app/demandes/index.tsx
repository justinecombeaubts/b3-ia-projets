import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import {
  definePage,
  guardRoute,
  pageHead,
  DefaultErrorOverlay,
  defineVisibility,
  isAuthorized,
  isForbiddenError,
} from '@softr/sdk'
import { ArrowLeft, ChevronDown, ChevronUp, InboxIcon } from 'lucide-react'
import { DemandesCreateDialog } from '#/components/DemandesCreateDialog.tsx'
import { DemandesRecord } from '#/components/DemandesRecord.tsx'
import { EmptyState } from '#/components/kit/empty-state.tsx'
import { FilterMenu } from '#/components/kit/filter-menu.tsx'
import { ChoiceDot } from '#/components/kit/inline-edit.tsx'
import { useRecordById } from '#/components/kit/record-sheet.tsx'
import { SearchBox } from '#/components/kit/search-box.tsx'
import { RecordSkeleton } from '#/components/kit/skeletons.tsx'
import { usePageReload } from '#/components/kit/navigation-progress.tsx'
import { Badge } from '#/components/ui/badge.tsx'
import { Button } from '#/components/ui/button.tsx'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#/components/ui/empty.tsx'
import { FieldError } from '#/components/ui/field.tsx'
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '#/components/ui/item.tsx'
import { Skeleton } from '#/components/ui/skeleton.tsx'
import { fieldText } from '#/lib/field-text.ts'
import { optionsWithoutServicePrices } from '#/lib/service-display.ts'
import { useOverrides } from '#/lib/use-overrides.ts'
import { cn } from '#/lib/utils.ts'
import { idsOf, paramOf } from '#/lib/field-values.ts'
import {
  FIELDS,
  listItems,
  loadOptions,
  loadRecord,
  toRow,
} from '#/server/demandes.ts'
import type { Loaded, Options, Patch, Row } from '#/server/demandes.ts'

/**
 * The demandes as a queue: the list on the left, the open demande on the right, one page. The list
 * is the entity's own read, searched and filtered by URL search params as a list page's is, a page at a
 * time. The open demande is `?record=<id>`, so a link opens it; one the loaded rows hold shows
 * at once, any other is read by its id. ↑ and ↓, or j and k, move through the rows.
 *
 * The record itself — its fields, Edit and Delete — is the entity's record view. This page decides what
 * follows: a save reads that demande again, a delete moves to the next one, an added one opens.
 * Below `md`, one side shows at a time, and Back returns to the list.
 */

const pageSettings = definePage({
  visibility: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
  title: 'Demandes',
})
// Who may write: the groups each write is declared for, so the page hides what the server would refuse.
const canCreateRule = defineVisibility({
  userGroupTypes: ['LOGGED_IN_USERS'],
  customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
})
const canEditRule = defineVisibility({
  userGroupTypes: ['LOGGED_IN_USERS'],
  customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
})
const canDeleteRule = defineVisibility({
  userGroupTypes: ['LOGGED_IN_USERS'],
  customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
})

type Search = {
  q?: string
  status?: string
  sort?: string
  dir?: 'asc' | 'desc'
  type?: string
  service?: string
  /** The open demande. */
  record?: string
}

export const Route = createFileRoute('/_app/demandes/')({
  beforeLoad: guardRoute(pageSettings),
  head: pageHead(pageSettings),
  validateSearch: (search: Record<string, unknown>): Search => ({
    ...(typeof search.q === 'string' && search.q !== '' ? { q: search.q } : {}),
    ...(FIELDS.status &&
    typeof search.status === 'string' &&
    search.status !== ''
      ? { status: search.status }
      : {}),
    ...(typeof search.sort === 'string' && search.sort !== ''
      ? { sort: search.sort }
      : {}),
    ...(search.dir === 'asc' || search.dir === 'desc'
      ? { dir: search.dir }
      : {}),
    type:
      typeof search.type === 'string' && search.type !== ''
        ? search.type
        : undefined,
    service:
      typeof search.service === 'string' && search.service !== ''
        ? search.service
        : undefined,
    ...(typeof search.record === 'string' && search.record !== ''
      ? { record: search.record }
      : {}),
  }),
  // Only the filters: opening a demande must not read the list again.
  loaderDeps: ({ search }) => ({
    q: search.q,
    ...(FIELDS.status ? { status: search.status } : {}),
    type: search.type,
    service: search.service,
    sort: search.sort,
    dir: search.dir,
  }),
  loader: async ({ deps, context }) => {
    // What the status, the filters and the record's controls pick from, read beside the rows.
    const [rows, options] = await Promise.all([
      listItems({ data: deps }),
      loadOptions(),
    ])
    return {
      ...rows,
      options,
      canCreate: isAuthorized(canCreateRule, context),
      canEdit: isAuthorized(canEditRule, context),
      canDelete: isAuthorized(canDeleteRule, context),
    }
  },
  pendingComponent: InboxSkeleton,
  // The skeleton is for a page with nothing on it yet. A search or a filter keeps the page as it is,
  // the search box too, so the box does not unmount while the user types.
  pendingMs: Infinity,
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
  component: ItemsInbox,
})

/**
 * The two sides share the window from `md` up, and each scrolls on its own. The frame fills what is left
 * of the shell's main, so it needs no shell sizes. The zero basis keeps the list from stretching main,
 * and the floor keeps both sides usable on a short window.
 */
const FRAME =
  'grid lg:min-h-96 lg:flex-1 lg:basis-0 lg:grid-cols-[minmax(320px,400px)_1fr]'

/** How long ago an instant was, in the largest unit that fits, as "3h ago". */
function ago(value: string, now: number, locale: string): string {
  const seconds = (new Date(value).getTime() - now) / 1000
  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ] as const
  const [unit, size] = units.find(
    ([, length]) => Math.abs(seconds) >= length,
  ) ?? ['second', 1]
  return new Intl.RelativeTimeFormat(locale, {
    style: 'long',
    numeric: 'auto',
  }).format(Math.round(seconds / size), unit)
}

function ItemsInbox() {
  const loaded = Route.useLoaderData()
  const { records: initialRecords, nextOffset: initialNextOffset } = loaded
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const router = useRouter()
  const overrides = useOverrides<Patch>()
  const fetchRow = useServerFn(loadRecord)
  const { canCreate, canEdit, canDelete } = Route.useLoaderData()

  const [base, setBase] = useState(loaded)
  const [extraRecords, setExtraRecords] = useState<typeof initialRecords>([])
  const [nextOffset, setNextOffset] = useState(initialNextOffset)
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreFailed, setMoreFailed] = useState(false)
  // Demandes added on this page, above the rows the loader read.
  const [added, setAdded] = useState<typeof initialRecords>([])
  // A demande read again after a save, in place of the row the loader read. Null once it is gone.
  const [fresh, setFresh] = useState<
    Record<string, (typeof initialRecords)[number] | null | undefined>
  >({})
  // Each demande's saves, so its view starts over from what was read after each.
  const [reads, setReads] = useState<Record<string, number | undefined>>({})
  // Reset during render when the loader re-runs (filters or sort changed), so no stale page shows once.
  if (loaded !== base) {
    setBase(loaded)
    setExtraRecords([])
    setNextOffset(initialNextOffset)
    setMoreFailed(false)
    setAdded([])
    setFresh({})
  }
  // The loader's latest read, so a page read that started before a reset is dropped.
  const latest = useRef(loaded)
  useEffect(() => {
    latest.current = loaded
  }, [loaded])

  const held = [...added, ...initialRecords, ...extraRecords]
  const allRecords = held.flatMap((record) => {
    const read = fresh[record.id]
    return read === null ? [] : [read ?? record]
  })
  // What the loader counted, with the adds and deletes on this page since.
  const total = loaded.total + added.length - (held.length - allRecords.length)
  const openId = search.record
  const index =
    openId === undefined
      ? -1
      : allRecords.findIndex((record) => record.id === openId)
  const previous = index > 0 ? allRecords[index - 1] : undefined
  // With nothing open, ↓ opens the first.
  const next =
    openId === undefined
      ? allRecords[0]
      : index === -1
        ? undefined
        : allRecords[index + 1]
  // Past the last loaded row, ↓ reads the next page.
  const hasNext = next !== undefined || (index !== -1 && nextOffset !== null)
  // The open demande as the page holds it. Any other is read by its id.
  const shown =
    openId === undefined
      ? undefined
      : index === -1
        ? fresh[openId]
        : allRecords[index]

  // "3h ago" depends on the moment it is rendered, so it shows once the page is in the browser.
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => setNow(Date.now()), [])

  /** Reads the next page onto the list. Returns its new rows: none if it failed or the list was reset meanwhile. */
  async function loadMore(): Promise<typeof initialRecords> {
    if (nextOffset === null || loadingMore) return []
    setLoadingMore(true)
    setMoreFailed(false)
    const startedOn = loaded
    try {
      const result = await listItems({
        data: {
          q: search.q,
          status: search.status,
          type: search.type,
          service: search.service,
          sort: search.sort,
          dir: search.dir,
          offset: nextOffset,
        },
      })
      if (latest.current !== startedOn) return []
      // An add or a delete here shifts the server's rows, so a row can come again. It shows once.
      const rows = result.records.filter(
        (record) => !held.some((row) => row.id === record.id),
      )
      setExtraRecords((prev) => [...prev, ...rows])
      setNextOffset(result.nextOffset)
      return rows
    } catch {
      // A read that started before a reset is not this list's failure.
      if (latest.current === startedOn) setMoreFailed(true)
      return []
    } finally {
      setLoadingMore(false)
    }
  }

  /** One row as the view holds it: what the record view saved over what the loader read. */
  function rowOf(record: (typeof initialRecords)[number]): Row {
    return { ...toRow(record), ...overrides.of(record.id) }
  }

  // The history entry of the list a demande was opened from, so Back can return to it.
  const listEntry = useRef<number | null>(null)
  /** Remembers the list's entry when a demande opens from it. */
  function leavingList() {
    if (openId === undefined)
      listEntry.current = router.history.location.state.__TSR_index
  }

  /**
   * Opens a demande. From the list it adds a history entry; from another demande it replaces it,
   * so the browser's Back returns to the list.
   */
  function open(recordId: string) {
    leavingList()
    void navigate({
      search: (prev) => ({ ...prev, record: recordId }),
      replace: openId !== undefined,
      resetScroll: false,
    })
  }

  /** Back to the list: the entry it was opened from, or the list in place of this one. */
  function close() {
    if (
      listEntry.current !== null &&
      router.history.location.state.__TSR_index === listEntry.current + 1
    ) {
      listEntry.current = null
      router.history.back()
      return
    }
    void navigate({
      search: (prev) => ({ ...prev, record: undefined }),
      replace: true,
      resetScroll: false,
    })
  }

  /** The next row, past the last loaded one the first row of the next page. */
  async function goNext() {
    const target = next ?? (await loadMore())[0]
    if (target) open(target.id)
  }

  /** A demande that is gone: out of the list, and the next page read from one row earlier. */
  function drop(recordId: string) {
    setFresh((current) => ({ ...current, [recordId]: null }))
    // If it was not among the rows read, one row comes twice, and `loadMore` shows it once.
    // A cursor is not a row position, so it stays as it is.
    setNextOffset((offset) =>
      typeof offset === 'number' ? offset - 1 : offset,
    )
  }

  /** After a save: that demande read again, and its view started over from it. */
  async function reread(recordId: string) {
    const record = await fetchRow({ data: { recordId } })
    if (record === null) drop(recordId)
    else setFresh((current) => ({ ...current, [recordId]: record }))
    overrides.clear(recordId)
    setReads((current) => ({
      ...current,
      [recordId]: (current[recordId] ?? 0) + 1,
    }))
  }

  /** After a delete: the next row opens, or the one before at the end. The pages read stay. */
  function removed(recordId: string) {
    const at = allRecords.findIndex((record) => record.id === recordId)
    const after =
      at === -1 ? undefined : (allRecords[at + 1] ?? allRecords[at - 1])
    if (after) open(after.id)
    else close()
    drop(recordId)
  }

  /** After Add: the new demande opens at the top of the list. */
  async function created(recordId: string) {
    // If the read fails, it still opens, and the view reads it by its id.
    const record = await fetchRow({ data: { recordId } }).catch(() => null)
    if (record !== null) setAdded((current) => [record, ...current])
    open(recordId)
  }

  function clearFilters() {
    void navigate({
      search: (prev) => ({
        ...prev,
        q: undefined,
        status: undefined,
        type: undefined,
        service: undefined,
      }),
    })
  }

  const list = useRef<HTMLDivElement>(null)
  const pane = useRef<HTMLElement>(null)

  // j and k move through the rows anywhere. ↑ and ↓ do it only in the list, so they still scroll the record.
  // Typing, a menu and a dialog keep their own keys.
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey
    )
      return
    const arrow = event.key === 'ArrowDown' || event.key === 'ArrowUp'
    if (!arrow && event.key !== 'j' && event.key !== 'k') return
    if (
      arrow &&
      !(event.target instanceof Node && list.current?.contains(event.target))
    )
      return
    const down = event.key === 'ArrowDown' || event.key === 'j'
    if (
      event.target instanceof Element &&
      event.target.closest(
        'input, textarea, select, [contenteditable="true"], [role="menu"], [role="listbox"]',
      )
    )
      return
    if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return
    if (down && hasNext) {
      event.preventDefault()
      void goNext()
    } else if (!down && previous) {
      event.preventDefault()
      open(previous.id)
    }
  })
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  // The open row stays in sight, and the record starts at its top.
  // When focus is in the list, it follows the open row, so a screen reader reads the right one.
  useEffect(() => {
    const row = list.current?.querySelector<HTMLElement>('[aria-current]')
    row?.scrollIntoView({ block: 'nearest' })
    if (list.current?.contains(document.activeElement))
      row?.focus({ preventScroll: true })
    pane.current?.scrollTo({ top: 0 })
  }, [openId])

  const isLoading = usePageReload()

  const filtering = [search.q, search.status, search.type, search.service].some(
    (value) => value !== undefined,
  )

  /** The status as a dot in its choice's own colour, its label on hover and for a screen reader. Placed by the caller's className. */
  function statusDot(
    record: (typeof initialRecords)[number],
    className?: string,
  ) {
    if (!FIELDS.status) return null
    const status = rowOf(record).status
    const choice = loaded.options.status?.find((column) => column.id === status)
    // A choice deleted in Studio since reads as the label the record holds, uncoloured.
    const label = choice?.label ?? fieldText(record.fields[FIELDS.status.name])
    return (
      <span
        title={label}
        className={cn('flex h-5 shrink-0 items-center', className)}
      >
        <ChoiceDot color={choice?.color} />
        <span className="sr-only">{label}</span>
      </span>
    )
  }

  // Back, on a phone, at the bar's left; its place in the list and ↑ ↓ at the right, before Edit.
  const toolbar = (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        className="mr-auto lg:hidden"
        aria-label="Retour à la liste des demandes"
        onClick={close}
      >
        <ArrowLeft />
      </Button>
      <div className="flex items-center gap-1">
        {index !== -1 && (
          <span className="px-1 text-sm text-muted-foreground tabular-nums">
            {index + 1} sur {total}
          </span>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Demande précédente"
          disabled={previous === undefined}
          onClick={() => previous && open(previous.id)}
        >
          <ChevronUp />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Demande suivante"
          disabled={!hasNext || loadingMore}
          onClick={() => void goNext()}
        >
          <ChevronDown />
        </Button>
      </div>
    </>
  )

  function view(record: Loaded) {
    return (
      <DemandesRecord
        key={`${record.id}:${reads[record.id] ?? 0}`}
        record={{ ...record, options: loaded.options }}
        toolbar={toolbar}
        onClose={close}
        canEdit={canEdit}
        canDelete={canDelete}
        onSaved={(patch) => overrides.onSaved(record.id, patch)}
        onChanged={() => reread(record.id)}
        onDeleted={() => removed(record.id)}
      />
    )
  }

  const gone = (
    <EmptyState
      title="Demande introuvable"
      description="Cette demande a peut-être été supprimée ou vous ne disposez pas des autorisations nécessaires."
    >
      <Button variant="outline" size="sm" onClick={close}>
        Back to demandes
      </Button>
    </EmptyState>
  )

  return (
    <div className={FRAME}>
      <section
        aria-label="Demandes"
        className={cn(
          'flex min-h-0 flex-col gap-3 lg:border-r lg:pr-4',
          openId !== undefined && 'max-lg:hidden',
        )}
      >
        {/* As tall as the record's bar beside it, so the two read as one line. */}
        <div className="flex min-h-10 items-center gap-2">
          <h1 className="text-base font-semibold">Demandes</h1>
          <Badge variant="secondary">{total}</Badge>
          <div className="ml-auto">
            {canCreate && (
              <DemandesCreateDialog
                options={loaded.options}
                trigger="secondary"
                onCreated={created}
              />
            )}
          </div>
        </div>

        {/* The search box sizes itself for a page's toolbar; here it takes the pane's width. */}
        <div className="*:sm:w-full">
          <SearchBox
            value={search.q}
            placeholder="Rechercher une demande…"
            onApply={(q) =>
              void navigate({ search: (prev) => ({ ...prev, q }) })
            }
          />
        </div>
        {/* The filters keep to one line and scroll sideways past the pane's width. Nothing to show, no row. */}
        <div className="-m-1 flex flex-wrap items-center gap-2 p-1 empty:hidden">
          {FIELDS.status && (
            <FilterMenu
              name={FIELDS.status.name}
              options={loaded.options.status ?? []}
              selected={idsOf(search.status)}
              onChange={(ids) =>
                void navigate({
                  search: (prev) => ({ ...prev, status: paramOf(ids) }),
                })
              }
            />
          )}
          <FilterMenu
            name={'Type'}
            options={loaded.options.type ?? []}
            selected={idsOf(search.type)}
            onChange={(ids) =>
              void navigate({
                search: (prev) => ({ ...prev, type: paramOf(ids) }),
              })
            }
          />
          <FilterMenu
            name={'Service'}
            options={optionsWithoutServicePrices(loaded.options.service ?? [])}
            selected={idsOf(search.service)}
            onChange={(ids) =>
              void navigate({
                search: (prev) => ({ ...prev, service: paramOf(ids) }),
              })
            }
          />
          {filtering && (
            <Button variant="ghost" onClick={clearFilters}>
              Effacer les filtres
            </Button>
          )}
        </div>

        <div
          ref={list}
          aria-busy={isLoading}
          className={cn(
            '-mx-1 min-h-0 flex-1 space-y-3 overflow-y-auto px-1 pb-1 transition-opacity',
            isLoading && 'pointer-events-none opacity-50',
          )}
        >
          {allRecords.length === 0 ? (
            filtering ? (
              <EmptyState
                title="Aucune demande correspondante"
                description="Essayez une autre recherche ou réinitialisez les filtres."
              >
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  Réinitialiser les filtres
                </Button>
              </EmptyState>
            ) : (
              <EmptyState
                title="Aucune demande pour le moment"
                description="Les nouvelles demandes apparaîtront ici."
              />
            )
          ) : (
            <div
              role="list"
              aria-label="Demandes"
              aria-keyshortcuts="ArrowDown ArrowUp j k"
              className="flex flex-col border-t border-border"
            >
              {allRecords.map((record) => {
                const row = rowOf(record)
                return (
                  <div
                    key={record.id}
                    role="listitem"
                    className="border-b border-border"
                  >
                    <Item
                      size="sm"
                      variant={record.id === openId ? 'muted' : 'default'}
                      aria-current={record.id === openId || undefined}
                      className="flex-nowrap items-start"
                      render={
                        <Link
                          to="."
                          search={(prev) => ({ ...prev, record: record.id })}
                          replace={openId !== undefined}
                          resetScroll={false}
                          onClick={(event) => {
                            // Safari does not focus a link on click. Focus it, so ↑ and ↓ work after a click.
                            event.currentTarget.focus()
                            leavingList()
                          }}
                        />
                      }
                    >
                      {statusDot(record)}
                      <ItemContent className="min-w-0 gap-0.5">
                        <div className="flex items-baseline gap-2">
                          <ItemTitle className="min-w-0 flex-1">
                            <span className="truncate">
                              {row.title === '' ? 'Untitled' : row.title}
                            </span>
                          </ItemTitle>
                          {now !== null && row.recordCreated && (
                            <time
                              dateTime={row.recordCreated}
                              className="shrink-0 text-xs text-muted-foreground tabular-nums"
                            >
                              {ago(row.recordCreated, now, 'fr-FR')}
                            </time>
                          )}
                        </div>
                        {fieldText(record.fields['message']) !== '' && (
                          <ItemDescription>
                            {fieldText(record.fields['message'])}
                          </ItemDescription>
                        )}
                        <div className="flex min-w-0 items-center gap-2">
                          <div className="min-w-0 flex-1 truncate">
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
                              <span>
                                {fieldText(record.fields['type']) || '—'}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {fieldText(record.fields['email']) || '—'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </ItemContent>
                    </Item>
                  </div>
                )
              })}
            </div>
          )}
          {nextOffset !== null && (
            <div className="flex flex-col items-center gap-2">
              {moreFailed && (
                <FieldError>
                  Impossible de charger davantage de demandes.
                </FieldError>
              )}
              <Button
                variant="outline"
                disabled={loadingMore}
                onClick={() => void loadMore()}
              >
                {loadingMore
                  ? 'Chargement…'
                  : moreFailed
                    ? 'Réessayer'
                    : 'Afficher plus de demandes'}
              </Button>
            </div>
          )}
        </div>
      </section>

      <section
        ref={pane}
        aria-label="Demande"
        className={cn(
          'min-h-0 lg:overflow-y-auto lg:pl-6',
          openId === undefined && 'max-lg:hidden',
        )}
      >
        {openId === undefined ? (
          <Empty className="h-full">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <InboxIcon />
              </EmptyMedia>
              <EmptyTitle>Sélectionnez une demande</EmptyTitle>
              <EmptyDescription>
                Choisissez une demande dans la liste pour consulter ses
                informations. Utilisez les flèches ↑ et ↓ pour naviguer.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : shown ? (
          view(shown)
        ) : (
          <RecordById key={openId} recordId={openId} gone={gone}>
            {view}
          </RecordById>
        )}
      </section>
    </div>
  )
}

/** A demande the loaded rows do not hold, read by its id: one further down the list, or one the filters leave out. */
function RecordById({
  recordId,
  gone,
  children,
}: {
  recordId: string
  gone: ReactNode
  children: (record: Loaded) => ReactNode
}) {
  const load = useServerFn(loadRecord)
  // The page read them already.
  const { options } = Route.useLoaderData()
  const { record, loading, failed, onRetry } = useRecordById<Loaded, Options>({
    recordId,
    load: (id) => load({ data: { recordId: id } }),
    loadOptions: () => Promise.resolve(options),
    // The pane has no close of its own: the list, Back and the keys move what is open.
    onClose: () => undefined,
  })
  if (loading) return <RecordSkeleton />
  if (failed) {
    return (
      <EmptyState
        title="Impossible de charger la demande"
        description="Veuillez réessayer dans quelques instants."
      >
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      </EmptyState>
    )
  }
  return record === null ? gone : children(record)
}

/** The first load: the list's rows in outline, and the record beside them from `md` up. */
function InboxSkeleton() {
  return (
    <div className={FRAME}>
      <div className="space-y-3 lg:border-r lg:pr-4">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-8 w-full" />
        {Array.from({ length: 8 }, (_, row) => (
          <div key={row} className="flex gap-3 px-3 py-2.5">
            <Skeleton className="mt-1.5 size-2 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
      <div className="hidden lg:block lg:pl-6">
        <RecordSkeleton />
      </div>
    </div>
  )
}
