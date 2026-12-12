import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { defineMutation, defineQuery } from '@softr/sdk'
import { ds } from '@softr/sdk/server'
import { fieldText } from '#/lib/field-text.ts'
import {
  dateText,
  idsOf,
  linkId,
  linksOf,
  numberOf,
} from '#/lib/field-values.ts'

/** Fail closed even if a page setting changes or a role is no longer available. */
function requireDemandeAdmin(context: {
  user: { userGroupIds: readonly string[] } | null
}) {
  if (
    !context.user?.userGroupIds.includes('750fdf4c-b361-439a-a9fb-7e7a95d6ebd7')
  ) {
    throw new Error('Accès réservé aux administrateurs')
  }
}

/**
 * The demandes table as the app reads and writes it: its fields, its query and its mutations, the
 * server functions every view calls, and the one row shape they all hold a demande in. A view
 * imports what it shows from here and declares no query or write of its own, so a field added to
 * demandes is added here first — FIELDS or the extras, the query, the mutations, the validators —
 * and then shown where it belongs.
 *
 * The query also reads the roles a board's card shows: the owner, the due date, the priority, the
 * records it belongs to and the owner's picture. No mutation writes them. Writes are the title, the
 * status and the extras.
 */

export const FIELDS = {
  title: { name: 'nom', id: 'SdlMZ' } as const,
  recordKey: null as { name: never; id: never } | null,
  recordCreated: { name: 'Created At', id: 'E9oMf' } as {
    name: 'Created At'
    id: 'E9oMf'
  } | null,
  status: { name: 'statut', id: 'UWyjJ' } as {
    name: 'statut'
    id: 'UWyjJ'
  } | null,
  start: null as { name: never; id: never } | null,
  owner: null as { name: never; id: never } | null,
  end: null as { name: never; id: never } | null,
  priority: null as { name: never; id: never } | null,
  belongsTo: null as { name: never; id: never } | null,
  ownerPicture: null as { name: never; id: never } | null,
}

/** A web address as typed, trimmed, with https:// in front when it came without a scheme. */
function withScheme(url: string): string {
  const trimmed = url.trim()
  return trimmed === '' || /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`
}

/** Rows per page of a list. */
export const PAGE_SIZE = 50

/** Cards per page of one board column: its first read, and each one it asks for as it scrolls. */
export const COLUMN_PAGE_SIZE = 25

export const itemsQuery = defineQuery({
  id: 'readDemandes',
  datasourceId: '58877e9e-6197-4940-81cf-d5a46f108921',
  fields: {
    nom: 'SdlMZ',
    'Created At': 'E9oMf',
    statut: 'UWyjJ',
    type: 'Tr7Cp',
    email: 'RaCe4',
    entreprise: 'OtmqB',
    service: 'U2MoK',
    message: '8mh8E',
    budget: 'TyFfa',
    delai: 'epmkr',
    dateCreation: 'AaIxh',
    dateRelance: 'iVfAz',
    dateDevisEnvoi: 'swYS5',
    dateRelanceEffective: 'mikYw',
    lienPaiementTest: 'G18F9',
    erreurAutomatisation: '4Jw6S',
    nombreRelances: 'qpVQf',
  },
  permissions: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
})

export const createMutation = defineMutation({
  id: 'addDemandes',
  datasourceId: '58877e9e-6197-4940-81cf-d5a46f108921',
  operation: 'create',
  fields: {
    nom: 'SdlMZ',
    statut: 'UWyjJ',
    type: 'Tr7Cp',
    email: 'RaCe4',
    entreprise: 'OtmqB',
    service: 'U2MoK',
    message: '8mh8E',
    budget: 'TyFfa',
    delai: 'epmkr',
    dateCreation: 'AaIxh',
    dateRelance: 'iVfAz',
    dateDevisEnvoi: 'swYS5',
    dateRelanceEffective: 'mikYw',
    lienPaiementTest: 'G18F9',
    erreurAutomatisation: '4Jw6S',
    nombreRelances: 'qpVQf',
  },
  permissions: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
})

export const updateMutation = defineMutation({
  id: 'updateDemandes',
  datasourceId: '58877e9e-6197-4940-81cf-d5a46f108921',
  operation: 'update',
  fields: {
    nom: 'SdlMZ',
    statut: 'UWyjJ',
    type: 'Tr7Cp',
    email: 'RaCe4',
    entreprise: 'OtmqB',
    service: 'U2MoK',
    message: '8mh8E',
    budget: 'TyFfa',
    delai: 'epmkr',
    dateCreation: 'AaIxh',
    dateRelance: 'iVfAz',
    dateDevisEnvoi: 'swYS5',
    dateRelanceEffective: 'mikYw',
    lienPaiementTest: 'G18F9',
    erreurAutomatisation: '4Jw6S',
    nombreRelances: 'qpVQf',
  },
  permissions: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
})

export const deleteMutation = defineMutation({
  id: 'deleteDemandes',
  datasourceId: '58877e9e-6197-4940-81cf-d5a46f108921',
  operation: 'delete',
  permissions: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
})

/**
 * What each control picks from, by field: the status's and every SELECT's choices as the field holds them
 * now, and the rows each linked field can point at. Read once by a page and handed to its controls.
 */
export type Options = Record<
  string,
  Array<{ id: string; label: string; color?: string | null }> | undefined
>

/**
 * Every list a control picks from, for a loader to hand its page, its drawer and its Add dialog. Choices
 * are read live, so one added in Studio shows without a new build. Each list is a request of its own, so
 * all of them are read at once.
 */
export const loadOptions = createServerFn().handler(
  async ({ context }): Promise<Options> => {
    requireDemandeAdmin(context)
    const lists = {
      ...(FIELDS.status
        ? { status: ds.choices(itemsQuery, FIELDS.status.name) }
        : {}),
      // Under the role's field name, so an extra named priority keeps its own.
      ...(FIELDS.priority
        ? {
            [FIELDS.priority.name]: ds.choices(
              itemsQuery,
              FIELDS.priority.name,
            ),
          }
        : {}),
      type: ds.choices(itemsQuery, 'type'),
      service: ds.choices(itemsQuery, 'service'),
    }
    return Object.fromEntries(
      await Promise.all(
        Object.entries(lists).map(
          async ([key, list]) => [key, await list] as const,
        ),
      ),
    )
  },
)

/**
 * A choice id as a SELECT write takes it, once it is one of `choices`, the field's own now. Softr adds a
 * choice for an id it does not know, so a stale or forged id is refused rather than written.
 */
function multiChoiceIn(
  choices: Array<{ id: string }>,
  id: string,
): Array<{ id: string }> {
  return [choiceIn(choices, id)]
}

export function choiceIn(
  choices: Array<{ id: string }>,
  id: string,
): { id: string } {
  if (!choices.some((choice) => choice.id === id))
    throw new Error(`No choice with id "${id}"`)
  return { id }
}

/** What the list reads with: each of its search params, where to start, and the one board column it reads, if any. */
export const ListFilters = z.object({
  q: z.string().optional(),
  status: z.string().optional(),
  sort: z.string().optional(),
  dir: z.enum(['asc', 'desc']).optional(),
  type: z.string().optional(),
  service: z.string().optional(),
  // Load more sends `nextOffset` back as is: a row position, also as a numeric string, or the
  // datasource's own cursor, which is any other string.
  offset: z.union([z.coerce.number().int().min(0), z.string()]).optional(),
  /** A board column's choice id: only the rows with that status, a column's page at a time. */
  column: z.string().optional(),
})

/** One page of demandes, or of one board column, filtered and sorted as the list's search params say. */
export const listItems = createServerFn()
  .validator(ListFilters)
  // The call whole, not its data alone: a Mine filter reads the visitor off `call.context`.
  .handler(async (call) => {
    requireDemandeAdmin(call.context)
    const { data } = call
    // Declared inside the handler, never beside it: a function at module level that calls `ds` stays in the
    // browser bundle with its server-only import, and the build refuses the page.
    let list = ds
      .list(itemsQuery)
      .limit(data.column === undefined ? PAGE_SIZE : COLUMN_PAGE_SIZE)
      .offset(data.offset ?? null)
    const search = data.q
    if (search !== undefined && search !== '') {
      list = list.where((q) => q[FIELDS.title.name].contains(search))
    }
    if (FIELDS.status) {
      const status = FIELDS.status
      const statusIds = idsOf(data.status)
      if (statusIds.length > 0) {
        list = list.where((q) => q[status.name].isOneOf(statusIds))
      }
      // One board column: only the rows with its status.
      const column = data.column
      if (column !== undefined) {
        list = list.where((q) => q[status.name].is(column))
      }
    }
    const typeIds = idsOf(data.type)
    if (typeIds.length > 0) {
      list = list.where((q) => q['type'].isOneOf(typeIds))
    }
    const serviceIds = idsOf(data.service)
    if (serviceIds.length > 0) {
      list = list.where((q) => q['service'].isOneOf(serviceIds))
    }
    if (data.sort !== undefined) {
      const { sort, dir } = data
      list = list.orderBy((q) => {
        // A stale URL can name a field the query no longer has, so the lookup is one that can miss.
        const field = (q as Partial<typeof q>)[sort as keyof typeof q]
        // Unknown field (stale URL): fall back to title sort rather than crashing.
        if (!field)
          return dir === 'desc'
            ? q[FIELDS.title.name].desc
            : q[FIELDS.title.name].asc
        return dir === 'desc' ? field.desc : field.asc
      })
    }
    if (FIELDS.recordCreated) {
      const createdFieldName = FIELDS.recordCreated.name
      list = list.orderBy((q) => q[createdFieldName].desc)
    }
    const { records, total, nextOffset } = await list
    return { records, total, nextOffset }
  })

/**
 * One demande by its id, or null when there is none. Given the list's search params, it is null too when
 * they leave the demande out: a board reads an edited card this way to learn whether it still belongs.
 */
export const loadRecord = createServerFn()
  .validator(ListFilters.extend({ recordId: z.string() }))
  .handler(async (call) => {
    requireDemandeAdmin(call.context)
    const { data } = call
    let list = ds.get(itemsQuery, { id: data.recordId })
    const search = data.q
    if (search !== undefined && search !== '') {
      list = list.where((q) => q[FIELDS.title.name].contains(search))
    }
    if (FIELDS.status) {
      const status = FIELDS.status
      const statusIds = idsOf(data.status)
      if (statusIds.length > 0) {
        list = list.where((q) => q[status.name].isOneOf(statusIds))
      }
      // One board column: only the rows with its status.
      const column = data.column
      if (column !== undefined) {
        list = list.where((q) => q[status.name].is(column))
      }
    }
    const typeIds = idsOf(data.type)
    if (typeIds.length > 0) {
      list = list.where((q) => q['type'].isOneOf(typeIds))
    }
    const serviceIds = idsOf(data.service)
    if (serviceIds.length > 0) {
      list = list.where((q) => q['service'].isOneOf(serviceIds))
    }
    return await list
  })

/** A demande as the datasource answers with it. */
export type Loaded = NonNullable<Awaited<ReturnType<typeof loadRecord>>>

/** A demande as every view holds it: the title as text, the status as its choice id, each field as its control takes it. */
export type Row = {
  id: string
  title: string
  status: string | null
  /** The key the datasource names it by, as BUG-12, when it computes one; '' otherwise. A board's card has none. */
  recordKey?: string
  /** When it was made, with a created-at stamp; null otherwise. A board's card has none. */
  recordCreated?: string | null
  type: { id: string; label: string } | null
  email: string
  entreprise: string
  service: { id: string; label: string } | null
  message: string
  budget: number | null
  delai: string
  dateCreation: string
  dateRelance: string
  dateDevisEnvoi: string | null
  dateRelanceEffective: string | null
  lienPaiementTest: string
  erreurAutomatisation: string
  nombreRelances: number | null
}

/** What a save changed on a row: the shape a drawer's `onSaved` hands the view behind it. */
export type Patch = Partial<Omit<Row, 'id'>>

/** A demande as read, as a row. */
export function toRow(record: Loaded): Row {
  return {
    id: record.id,
    title: fieldText(record.fields[FIELDS.title.name]),
    status: FIELDS.status ? linkId(record.fields[FIELDS.status.name]) : null,
    recordKey: FIELDS.recordKey
      ? fieldText(record.fields[FIELDS.recordKey.name])
      : '',
    recordCreated: FIELDS.recordCreated
      ? dateText(record.fields[FIELDS.recordCreated.name])
      : null,
    type: linksOf(record.fields['type'])[0] ?? null,
    email: fieldText(record.fields['email']),
    entreprise: fieldText(record.fields['entreprise']),
    service: linksOf(record.fields['service'])[0] ?? null,
    message: fieldText(record.fields['message']),
    budget: numberOf(record.fields['budget']),
    delai: fieldText(record.fields['delai']),
    dateCreation: fieldText(record.fields['dateCreation']),
    dateRelance: fieldText(record.fields['dateRelance']),
    dateDevisEnvoi: dateText(record.fields['dateDevisEnvoi']),
    dateRelanceEffective: dateText(record.fields['dateRelanceEffective']),
    lienPaiementTest: fieldText(record.fields['lienPaiementTest']),
    erreurAutomatisation: fieldText(record.fields['erreurAutomatisation']),
    nombreRelances: numberOf(record.fields['nombreRelances']),
  }
}

/** Makes a demande, and answers with it as read. */
export const createItem = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      title: z.string().trim().min(1, 'A name is required'),
      status: z.string().nullable(),
      type: z.string().nullable().optional(),
      email: z
        .string()
        .trim()
        .pipe(z.union([z.literal(''), z.email('Enter a valid email')]))
        .optional(),
      entreprise: z.string().optional(),
      service: z.string().nullable().optional(),
      message: z.string().optional(),
      budget: z.number().nullable().optional(),
      delai: z.string().optional(),
      dateCreation: z.string().optional(),
      dateRelance: z.string().optional(),
      dateDevisEnvoi: z.string().nullable().optional(),
      dateRelanceEffective: z.string().nullable().optional(),
      lienPaiementTest: z
        .string()
        .trim()
        .pipe(
          z.union([
            z.literal(''),
            z
              .string()
              .regex(
                /^(https?:\/\/)?([^\s./?#@:]+\.)+[^\s./?#@:\d]{2,}(:\d{1,5})?([/?#]\S*)?$/,
                'Enter a valid web address',
              ),
          ]),
        )
        .optional(),
      erreurAutomatisation: z.string().optional(),
      nombreRelances: z.number().nullable().optional(),
    }),
  )
  .handler(async (call) => {
    requireDemandeAdmin(call.context)
    const { data } = call
    const status = FIELDS.status
    const created = await ds.create(createMutation, {
      data: {
        [FIELDS.title.name]: data.title,
        ...(status && data.status !== null
          ? {
              [status.name]: choiceIn(
                await ds.choices(createMutation, status.name),
                data.status,
              ),
            }
          : {}),
        ...(data.type === undefined
          ? {}
          : {
              type:
                data.type === null
                  ? null
                  : choiceIn(
                      await ds.choices(createMutation, 'type'),
                      data.type,
                    ),
            }),
        ...(data.email === undefined ? {} : { email: data.email }),
        ...(data.entreprise === undefined
          ? {}
          : { entreprise: data.entreprise }),
        ...(data.service === undefined
          ? {}
          : {
              service:
                data.service === null
                  ? []
                  : multiChoiceIn(
                      await ds.choices(createMutation, 'service'),
                      data.service,
                    ),
            }),
        ...(data.message === undefined ? {} : { message: data.message }),
        ...(data.budget === undefined ? {} : { budget: data.budget }),
        ...(data.delai === undefined ? {} : { delai: data.delai }),
        ...(data.dateCreation === undefined
          ? {}
          : { dateCreation: data.dateCreation }),
        ...(data.dateRelance === undefined
          ? {}
          : { dateRelance: data.dateRelance }),
        ...(data.dateDevisEnvoi === undefined
          ? {}
          : { dateDevisEnvoi: data.dateDevisEnvoi }),
        ...(data.dateRelanceEffective === undefined
          ? {}
          : { dateRelanceEffective: data.dateRelanceEffective }),
        ...(data.lienPaiementTest === undefined
          ? {}
          : { lienPaiementTest: withScheme(data.lienPaiementTest) }),
        ...(data.erreurAutomatisation === undefined
          ? {}
          : { erreurAutomatisation: data.erreurAutomatisation }),
        ...(data.nombreRelances === undefined
          ? {}
          : { nombreRelances: data.nombreRelances }),
      },
    })
    return created
  })

/**
 * Writes the fields given and leaves the rest: one field from a drawer, the whole form from an Edit
 * dialog, the status from a board's move. Each value is checked by its field's own rule.
 */
export const updateItem = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      recordId: z.string(),
      title: z.string().trim().min(1, 'A name is required').optional(),
      status: z.string().nullable().optional(),
      type: z.string().nullable().optional(),
      email: z
        .string()
        .trim()
        .pipe(z.union([z.literal(''), z.email('Enter a valid email')]))
        .optional(),
      entreprise: z.string().optional(),
      service: z.string().nullable().optional(),
      message: z.string().optional(),
      budget: z.number().nullable().optional(),
      delai: z.string().optional(),
      dateCreation: z.string().optional(),
      dateRelance: z.string().optional(),
      dateDevisEnvoi: z.string().nullable().optional(),
      dateRelanceEffective: z.string().nullable().optional(),
      lienPaiementTest: z
        .string()
        .trim()
        .pipe(
          z.union([
            z.literal(''),
            z
              .string()
              .regex(
                /^(https?:\/\/)?([^\s./?#@:]+\.)+[^\s./?#@:\d]{2,}(:\d{1,5})?([/?#]\S*)?$/,
                'Enter a valid web address',
              ),
          ]),
        )
        .optional(),
      erreurAutomatisation: z.string().optional(),
      nombreRelances: z.number().nullable().optional(),
    }),
  )
  .handler(async (call) => {
    requireDemandeAdmin(call.context)
    const { data } = call
    const status = FIELDS.status
    const updated = await ds.update(updateMutation, {
      id: data.recordId,
      data: {
        ...(data.title === undefined
          ? {}
          : { [FIELDS.title.name]: data.title }),
        ...(status && data.status !== undefined
          ? {
              [status.name]:
                data.status === null
                  ? null
                  : choiceIn(
                      await ds.choices(updateMutation, status.name),
                      data.status,
                    ),
            }
          : {}),
        ...(data.type === undefined
          ? {}
          : {
              type:
                data.type === null
                  ? null
                  : choiceIn(
                      await ds.choices(updateMutation, 'type'),
                      data.type,
                    ),
            }),
        ...(data.email === undefined ? {} : { email: data.email }),
        ...(data.entreprise === undefined
          ? {}
          : { entreprise: data.entreprise }),
        ...(data.service === undefined
          ? {}
          : {
              service:
                data.service === null
                  ? []
                  : multiChoiceIn(
                      await ds.choices(updateMutation, 'service'),
                      data.service,
                    ),
            }),
        ...(data.message === undefined ? {} : { message: data.message }),
        ...(data.budget === undefined ? {} : { budget: data.budget }),
        ...(data.delai === undefined ? {} : { delai: data.delai }),
        ...(data.dateCreation === undefined
          ? {}
          : { dateCreation: data.dateCreation }),
        ...(data.dateRelance === undefined
          ? {}
          : { dateRelance: data.dateRelance }),
        ...(data.dateDevisEnvoi === undefined
          ? {}
          : { dateDevisEnvoi: data.dateDevisEnvoi }),
        ...(data.dateRelanceEffective === undefined
          ? {}
          : { dateRelanceEffective: data.dateRelanceEffective }),
        ...(data.lienPaiementTest === undefined
          ? {}
          : { lienPaiementTest: withScheme(data.lienPaiementTest) }),
        ...(data.erreurAutomatisation === undefined
          ? {}
          : { erreurAutomatisation: data.erreurAutomatisation }),
        ...(data.nombreRelances === undefined
          ? {}
          : { nombreRelances: data.nombreRelances }),
      },
    })
    return updated
  })

export const removeItem = createServerFn({ method: 'POST' })
  .validator(z.object({ recordId: z.string() }))
  .handler(async (call) => {
    requireDemandeAdmin(call.context)
    const { data } = call
    await ds.delete(deleteMutation, { id: data.recordId })
  })
