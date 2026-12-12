import { createServerFn } from '@tanstack/react-start'
import { defineQuery } from '@softr/sdk'
import { ds } from '@softr/sdk/server'
import { withoutServicePrices } from '#/lib/service-display.ts'

const validationQueue = defineQuery({
  id: 'demandesValidationQueue',
  datasourceId: '58877e9e-6197-4940-81cf-d5a46f108921',
  fields: {
    nom: 'SdlMZ',
    type: 'Tr7Cp',
    entreprise: 'OtmqB',
    service: 'U2MoK',
    statut: 'UWyjJ',
    decision: '6sCtb',
    dateFinPrevue: 'BnL3X',
    dateProposition: '7IwSr',
    createdAt: 'E9oMf',
  },
  permissions: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
})

export const listApprovalQueue = createServerFn().handler(
  async ({ context }) => {
    if (
      !context.user ||
      !context.user.userGroupIds.includes(
        '750fdf4c-b361-439a-a9fb-7e7a95d6ebd7',
      )
    ) {
      throw new Error('Accès réservé aux administrateurs')
    }
    const data = await ds
      .list(validationQueue)
      .orderBy((q) => q.createdAt.desc)
      .limit(100)
    return data.records.map((row) => ({
      id: row.id,
      nom: row.fields.nom ?? 'Sans nom',
      type: row.fields.type?.label ?? 'Sans type',
      entreprise: row.fields.entreprise ?? '',
      service: row.fields.service
        .map((choice) => withoutServicePrices(choice.label))
        .join(', '),
      statut: row.fields.statut?.label ?? 'Nouveau',
      decision: row.fields.decision?.label ?? 'À traiter',
    }))
  },
)
