import { createServerFn } from '@tanstack/react-start'
import { defineIntegration } from '@softr/sdk'
import { integration } from '@softr/sdk/server'

const calendarReadiness = defineIntegration({
  id: 'nocturneCalendarReadiness',
  integrationId: '8fa25aef-41f7-4156-b624-5dda905d6f83',
  method: 'GET',
  url: 'https://www.googleapis.com/calendar/v3/calendars/primary/events',
  permissions: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
})

export const checkCalendarConnection = createServerFn().handler(
  async ({ context }) => {
    if (
      !context.user ||
      !context.user.userGroupIds.includes(
        '750fdf4c-b361-439a-a9fb-7e7a95d6ebd7',
      )
    ) {
      throw new Error('Accès administrateur requis')
    }
    const fetcher = integration.createFetcher(calendarReadiness)
    const response = await fetcher({ query: { maxResults: '1' } })
    return { connected: response.ok, status: response.status }
  },
)
