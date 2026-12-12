import { createFileRoute, Link } from '@tanstack/react-router'
import { definePage, guardRoute, pageHead } from '@softr/sdk'
import { ArrowUpRight, ClipboardCheck } from 'lucide-react'

import { listApprovalQueue } from '#/lib/approval-queue.ts'

const pageSettings = definePage({
  title: 'Demandes à valider | nocturne.tech_',
  visibility: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
})

export const Route = createFileRoute('/_app/validation/')({
  beforeLoad: guardRoute(pageSettings, { forbidden: '/acces-refuse' }),
  head: pageHead(pageSettings),
  loader: () => listApprovalQueue(),
  component: ValidationQueue,
})

function ValidationQueue() {
  const demandes = Route.useLoaderData()
  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 md:py-12">
      <header className="space-y-3">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          <ClipboardCheck size={16} /> Gestion commerciale
        </p>
        <h1 className="font-heading text-3xl font-semibold md:text-4xl">
          Validation des demandes
        </h1>
        <p className="text-muted-foreground">
          Ouvrez une fiche pour valider, refuser ou proposer un nouveau délai.
          Accessible uniquement aux administrateurs.
        </p>
      </header>
      <section className="space-y-3">
        {demandes.length === 0 ? (
          <p className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
            Aucune demande à traiter.
          </p>
        ) : (
          demandes.map((demande) => (
            <article
              key={demande.id}
              className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-heading text-xl font-semibold">
                    {demande.nom}
                  </h2>
                  <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium">
                    {demande.decision}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {demande.type} · {demande.service || 'Service non précisé'} ·{' '}
                  {demande.entreprise || 'Entreprise non renseignée'}
                </p>
                <p className="text-xs text-muted-foreground">
                  Référence {demande.id} · Statut {demande.statut}
                </p>
              </div>
              <Link
                to="/validation/$recordId"
                params={{ recordId: demande.id }}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90"
              >
                Ouvrir la fiche <ArrowUpRight size={17} />
              </Link>
            </article>
          ))
        )}
      </section>
    </main>
  )
}
