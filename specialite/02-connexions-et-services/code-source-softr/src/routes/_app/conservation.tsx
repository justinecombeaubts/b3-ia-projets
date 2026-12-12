import { createFileRoute, Link } from '@tanstack/react-router'
import { definePage, guardRoute, pageHead } from '@softr/sdk'
import { Archive, ClipboardList, LockKeyhole, ShieldCheck } from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '#/components/ui/card.tsx'

const pageSettings = definePage({
  visibility: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
  title: 'Conservation des données | nocturne.tech_',
})

export const Route = createFileRoute('/_app/conservation')({
  beforeLoad: guardRoute(pageSettings),
  head: pageHead(pageSettings),
  component: Conservation,
})

const policies = [
  {
    label: 'Demandes sans suite',
    duration: '12 mois après le dernier échange utile',
    action:
      'Identifier les dossiers restés sans suite, vérifier leur dernier contact et préparer leur suppression ou anonymisation.',
  },
  {
    label: 'Dossiers clients',
    duration:
      'Relation contractuelle, puis archivage restreint jusqu’à 5 ans si justifié',
    action:
      'Identifier la fin de la relation, séparer les éléments indispensables aux recours et prévoir des droits d’accès réduits.',
  },
  {
    label: 'Journal technique',
    duration: '6 mois glissants en principe',
    action:
      'Repérer les événements anciens et les éventuelles exceptions documentées liées à un incident.',
  },
  {
    label: 'Pièces comptables, si présentes',
    duration: '10 ans pour les documents comptables concernés',
    action:
      'Conserver à part les pièces soumises à une obligation légale, sans les supprimer avec les demandes.',
  },
  {
    label: 'Comptes internes',
    duration:
      'Pendant l’habilitation, puis suppression des données devenues inutiles',
    action:
      'Comparer régulièrement les comptes réellement actifs avec la liste des personnes autorisées.',
  },
] as const

const steps = [
  'Confirmer les durées et les exceptions avec la personne responsable de la conformité.',
  'Exporter ou sauvegarder les éléments nécessaires avant toute opération irréversible.',
  'Calculer la date d’échéance depuis la bonne date : création, dernier échange ou fin du contrat selon la catégorie.',
  'Contrôler les dépendances entre Demandes, Journal et références des services externes.',
  'Faire approuver nominativement la liste des dossiers à archiver ou à effacer.',
  'Exécuter plus tard une procédure dédiée, traçable et réversible lorsque possible, puis contrôler son résultat.',
] as const

function Conservation() {
  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 p-4 py-8 sm:p-8">
      <header className="space-y-3">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          <Archive className="size-4" aria-hidden="true" />
          Administration · Préparation
        </p>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Conservation des données
        </h1>
        <p className="max-w-3xl text-muted-foreground">
          Espace interne de préparation des contrôles de conservation, sans
          automatisation destructive. Les durées restent des propositions à
          valider avec la personne responsable du RGPD.
        </p>
      </header>

      <Card className="border-primary/30 bg-secondary/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <LockKeyhole className="size-4 text-primary" aria-hidden="true" />
            Aucun effacement automatique
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm leading-relaxed text-muted-foreground">
          <p>
            Cette page ne lit, n’archive, ne modifie et ne supprime aucun
            dossier client. Elle n’exécute aucun workflow.
          </p>
          <p>
            La politique définitive, les échéances calculées, les outils de
            purge et la validation avant exécution restent à développer
            séparément.
          </p>
        </CardContent>
      </Card>

      <section className="space-y-4" aria-labelledby="retention-heading">
        <h2
          id="retention-heading"
          className="font-heading text-2xl font-semibold"
        >
          Durées de conservation proposées
        </h2>
        <div className="grid gap-4 lg:grid-cols-2">
          {policies.map((policy) => (
            <Card key={policy.label}>
              <CardHeader className="space-y-2">
                <CardTitle className="text-base">{policy.label}</CardTitle>
                <p className="text-sm font-medium text-primary">
                  {policy.duration}
                </p>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {policy.action}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-4" aria-labelledby="procedure-heading">
        <h2
          id="procedure-heading"
          className="flex items-center gap-2 font-heading text-2xl font-semibold"
        >
          <ClipboardList className="size-5 text-primary" aria-hidden="true" />
          Procédure avant purge
        </h2>
        <ol className="list-decimal space-y-3 rounded-xl border border-border bg-card p-6 pl-10 text-sm leading-relaxed text-muted-foreground">
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <section className="space-y-4" aria-labelledby="review-heading">
        <h2 id="review-heading" className="font-heading text-2xl font-semibold">
          Vérifications avant la mise en service
        </h2>
        <ul className="list-disc space-y-3 rounded-xl border border-border bg-card p-6 pl-10 text-sm leading-relaxed text-muted-foreground">
          <li>
            Confirmer le responsable du traitement et une adresse de contact
            opérationnelle avant de finaliser la notice.
          </li>
          <li>
            Vérifier qu’un visiteur accède au formulaire, qu’un compte sans rôle
            administrateur ne voit ni les demandes ni le Journal, et qu’un
            administrateur accède à ses outils. Refaire ces vérifications après
            un changement de forfait.
          </li>
          <li>
            Ne pas confondre l’export du code avec une sauvegarde des dossiers.
            Prévoir un export de données à accès restreint et vérifier une
            restauration sur un espace isolé, avec des données fictives.
          </li>
          <li>
            Consigner pour chaque test la date, le profil, le résultat attendu,
            le résultat observé et la preuve, sans adresse personnelle ni
            secret.
          </li>
        </ul>
      </section>

      <section className="flex flex-wrap items-start gap-3 border-t border-border pt-6 text-sm">
        <ShieldCheck
          className="mt-0.5 size-4 shrink-0 text-primary"
          aria-hidden="true"
        />
        <p className="max-w-2xl text-muted-foreground">
          Les accès aux{' '}
          <Link
            to="/demandes"
            className="font-medium text-primary underline underline-offset-4"
          >
            demandes
          </Link>{' '}
          et au{' '}
          <Link
            to="/journal"
            className="font-medium text-primary underline underline-offset-4"
          >
            journal
          </Link>{' '}
          restent gérés par leurs permissions actuelles. Aucun changement de
          statut ou de droit n’est réalisé depuis cette page.
        </p>
      </section>
    </main>
  )
}
