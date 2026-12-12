import { defineIntegration } from '@softr/sdk'
import { integration } from '@softr/sdk/server'

const createCalendar = defineIntegration({
  id: 'nocturneCreateValidatedCalendarEvent',
  integrationId: '8fa25aef-41f7-4156-b624-5dda905d6f83',
  method: 'POST',
  url: 'https://www.googleapis.com/calendar/v3/calendars/primary/events?sendUpdates=none',
  permissions: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
})

function fixedEventId(recordId: string): string {
  return (
    'nt' +
    Array.from(recordId)
      .map((character) => character.charCodeAt(0).toString(16).padStart(2, '0'))
      .join('')
  )
}

export async function createValidatedCalendarEvent(input: {
  recordId: string
  service: string
  startAt: string
  endAt: string
}): Promise<{ id: string; alreadyExisted: boolean }> {
  const id = fixedEventId(input.recordId)
  const api = integration.createFetcher(createCalendar)
  const response = await api({
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id,
      summary: 'nocturne.tech_ — ' + (input.service || 'Projet client'),
      description: 'Suivi interne de la demande Softr ' + input.recordId,
      start: { dateTime: input.startAt },
      end: { dateTime: input.endAt },
      attendees: [{ email: 'equipe@nocturne-tech.example' }],
    }),
  })
  if (response.status === 409) return { id, alreadyExisted: true }
  if (!response.ok)
    throw new Error('Google Calendar : erreur HTTP ' + response.status)
  const body = (await response.json()) as { id?: string }
  if (!body.id)
    throw new Error(
      'Google Calendar : aucun identifiant d’événement dans la réponse',
    )
  return { id: body.id, alreadyExisted: false }
}
