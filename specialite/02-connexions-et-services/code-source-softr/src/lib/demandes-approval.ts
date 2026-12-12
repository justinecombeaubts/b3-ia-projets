import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { defineMutation, defineQuery } from '@softr/sdk'
import { ds } from '@softr/sdk/server'
import { withoutServicePrices } from '#/lib/service-display.ts'
import { createValidatedCalendarEvent } from '#/lib/calendar-sync.ts'
import { logCalendarAttempt } from '#/lib/journal-calendar.ts'

const demandesApproval = defineQuery({
  id: 'demandesApprovalDetail',
  datasourceId: '58877e9e-6197-4940-81cf-d5a46f108921',
  fields: {
    nom: 'SdlMZ',
    email: 'RaCe4',
    entreprise: 'OtmqB',
    type: 'Tr7Cp',
    service: 'U2MoK',
    message: '8mh8E',
    budget: 'TyFfa',
    delai: 'epmkr',
    statut: 'UWyjJ',
    decision: '6sCtb',
    dateValidation: 'njhJ2',
    dateFinPrevue: 'BnL3X',
    dateProposition: '7IwSr',
    noteDecision: 'i7Uhm',
    evenementAgendaId: 'ctln4',
    dateAccuseReception: 'l1NPK',
  },
  permissions: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
})

const updateApproval = defineMutation({
  id: 'updateDemandeApproval',
  datasourceId: '58877e9e-6197-4940-81cf-d5a46f108921',
  operation: 'update',
  fields: {
    statut: 'UWyjJ',
    decision: '6sCtb',
    dateValidation: 'njhJ2',
    dateFinPrevue: 'BnL3X',
    dateProposition: '7IwSr',
    noteDecision: 'i7Uhm',
    decisionPar: 'OIOb4',
    decisionModifieeLe: 'RdQ0d',
    evenementAgendaId: 'ctln4',
    erreurAutomatisation: '4Jw6S',
  },
  permissions: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
})

const readSchema = z.object({ recordId: z.string().min(1).max(200) })
const saveSchema = z.object({
  recordId: z.string().min(1).max(200),
  action: z.enum(['validate', 'refuse', 'propose', 'retry_calendar']),
  endAt: z.string().optional(),
  note: z.string().max(2000).default(''),
})

function authorize(context: {
  user: { userGroupIds: readonly string[] } | null
}) {
  if (
    !context.user ||
    !context.user.userGroupIds.includes('750fdf4c-b361-439a-a9fb-7e7a95d6ebd7')
  ) {
    throw new Error('Accès réservé aux administrateurs')
  }
}

export const getDemandeApproval = createServerFn()
  .validator(readSchema)
  .handler(async ({ data, context }) => {
    authorize(context)
    const record = await ds.get(demandesApproval, { id: data.recordId })
    if (!record) throw new Error('Demande introuvable')
    return {
      id: record.id,
      nom: record.fields.nom ?? '',
      email: record.fields.email ?? '',
      entreprise: record.fields.entreprise ?? '',
      type: record.fields.type?.label ?? '',
      service: record.fields.service
        .map((choice) => withoutServicePrices(choice.label))
        .join(', '),
      message: record.fields.message ?? '',
      budget: record.fields.budget ?? null,
      delai: record.fields.delai ?? '',
      statut: record.fields.statut?.label ?? 'Nouveau',
      decision: record.fields.decision?.label ?? 'À traiter',
      dateValidation: record.fields.dateValidation ?? null,
      dateFinPrevue: record.fields.dateFinPrevue ?? null,
      dateProposition: record.fields.dateProposition ?? null,
      noteDecision: record.fields.noteDecision ?? '',
      evenementAgendaId: record.fields.evenementAgendaId ?? '',
      dateAccuseReception: record.fields.dateAccuseReception ?? null,
    }
  })

async function syncCalendarAfterApproval(input: {
  recordId: string
  service: string
  startAt: string
  endAt: string
}) {
  let event: Awaited<ReturnType<typeof createValidatedCalendarEvent>>
  try {
    event = await createValidatedCalendarEvent(input)
  } catch {
    const reason = 'CALENDAR_SYNC_FAILED'
    let statusRecorded = false
    try {
      await ds.update(updateApproval, {
        id: input.recordId,
        data: {
          statut: { id: 'ab8924e0-69e0-49fe-8543-6c244dec3f47' },
          erreurAutomatisation: reason,
        },
      })
      statusRecorded = true
    } catch {
      // Leave the validation intact; the journal can still be attempted.
    }
    let journalRecorded = false
    try {
      await logCalendarAttempt({
        demandeId: input.recordId,
        result: 'error',
        code: reason,
      })
      journalRecorded = true
    } catch {
      // A journal outage must not undo the recorded decision.
    }
    return {
      result: 'calendar_error' as const,
      reason,
      journalRecorded,
      statusRecorded,
    }
  }

  try {
    await ds.update(updateApproval, {
      id: input.recordId,
      data: {
        evenementAgendaId: event.id,
        statut: { id: '7ece57f6-ed13-4e83-baba-584b18f3f70b' },
        erreurAutomatisation: null,
      },
    })
  } catch {
    let journalRecorded = false
    try {
      await logCalendarAttempt({
        demandeId: input.recordId,
        result: 'error',
        code: 'CALENDAR_LINK_NOT_SAVED',
      })
      journalRecorded = true
    } catch {
      // The UI still signals that the event reference needs reconciliation.
    }
    return { result: 'calendar_link_error' as const, journalRecorded }
  }

  let journalRecorded = false
  try {
    await logCalendarAttempt({
      demandeId: input.recordId,
      result: 'success',
      eventId: event.id,
    })
    journalRecorded = true
  } catch {
    // The saved event and validation are still valid.
  }
  return {
    result: 'calendar_created' as const,
    eventId: event.id,
    journalRecorded,
  }
}

export const decideDemande = createServerFn({ method: 'POST' })
  .validator(saveSchema)
  .handler(async ({ data, context }) => {
    authorize(context)
    const current = await ds.get(demandesApproval, { id: data.recordId })
    if (!current) throw new Error('Demande introuvable')

    const decision = current.fields.decision?.id
    const validated = '2d154e92-ecd7-4409-bf99-de8d82cff3ca'
    const refused = 'ec9fe24a-14eb-4719-9f7f-270ff8d8a20e'
    if (data.action === 'retry_calendar') {
      if (decision !== validated)
        throw new Error('La demande doit être validée avant synchronisation')
      if (current.fields.evenementAgendaId)
        throw new Error('Un événement existe déjà pour cette demande')
      const startAt = current.fields.dateValidation
      const endAt = current.fields.dateFinPrevue
      if (!startAt || !endAt)
        throw new Error('La période validée est incomplète')
      return syncCalendarAfterApproval({
        recordId: data.recordId,
        service: current.fields.service
          .map((choice) => choice.label)
          .join(', '),
        startAt,
        endAt,
      })
    }
    if (decision === validated || decision === refused) {
      throw new Error(
        'Cette demande a déjà reçu une décision définitive. Aucun doublon créé.',
      )
    }

    const now = new Date().toISOString()
    const actor = context.user?.email
    if (!actor) throw new Error('Administrateur non identifié')
    const note = data.note.trim()

    if (data.action === 'refuse') {
      await ds.update(updateApproval, {
        id: data.recordId,
        data: {
          decision: { id: refused },
          statut: { id: '98f645f6-2430-4300-ad8c-976980b48387' },
          noteDecision: note,
          decisionPar: actor,
          decisionModifieeLe: now,
        },
      })
      return { result: 'refuse', changedAt: now }
    }

    if (!data.endAt) throw new Error('Une date de fin est obligatoire')
    const end = new Date(data.endAt)
    if (Number.isNaN(end.getTime()) || end.getTime() <= Date.now()) {
      throw new Error('La date de fin doit être future')
    }
    const endIso = end.toISOString()

    if (data.action === 'propose') {
      await ds.update(updateApproval, {
        id: data.recordId,
        data: {
          decision: { id: '640a877e-bd09-4b92-8415-5624051837e8' },
          dateProposition: endIso,
          noteDecision: note,
          decisionPar: actor,
          decisionModifieeLe: now,
        },
      })
      return { result: 'propose', changedAt: now, endAt: endIso }
    }

    await ds.update(updateApproval, {
      id: data.recordId,
      data: {
        decision: { id: validated },
        statut: { id: '7ece57f6-ed13-4e83-baba-584b18f3f70b' },
        dateValidation: now,
        dateFinPrevue: endIso,
        noteDecision: note,
        decisionPar: actor,
        decisionModifieeLe: now,
      },
    })
    return syncCalendarAfterApproval({
      recordId: data.recordId,
      service: current.fields.service
        .map((choice) => withoutServicePrices(choice.label))
        .join(', '),
      startAt: now,
      endAt: endIso,
    })
  })
