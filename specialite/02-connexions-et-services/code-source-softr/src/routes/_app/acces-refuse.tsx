import { Link, createFileRoute } from '@tanstack/react-router'
import { definePage, guardRoute, pageHead } from '@softr/sdk'
import { ShieldAlert, ArrowLeft, UserRoundCheck } from 'lucide-react'

const pageSettings = definePage({
  title: 'Accès administrateur | nocturne.tech_',
  visibility: { userGroupTypes: ['LOGGED_IN_USERS'] },
})

export const Route = createFileRoute('/_app/acces-refuse')({
  beforeLoad: guardRoute(pageSettings),
  head: pageHead(pageSettings),
  component: AccessDenied,
})

function AccessDenied() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-12">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
        <ShieldAlert size={25} aria-hidden="true" />
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">
          Accès protégé
        </p>
        <h1 className="mt-3 font-heading text-3xl font-semibold text-foreground md:text-4xl">
          Votre accès administrateur n'est pas encore disponible
        </h1>
        <p className="mt-4 text-muted-foreground">
          Votre session est reconnue, mais elle ne dispose pas des autorisations
          nécessaires pour afficher cette page. Aucune donnée client n'a été
          exposée.
        </p>
      </div>
      <section className="space-y-4 rounded-2xl border border-border bg-card p-6">
        <h2 className="flex items-center gap-2 font-heading text-xl font-semibold">
          <UserRoundCheck size={19} className="text-primary" />
          Vérifier votre compte
        </h2>
        <ol className="list-decimal space-y-3 pl-5 text-sm leading-6 text-foreground">
          <li>
            Dans Softr Studio, ouvrez <strong>Users</strong> et vérifiez que
            votre adresse est invitée et activée.
          </li>
          <li>
            Vérifiez son appartenance au groupe <strong>Administrateur</strong>.
          </li>
          <li>
            Déconnectez-vous depuis le menu de compte, puis reconnectez-vous
            avec le code envoyé par email ou votre mot de passe.
          </li>
        </ol>
        <p className="text-xs leading-5 text-muted-foreground">
          La connexion accepte un code temporaire par email ou un mot de passe.
          Si le problème persiste après activation et reconnexion, demandez au
          responsable Softr de vérifier la session.
        </p>
      </section>
      <Link
        to="/"
        className="inline-flex w-fit items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90"
      >
        <ArrowLeft size={16} aria-hidden="true" /> Retour au site
      </Link>
    </main>
  )
}
