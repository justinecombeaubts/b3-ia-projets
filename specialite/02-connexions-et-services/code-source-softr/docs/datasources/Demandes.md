# Demandes

Datasource ID: 58877e9e-6197-4940-81cf-d5a46f108921  
Related datasource: [Journal](./Journal.md)

> This document is generated automatically when a change is made in the datasource.

## Field reference

id

- ID: uwRT3
- Type: SINGLE_LINE_TEXT
- Primary field
- Example: `'text'`

type

- ID: Tr7Cp
- Type: SELECT
- Choices:
  - 04b2ac27-037e-4686-873b-a07e1cd2e95c Devis
  - b5edd86d-2e46-437b-89ab-065863891596 Info
  - 6c2c0194-a37b-41eb-b748-ddab4482d4fe Commande
- Example: `{ id: '04b2ac27-037e-4686-873b-a07e1cd2e95c', label: 'Devis' }`

nom

- ID: SdlMZ
- Type: SINGLE_LINE_TEXT
- Example: `'text'`

email

- ID: RaCe4
- Type: EMAIL
- Example: `'name@example.com'`

entreprise

- ID: OtmqB
- Type: SINGLE_LINE_TEXT
- Example: `'text'`

service

- ID: U2MoK
- Type: SELECT[]
- Choices:
  - c8432091-9bc8-407c-bdc0-0bf667af94d8 Site vitrine — 900 €
  - c7e75ddb-c362-4747-bb36-8c4e64ec658f Automatisation n8n — 450 €
  - eff19f57-96a1-42f6-9e24-fb3a1a604ce0 Chatbot IA — 650 €
- Example: `[{ id: 'c8432091-9bc8-407c-bdc0-0bf667af94d8', label: 'Site vitrine — 900 €' }]`

message

- ID: 8mh8E
- Type: LONG_TEXT
- Example: `'text'`

budget

- ID: TyFfa
- Type: CURRENCY
- Precision: 2
- Min: -2147483648
- Max: 2147483647
- Example: `-0.5`

délai

- ID: epmkr
- Type: SINGLE_LINE_TEXT
- Example: `'text'`

statut

- ID: UWyjJ
- Type: SELECT
- Choices:
  - 92cec141-881d-4033-bbf3-8e7c1a5071f1 Nouveau
  - d3eef1c3-939a-4a3d-be5e-72bda33252ba Devis envoyé
  - b50de09b-2f01-47dc-891d-2bcd5a4217ed Relancé
  - 7ece57f6-ed13-4e83-baba-584b18f3f70b Accepté
  - 300f2a01-d4cf-4011-b283-786c4c3ae522 Payé
  - 98f645f6-2430-4300-ad8c-976980b48387 Clos
  - ab8924e0-69e0-49fe-8543-6c244dec3f47 Erreur
- Example: `{ id: '92cec141-881d-4033-bbf3-8e7c1a5071f1', label: 'Nouveau' }`

date_creation

- ID: AaIxh
- Type: SINGLE_LINE_TEXT
- Example: `'text'`

date_relance

- ID: iVfAz
- Type: SINGLE_LINE_TEXT
- Example: `'text'`

Created At

- ID: E9oMf
- Type: CREATED_AT
- Precision: DATETIME
- Flags: required, readonly
- Example: `null`

date_devis_envoi

- ID: swYS5
- Type: DATETIME
- Precision: DATETIME
- Example: `'2026-03-14T09:30:00.000Z'`

date_relance_effective

- ID: mikYw
- Type: DATETIME
- Precision: DATETIME
- Example: `'2026-03-14T09:30:00.000Z'`

lien_paiement_test

- ID: G18F9
- Type: URL
- Example: `'https://example.com'`

erreur_automatisation

- ID: 4Jw6S
- Type: LONG_TEXT
- Example: `'text'`

nombre_relances

- ID: qpVQf
- Type: NUMBER
- Precision: 0
- Min: 0
- Max: 2147483647
- Example: `1073741824`

decision

- ID: 6sCtb
- Type: SELECT
- Choices:
  - 0b639c67-c3aa-4e67-a35a-1bac109310e0 À traiter
  - 640a877e-bd09-4b92-8415-5624051837e8 Délai proposé
  - 2d154e92-ecd7-4409-bf99-de8d82cff3ca Validée
  - ec9fe24a-14eb-4719-9f7f-270ff8d8a20e Refusée
- Example: `{ id: '0b639c67-c3aa-4e67-a35a-1bac109310e0', label: 'À traiter' }`

date_validation

- ID: njhJ2
- Type: DATETIME
- Precision: DATETIME
- Example: `'2026-03-14T09:30:00.000Z'`

date_fin_prevue

- ID: BnL3X
- Type: DATETIME
- Precision: DATETIME
- Example: `'2026-03-14T09:30:00.000Z'`

date_proposition_delai

- ID: 7IwSr
- Type: DATETIME
- Precision: DATETIME
- Example: `'2026-03-14T09:30:00.000Z'`

note_decision

- ID: i7Uhm
- Type: LONG_TEXT
- Example: `'text'`

date_accuse_reception

- ID: l1NPK
- Type: DATETIME
- Precision: DATETIME
- Example: `'2026-03-14T09:30:00.000Z'`

evenement_agenda_id

- ID: ctln4
- Type: SINGLE_LINE_TEXT
- Example: `'text'`

notification_discord_id

- ID: x5I1O
- Type: SINGLE_LINE_TEXT
- Example: `'text'`

decision_par

- ID: OIOb4
- Type: EMAIL
- Example: `'name@example.com'`

decision_modifiee_le

- ID: RdQ0d
- Type: DATETIME
- Precision: DATETIME
- Example: `'2026-03-14T09:30:00.000Z'`

notification_alerte_discord_id

- ID: idclf
- Type: SINGLE_LINE_TEXT
- Example: `'text'`

Historique connexions

- ID: UePmz
- Type: LINKED_RECORD[]
- Links to: [Journal](./Journal.md) (3f618fc9-8f57-4826-8566-5a846bfdf0a9)
- Example: `[{ id: '00000000-0000-0000-0000-000000000000', label: 8.5 }]`

## Read shape

```ts
import { createServerFn } from '@tanstack/react-start'
import { defineQuery } from '@softr/sdk'
import { ds } from '@softr/sdk/server'

const demandes = defineQuery({
  id: 'demandes',
  datasourceId: '58877e9e-6197-4940-81cf-d5a46f108921',
  fields: {
    id: 'uwRT3', // SINGLE_LINE_TEXT
    type: 'Tr7Cp', // SELECT
    email: 'RaCe4', // EMAIL
    service: 'U2MoK', // SELECT[]
    message: '8mh8E', // LONG_TEXT
    budget: 'TyFfa', // CURRENCY
    createdAt: 'E9oMf', // CREATED_AT
    dateDevisEnvoi: 'swYS5', // DATETIME
    lienPaiementTest: 'G18F9', // URL
    nombreRelances: 'qpVQf', // NUMBER
    historiqueConnexions: 'UePmz', // LINKED_RECORD[]
  },
  permissions: { userGroupTypes: ['NON_LOGGED_IN_USERS', 'LOGGED_IN_USERS'] },
})

const listDemandes = createServerFn().handler(async () => {
  return await ds.list(demandes)
})
```

```ts
const fields = {
  id: 'text',
  type: { id: '04b2ac27-037e-4686-873b-a07e1cd2e95c', label: 'Devis' },
  email: 'name@example.com',
  service: [{ id: 'c8432091-9bc8-407c-bdc0-0bf667af94d8', label: 'Site vitrine — 900 €' }],
  message: 'text',
  budget: -0.5,
  createdAt: null,
  dateDevisEnvoi: '2026-03-14T09:30:00.000Z',
  lienPaiementTest: 'https://example.com',
  nombreRelances: 1073741824,
  historiqueConnexions: [{ id: '00000000-0000-0000-0000-000000000000', label: 8.5 }],
}
```

## Write shape

```ts
import { createServerFn } from '@tanstack/react-start'
import { defineMutation } from '@softr/sdk'
import { ds } from '@softr/sdk/server'

const createDemandes = defineMutation({
  id: 'createDemandes',
  datasourceId: '58877e9e-6197-4940-81cf-d5a46f108921',
  operation: 'create',
  fields: {
    id: 'uwRT3',
    type: 'Tr7Cp',
    email: 'RaCe4',
    service: 'U2MoK',
    message: '8mh8E',
    budget: 'TyFfa',
    dateDevisEnvoi: 'swYS5',
    lienPaiementTest: 'G18F9',
    nombreRelances: 'qpVQf',
    historiqueConnexions: 'UePmz',
  },
  permissions: { userGroupTypes: ['LOGGED_IN_USERS'] },
})

const addDemandes = createServerFn({ method: 'POST' }).handler(async () =>
  ds.create(createDemandes, {
    data: {
      id: 'text',
      type: { id: '04b2ac27-037e-4686-873b-a07e1cd2e95c' },
      email: 'name@example.com',
      service: [{ id: 'c8432091-9bc8-407c-bdc0-0bf667af94d8' }],
      message: 'text',
      budget: -0.5,
      dateDevisEnvoi: '2026-03-14T09:30:00.000Z',
      lienPaiementTest: 'https://example.com',
      nombreRelances: 1073741824,
      historiqueConnexions: [{ id: '00000000-0000-0000-0000-000000000000' }],
    },
  }),
)
```
