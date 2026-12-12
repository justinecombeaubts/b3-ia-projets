import { Link, createFileRoute } from '@tanstack/react-router'
import { definePage, guardRoute, pageHead } from '@softr/sdk'
import { PageHeader } from '#/components/kit/page-header.tsx'
import { DemandeClientForm } from '#/components/DemandeClientForm.tsx'

const pageSettings = definePage({
  visibility: { userGroupTypes: ['NON_LOGGED_IN_USERS', 'LOGGED_IN_USERS'] },
  title: 'Parlons de votre projet',
})

export const Route = createFileRoute('/_public/demande')({
  beforeLoad: guardRoute(pageSettings),
  head: pageHead(pageSettings),
  component: StepFormPage,
})

function StepFormPage() {
  // No space below: the form ends the page, so its bar stays pinned to the bottom.
  return (
    <div className="mx-auto w-full max-w-xl space-y-6 px-4 pt-10">
      <PageHeader title={'Parlons de votre projet'} />
      <DemandeClientForm />
      <p className="mx-auto mt-6 max-w-3xl px-4 text-center text-xs leading-relaxed text-muted-foreground">
        Vos informations servent au traitement de votre demande. La notice RGPD
        est en cours de finalisation :{' '}
        <Link
          to="/confidentialite"
          className="font-medium text-primary underline underline-offset-4 hover:text-primary/80"
        >
          consulter les informations de confidentialité
        </Link>
        .
      </p>
    </div>
  )
}
