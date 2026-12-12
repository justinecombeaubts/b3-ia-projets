import { defineMutation } from '@softr/sdk'
import { ds } from '@softr/sdk/server'

const createLog = defineMutation({
  id: 'createNocturneCalendarJournalEntry',
  datasourceId: '3f618fc9-8f57-4826-8566-5a846bfdf0a9',
  operation: 'create',
  fields: {
    demande: 'WyK4J',
    service: 'kjQiX',
    evenement: '3acdD',
    resultat: 'ofxUI',
    horodatage: 'QmzPu',
    codeErreur: 'pJu8B',
    details: 'QH6Vr',
    reference: 'f1Dut',
    environnement: '2rNA1',
    idempotence: 'xOJcj',
  },
  permissions: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
})

export async function logCalendarAttempt(input: {
  demandeId: string
  result: 'success' | 'error'
  eventId?: string
  code?: string
}): Promise<void> {
  await ds.create(createLog, {
    data: {
      demande: { id: input.demandeId },
      service: { id: 'e6741257-321a-468f-a145-eb0627a67265' },
      evenement: { id: '2a3f7252-bf14-45b0-84af-6132fad1b43b' },
      resultat: {
        id:
          input.result === 'success'
            ? '643390cd-8222-4018-9400-566b4ea931f7'
            : 'a434b114-2d5b-4b34-a1c9-536171429f02',
      },
      horodatage: new Date().toISOString(),
      reference: input.eventId ?? '',
      codeErreur: input.code ?? '',
      details:
        input.result === 'success'
          ? 'Création de calendrier confirmée par Google'
          : 'Création de calendrier non confirmée',
      environnement: { id: 'ae78fc5c-d017-47a9-aad9-04481d5261e3' },
      idempotence: 'calendar:' + input.demandeId,
    },
  })
}
