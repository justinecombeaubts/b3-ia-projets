import { createServerFn } from '@tanstack/react-start'
import { defineQuery } from '@softr/sdk'
import { ds } from '@softr/sdk/server'

const journalQuery = defineQuery({
  id: 'nocturneJournalRecords',
  datasourceId: '3f618fc9-8f57-4826-8566-5a846bfdf0a9',
  fields: {
    demande: 'WyK4J',
    service: 'kjQiX',
    evenement: '3acdD',
    resultat: 'ofxUI',
    horodatage: 'QmzPu',
    tentatives: 'oPThk',
    codeErreur: 'pJu8B',
    details: 'QH6Vr',
    reference: 'f1Dut',
    environnement: '2rNA1',
  },
  permissions: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
})

export const listJournalEntries = createServerFn().handler(
  async ({ context }) => {
    if (
      !context.user ||
      !context.user.userGroupIds.includes(
        '750fdf4c-b361-439a-a9fb-7e7a95d6ebd7',
      )
    ) {
      throw new Error('Accès réservé aux administrateurs')
    }
    const result = await ds
      .list(journalQuery)
      .orderBy((q) => q.horodatage.desc)
      .limit(100)
    return result.records.map((record) => ({
      id: record.id,
      demandeId: record.fields.demande?.id ?? '',
      service: record.fields.service?.label ?? 'Service non précisé',
      evenement: record.fields.evenement?.label ?? 'Événement',
      resultat: record.fields.resultat?.label ?? 'En attente',
      horodatage: record.fields.horodatage ?? null,
      tentatives: record.fields.tentatives ?? null,
      codeErreur: record.fields.codeErreur ?? '',
      details: record.fields.details ?? '',
      reference: record.fields.reference ?? '',
      environnement: record.fields.environnement?.label ?? '',
    }))
  },
)
