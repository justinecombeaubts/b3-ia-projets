import { useState } from 'react'
import { createFileRoute, notFound } from '@tanstack/react-router'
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
  title: 'Réinitialiser le mot de passe',
})

export const Route = createFileRoute('/_auth/reset-password')({
  validateSearch: z.object({ token: z.string().catch('') }),
  beforeLoad: guardRoute(pageSettings),
  loaderDeps: ({ search }) => ({ token: search.token }),
  loader: async ({ parentMatchPromise, deps }) => {
    const { loaderData: options } = await parentMatchPromise
    if (!options?.password) throw notFound()
    return checkPasswordLink({ data: deps })
  },
  head: pageHead(pageSettings),
  component: ResetPassword,
})

type Step =
  | { name: 'expired' }
  | { name: 'password'; email: string }
  | { name: 'secondFactor'; opensOn: OpensOn }

function ResetPassword() {
  const { token } = Route.useSearch()
  const onSignedIn = useGoToReturnPath()
  const [step, setStep] = useState<Step>(Route.useLoaderData())

  switch (step.name) {
    case 'expired':
      return (
        <LinkExpiredCard
          title="Ce lien de réinitialisation a expiré"
          action={{ label: 'Recevoir un nouveau lien', to: '/forgot-password' }}
        />
      )
    case 'password':
      return (
        <SetPasswordStep
          title="Définir un nouveau mot de passe"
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
