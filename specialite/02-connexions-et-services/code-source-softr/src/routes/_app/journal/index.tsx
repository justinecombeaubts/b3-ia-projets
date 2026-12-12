import { createFileRoute, Link } from '@tanstack/react-router'
import { definePage, guardRoute, pageHead } from '@softr/sdk'
import { ScrollText, ExternalLink } from 'lucide-react'

import { listJournalEntries } from '#/lib/journal.ts'

const pageSettings = definePage({
  title: 'Journal des connexions | nocturne.tech_',
  visibility: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
})

export const Route = createFileRoute('/_app/journal/')({
  beforeLoad: guardRoute(pageSettings, { forbidden: '/acces-refuse' }),
  head: pageHead(pageSettings),
  loader: () => listJournalEntries(),
  component: JournalPage,
})

function JournalPage() {
  const entries = Route.useLoaderData()
  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 md:py-12">
      <header className="space-y-3">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          <ScrollText size={16} /> Suivi technique privé
        </p>
        <h1 className="font-heading text-3xl font-semibold md:text-4xl">
          Journal des connexions
        </h1>
        <p className="max-w-3xl text-muted-foreground">
          Historique des échanges Softr, Gmail, Discord et Google Calendar. Les
          workflows devront écrire une entrée par tentative pour prouver les
          réussites et identifier les pannes.
        </p>
      </header>
      {entries.length === 0 ? (
        <section className="rounded-2xl border border-border bg-card px-6 py-14 text-center">
          <h2 className="font-heading text-xl font-semibold">
            Aucune exécution enregistrée
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm text-muted-foreground">
            La table Journal est prête. Elle restera vide tant qu'un workflow
            n'aura pas réellement enregistré un appel ou un résultat. Aucune
            réussite n'est simulée.
          </p>
        </section>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <article
              key={entry.id}
              className="rounded-2xl border border-border bg-card p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="font-semibold text-foreground">
                    {entry.evenement} · {entry.service}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {entry.horodatage
                      ? new Intl.DateTimeFormat('fr-FR', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                          timeZone: 'Europe/Paris',
                        }).format(new Date(entry.horodatage))
                      : 'Horodatage absent'}{' '}
                    {entry.environnement ? ' · ' + entry.environnement : ''}
                  </p>
                </div>
                <span className="rounded-full border border-border bg-secondary px-3 py-1 text-xs font-semibold">
                  {entry.resultat}
                </span>
              </div>
              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                {entry.demandeId ? (
                  <p>
                    Demande :{' '}
                    <Link
                      to="/validation/$recordId"
                      params={{ recordId: entry.demandeId }}
                      className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                    >
                      Ouvrir la fiche <ExternalLink size={13} />
                    </Link>
                  </p>
                ) : null}
                {entry.reference ? (
                  <p className="break-all">
                    Référence externe : {entry.reference}
                  </p>
                ) : null}
                {entry.tentatives !== null ? (
                  <p>Tentatives : {entry.tentatives}</p>
                ) : null}
                {entry.codeErreur ? (
                  <p
                    className={`break-all ${Number(entry.codeErreur) >= 400 ? 'text-destructive' : 'text-muted-foreground'}`}
                  >
                    {Number(entry.codeErreur) >= 400
                      ? 'Erreur HTTP'
                      : 'Code HTTP'}{' '}
                    : {entry.codeErreur}
                  </p>
                ) : null}
                {entry.details ? (
                  <p className="whitespace-pre-wrap break-words sm:col-span-2">
                    {entry.details}
                  </p>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}
