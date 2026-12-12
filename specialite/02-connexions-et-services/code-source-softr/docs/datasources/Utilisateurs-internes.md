# Utilisateurs internes

Datasource ID: 9d6a39f8-2ee7-4acc-8a5b-d260d316af64

> This document is generated automatically when a change is made in the datasource.

## Field reference

Nom

- ID: y2frw
- Type: SINGLE_LINE_TEXT
- Primary field
- Example: `'text'`

Email

- ID: Bex5J
- Type: EMAIL
- Example: `'name@example.com'`

Role

- ID: sIasJ
- Type: SELECT
- Choices:
  - 568d6052-3e00-4281-95a4-0ba2b7c98227 Administrateur
- Example: `{ id: '568d6052-3e00-4281-95a4-0ba2b7c98227', label: 'Administrateur' }`

Record ID

- ID: D58CH
- Type: RECORD_ID
- Flags: readonly
- Example: `'text'`

Created

- ID: 6qtNI
- Type: CREATED_AT
- Precision: DATETIME
- Flags: readonly
- Example: `null`

Last Modified

- ID: yo2x6
- Type: UPDATED_AT
- Precision: DATETIME
- Flags: readonly
- Example: `null`

## Read shape

```ts
import { createServerFn } from '@tanstack/react-start'
import { defineQuery } from '@softr/sdk'
import { ds } from '@softr/sdk/server'

const utilisateursInternes = defineQuery({
  id: 'utilisateursInternes',
  datasourceId: '9d6a39f8-2ee7-4acc-8a5b-d260d316af64',
  fields: {
    nom: 'y2frw', // SINGLE_LINE_TEXT
    email: 'Bex5J', // EMAIL
    role: 'sIasJ', // SELECT
    recordID: 'D58CH', // RECORD_ID
    created: '6qtNI', // CREATED_AT
    lastModified: 'yo2x6', // UPDATED_AT
  },
  permissions: { userGroupTypes: ['NON_LOGGED_IN_USERS', 'LOGGED_IN_USERS'] },
})

const listUtilisateursInternes = createServerFn().handler(async () => {
  return await ds.list(utilisateursInternes)
})
```

```ts
const fields = {
  nom: 'text',
  email: 'name@example.com',
  role: { id: '568d6052-3e00-4281-95a4-0ba2b7c98227', label: 'Administrateur' },
  recordID: 'text',
  created: null,
  lastModified: null,
}
```

## Write shape

```ts
import { createServerFn } from '@tanstack/react-start'
import { defineMutation } from '@softr/sdk'
import { ds } from '@softr/sdk/server'

const createUtilisateursInternes = defineMutation({
  id: 'createUtilisateursInternes',
  datasourceId: '9d6a39f8-2ee7-4acc-8a5b-d260d316af64',
  operation: 'create',
  fields: {
    nom: 'y2frw',
    email: 'Bex5J',
    role: 'sIasJ',
  },
  permissions: { userGroupTypes: ['LOGGED_IN_USERS'] },
})

const addUtilisateursInternes = createServerFn({ method: 'POST' }).handler(async () =>
  ds.create(createUtilisateursInternes, {
    data: {
      nom: 'text',
      email: 'name@example.com',
      role: { id: '568d6052-3e00-4281-95a4-0ba2b7c98227' },
    },
  }),
)
```
