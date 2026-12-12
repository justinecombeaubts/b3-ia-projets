import { useState } from 'react'
import { createFileRoute, notFound, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import { definePage, guardRoute, pageHead } from '@softr/sdk'
import {
  LinkExpiredCard,
  SecondFactorStep,
  SetPasswordStep,
  checkPasswordLink,
  useGoToReturnPath,
} from '#/components/auth.tsx'
import type { OpensOn } from '#/components/auth.tsx'

const pageSettings = definePage({
  visibility: { userGroupTypes: ['NON_LOGGED_IN_USERS', 'LOGGED_IN_USERS'] },
  title: 'Accept invitation',
})

export const Route = createFileRoute('/_auth/accept-invitation')({
  validateSearch: z.object({ token: z.string().catch('') }),
  beforeLoad: guardRoute(pageSettings),
  loaderDeps: ({ search }) => ({ token: search.token }),
  loader: async ({ parentMatchPromise, deps }) => {
    const { loaderData: options } = await parentMatchPromise
    if (!(options?.password || options?.emailCode || options?.google)) {
      throw notFound()
    }
    const step = await checkPasswordLink({ data: deps })
    if (step.name === 'password' && !options.password) {
      throw redirect({
        to: '/login',
        search: ({ token, ...rest }) => ({
          ...rest,
          prefill_email: step.email,
        }),
      })
    }
    return step
  },
  head: pageHead(pageSettings),
  component: AcceptInvitation,
})

type Step =
  | { name: 'expired' }
  | { name: 'password'; email: string }
  | { name: 'secondFactor'; opensOn: OpensOn }

function AcceptInvitation() {
  const { token } = Route.useSearch()
  const onSignedIn = useGoToReturnPath()
  const [step, setStep] = useState<Step>(Route.useLoaderData())

  switch (step.name) {
    case 'expired':
      return (
        <LinkExpiredCard
          title="Cette invitation a expiré"
          action={{ label: 'Aller à la connexion', to: '/login' }}
        />
      )
    case 'password':
      return (
        <SetPasswordStep
          title="Définir votre mot de passe"
          token={token}
          email={step.email}
          onExpired={() => setStep({ name: 'expired' })}
          onSignedIn={onSignedIn}
          onSecondFactor={(opensOn) =>
            setStep({ name: 'secondFactor', opensOn })
          }
        />
      )
    case 'secondFactor':
      return <SecondFactorStep opensOn={step.opensOn} />
  }
}
