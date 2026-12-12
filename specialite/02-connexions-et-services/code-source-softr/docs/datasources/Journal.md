# Journal

Datasource ID: 3f618fc9-8f57-4826-8566-5a846bfdf0a9  
Related datasource: [Demandes](./Demandes.md)

> This document is generated automatically when a change is made in the datasource.

## Field reference

N° journal

- ID: cB337
- Type: AUTONUMBER
- Primary field
- Flags: readonly
- Example: `8.5`

Demande liée

- ID: WyK4J
- Type: LINKED_RECORD
- Links to: [Demandes](./Demandes.md) (58877e9e-6197-4940-81cf-d5a46f108921)
- Example: `{ id: '00000000-0000-0000-0000-000000000000', label: 'text' }`

Service

- ID: kjQiX
- Type: SELECT
- Choices:
  - 64fa29b6-76b9-4bfe-8fd8-df9a2da95437 Softr
  - 67db41b2-0cd7-4e1d-9e10-423f56a25f14 Gmail
  - d0c54a8e-c07a-49ae-8191-2f4f90406cc2 Discord
  - e6741257-321a-468f-a145-eb0627a67265 Google Calendar
- Example: `{ id: '64fa29b6-76b9-4bfe-8fd8-df9a2da95437', label: 'Softr' }`

Événement

- ID: 3acdD
- Type: SELECT
- Choices:
  - d3093fae-257f-4410-92a0-73fd37153d9e Création demande
  - 7773b750-23eb-437a-989a-e5708e676554 Confirmation email
  - f254264e-8d11-49a9-a89f-dc54893aed10 Notification Discord
  - 7687b33d-cac1-47b1-8c2d-3b1e0f6233fd Validation / refus
  - 910f4837-75f7-40de-b171-ce0398f11067 Proposition délai
  - 2a3f7252-bf14-45b0-84af-6132fad1b43b Création événement agenda
  - 5c0db098-7af6-4674-9063-4753728b89e8 Alerte d'erreur
  - 27cb8d01-fc25-4899-9cf4-a93c11ec3ede Relance devis
- Example: `{ id: 'd3093fae-257f-4410-92a0-73fd37153d9e', label: 'Création demande' }`

Résultat

- ID: ofxUI
- Type: SELECT
- Choices:
  - c187ccc3-1bf0-4656-ad93-47c69309892c En attente
  - 643390cd-8222-4018-9400-566b4ea931f7 Réussi
  - a434b114-2d5b-4b34-a1c9-536171429f02 Erreur
- Example: `{ id: 'c187ccc3-1bf0-4656-ad93-47c69309892c', label: 'En attente' }`

Horodatage

- ID: QmzPu
- Type: DATETIME
- Precision: DATETIME
- Example: `'2026-03-14T09:30:00.000Z'`

Nombre de tentatives

- ID: oPThk
- Type: NUMBER
- Precision: 0
- Min: 0
- Max: 2147483647
- Example: `1073741824`

Code erreur

- ID: pJu8B
- Type: SINGLE_LINE_TEXT
- Example: `'text'`

Détail technique (sans données client)

- ID: QH6Vr
- Type: LONG_TEXT
- Example: `'text'`

Référence externe

- ID: f1Dut
- Type: SINGLE_LINE_TEXT
- Example: `'text'`

Environnement

- ID: 2rNA1
- Type: SELECT
- Choices:
  - ae78fc5c-d017-47a9-aad9-04481d5261e3 Test
  - 993c8ffb-33ba-491a-897a-cacc64c3c262 Production
- Example: `{ id: 'ae78fc5c-d017-47a9-aad9-04481d5261e3', label: 'Test' }`

Clé d'idempotence

- ID: xOJcj
- Type: SINGLE_LINE_TEXT
- Example: `'text'`

Created

- ID: pQZ8T
- Type: CREATED_AT
- Precision: DATETIME
- Flags: readonly
- Example: `null`

Last Modified

- ID: MGOtQ
- Type: UPDATED_AT
- Precision: DATETIME
- Flags: readonly
- Example: `null`

## Read shape

```ts
import { createServerFn } from '@tanstack/react-start'
import { defineQuery } from '@softr/sdk'
import { ds } from '@softr/sdk/server'

const journal = defineQuery({
  id: 'journal',
  datasourceId: '3f618fc9-8f57-4826-8566-5a846bfdf0a9',
  fields: {
    nJournal: 'cB337', // AUTONUMBER
    demandeLiE: 'WyK4J', // LINKED_RECORD
    service: 'kjQiX', // SELECT
    horodatage: 'QmzPu', // DATETIME
    nombreDeTentatives: 'oPThk', // NUMBER
    codeErreur: 'pJu8B', // SINGLE_LINE_TEXT
    dTailTechniqueSansDonnEsClient: 'QH6Vr', // LONG_TEXT
    created: 'pQZ8T', // CREATED_AT
    lastModified: 'MGOtQ', // UPDATED_AT
  },
  permissions: { userGroupTypes: ['NON_LOGGED_IN_USERS', 'LOGGED_IN_USERS'] },
})

const listJournal = createServerFn().handler(async () => {
  return await ds.list(journal)
})
```

```ts
const fields = {
  nJournal: 8.5,
  demandeLiE: { id: '00000000-0000-0000-0000-000000000000', label: 'text' },
  service: { id: '64fa29b6-76b9-4bfe-8fd8-df9a2da95437', label: 'Softr' },
  horodatage: '2026-03-14T09:30:00.000Z',
  nombreDeTentatives: 1073741824,
  codeErreur: 'text',
  dTailTechniqueSansDonnEsClient: 'text',
  created: null,
  lastModified: null,
}
```

## Write shape

```ts
import { createServerFn } from '@tanstack/react-start'
import { defineMutation } from '@softr/sdk'
import { ds } from '@softr/sdk/server'

const createJournal = defineMutation({
  id: 'createJournal',
  datasourceId: '3f618fc9-8f57-4826-8566-5a846bfdf0a9',
  operation: 'create',
  fields: {
    demandeLiE: 'WyK4J',
    service: 'kjQiX',
    horodatage: 'QmzPu',
    nombreDeTentatives: 'oPThk',
    codeErreur: 'pJu8B',
    dTailTechniqueSansDonnEsClient: 'QH6Vr',
  },
  permissions: { userGroupTypes: ['LOGGED_IN_USERS'] },
})

const addJournal = createServerFn({ method: 'POST' }).handler(async () =>
  ds.create(createJournal, {
    data: {
      demandeLiE: { id: '00000000-0000-0000-0000-000000000000' },
      service: { id: '64fa29b6-76b9-4bfe-8fd8-df9a2da95437' },
      horodatage: '2026-03-14T09:30:00.000Z',
      nombreDeTentatives: 1073741824,
      codeErreur: 'text',
      dTailTechniqueSansDonnEsClient: 'text',
    },
  }),
)
```
