import { createServerFn } from '@tanstack/react-start'
import { defineIntegration } from '@softr/sdk'
import { integration } from '@softr/sdk/server'

const discordWhoAmI = defineIntegration({
  id: 'nocturneDiscordReadiness',
  integrationId: '2fb6935d-9bec-4aa2-ae16-c7b59ed3ccca',
  method: 'GET',
  url: 'https://discord.com/api/users/@me',
  permissions: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
})

export const checkDiscordConnection = createServerFn().handler(
  async ({ context }) => {
    if (
      !context.user ||
      !context.user.userGroupIds.includes(
        '750fdf4c-b361-439a-a9fb-7e7a95d6ebd7',
      )
    ) {
      throw new Error('Accès administrateur requis')
    }
    const api = integration.createFetcher(discordWhoAmI)
    const result = await api()
    return { connected: result.ok, status: result.status }
  },
)
