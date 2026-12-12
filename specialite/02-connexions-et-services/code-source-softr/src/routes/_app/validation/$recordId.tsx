import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { FormattedDate, definePage, guardRoute, pageHead } from '@softr/sdk'
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '#/components/ui/button.tsx'
import { ConfirmDialog } from '#/components/kit/confirm-dialog.tsx'
import { Input } from '#/components/ui/input.tsx'
import { Textarea } from '#/components/ui/textarea.tsx'
import { decideDemande, getDemandeApproval } from '#/lib/demandes-approval.ts'

const pageSettings = definePage({
  title: 'Validation de demande | nocturne.tech_',
  visibility: {
    userGroupTypes: ['LOGGED_IN_USERS'],
    customGroups: ['750fdf4c-b361-439a-a9fb-7e7a95d6ebd7'],
  },
})

export const Route = createFileRoute('/_app/validation/$recordId')({
  beforeLoad: guardRoute(pageSettings, { forbidden: '/acces-refuse' }),
  head: pageHead(pageSettings),
  loader: ({ params }) =>
    getDemandeApproval({ data: { recordId: params.recordId } }),
  component: ApprovalPage,
})

function ApprovalPage() {
  const demande = Route.useLoaderData()
  const router = useRouter()
  const [endAt, setEndAt] = useState('')
  const [note, setNote] = useState('')
  const [pending, setPending] = useState<
    'validate' | 'propose' | 'refuse' | 'retry_calendar' | null
  >(null)
  const [error, setError] = useState('')
  const [refuseConfirmationOpen, setRefuseConfirmationOpen] = useState(false)
  const finished =
    demande.decision === 'Validée' || demande.decision === 'Refusée'

  async function submit(
    action: 'validate' | 'propose' | 'refuse' | 'retry_calendar',
  ) {
    if (pending) return
    setError('')
    setPending(action)
    try {
      const result = await decideDemande({
        data: {
          recordId: demande.id,
          action,
          endAt:
            action === 'refuse'
              ? undefined
              : endAt
                ? new Date(endAt).toISOString()
                : undefined,
          note,
        },
      })
      if (result.result === 'calendar_created')
        toast.success('Demande validée et synchronisée dans Google Calendar.')
      if (result.result === 'propose')
        toast.success('Proposition de délai enregistrée.')
      if (result.result === 'refuse') toast.success('Demande refusée.')
      if (result.result === 'calendar_error')
        toast.error(
          'Décision enregistrée, mais Google Calendar a échoué. Utilisez Réessayer.',
        )
      if (result.result === 'calendar_link_error')
        toast.error(
          'L’événement existe dans Google Calendar, mais sa référence n’a pas été confirmée dans Softr. Utilisez Réessayer pour la récupérer.',
        )
      if ('journalRecorded' in result && !result.journalRecorded)
        toast.warning(
          'Cette opération n’a pas pu être inscrite dans le journal.',
        )
      await router.invalidate().catch(() => {
        toast.warning(
          'Impossible d’actualiser la fiche. Rechargez-la avant une nouvelle action.',
        )
      })
    } catch {
      setError(
        'Impossible de confirmer cette décision. Rechargez la fiche avant de réessayer.',
      )
    } finally {
      setPending(null)
    }
  }

  return (
    <main className="mx-auto w-full max-w-4xl space-y-7 px-4 py-8 md:py-12">
      <Link
        to="/demandes"
        className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft size={16} /> Retour aux demandes
      </Link>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-primary">
            Traitement interne · nocturne.tech_
          </p>
          <span className="rounded-full border border-border bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
            {demande.decision}
          </span>
        </div>
        <h1 className="font-heading text-3xl font-semibold tracking-tight md:text-4xl">
          Décider du traitement de la demande
        </h1>
        <p className="text-muted-foreground">
          Dossier {demande.id} · {demande.type || 'Type non renseigné'} ·{' '}
          {demande.statut}
        </p>
      </header>

      <section className="grid gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm md:grid-cols-2">
        <div>
          <p className="text-xs text-muted-foreground">Client</p>
          <p className="mt-1 font-medium">{demande.nom || 'Non renseigné'}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Entreprise</p>
          <p className="mt-1 font-medium">
            {demande.entreprise || 'Non renseignée'}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Contact</p>
          <p className="mt-1 break-all font-medium">
            {demande.email || 'Non renseigné'}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Service</p>
          <p className="mt-1 font-medium">{demande.service || 'À préciser'}</p>
        </div>
        {demande.delai ? (
          <div>
            <p className="text-xs text-muted-foreground">Délai demandé</p>
            <p className="mt-1">{demande.delai}</p>
          </div>
        ) : null}
        {demande.budget !== null ? (
          <div>
            <p className="text-xs text-muted-foreground">Budget annoncé</p>
            <p className="mt-1">{demande.budget} €</p>
          </div>
        ) : null}
        <div className="md:col-span-2">
          <p className="text-xs text-muted-foreground">Description</p>
          <p className="mt-1 whitespace-pre-wrap break-words">
            {demande.message || 'Aucun message'}
          </p>
        </div>
      </section>

      {demande.dateValidation ? (
        <section className="rounded-2xl border border-border bg-secondary p-6">
          <h2 className="font-heading text-xl font-semibold">
            Période validée
          </h2>
          <p className="mt-3">
            Validation : <FormattedDate value={demande.dateValidation} time />
          </p>
          {demande.dateFinPrevue ? (
            <p className="mt-1">
              Fin prévue : <FormattedDate value={demande.dateFinPrevue} time />
            </p>
          ) : null}
          {demande.evenementAgendaId ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Événement d’agenda enregistré
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              Événement d’agenda non encore confirmé
            </p>
          )}
        </section>
      ) : null}

      {!finished ? (
        <section className="space-y-5 rounded-2xl border border-border bg-secondary p-6 shadow-sm md:p-8">
          <div>
            <h2 className="font-heading text-2xl font-semibold text-foreground">
              Valider, proposer ou refuser
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Une échéance validée servira de date de fin dans Google Calendar,
              après la validation. Une proposition reste en attente d’accord.
            </p>
          </div>
          {demande.dateProposition ? (
            <p className="rounded-lg bg-background px-4 py-3 text-sm">
              Dernier délai proposé :{' '}
              <FormattedDate value={demande.dateProposition} time />
            </p>
          ) : null}
          <label className="block space-y-2 text-sm font-semibold text-foreground">
            <span>
              Date et heure de fin prévue (obligatoire pour valider ou proposer)
            </span>
            <Input
              type="datetime-local"
              value={endAt}
              onChange={(e) => setEndAt(e.target.value)}
              className="bg-background"
            />
          </label>
          <label className="block space-y-2 text-sm font-semibold text-foreground">
            <span>Commentaire interne ou motif de refus</span>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
              placeholder="Précisions concernant la décision ou la nouvelle échéance"
              className="bg-background"
            />
          </label>
          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-destructive bg-background p-3 text-sm text-destructive"
            >
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-3">
            <Button
              disabled={pending !== null || !endAt}
              onClick={() => void submit('validate')}
            >
              <CheckCircle2 size={17} />{' '}
              {pending === 'validate' ? 'Validation…' : 'Valider le délai'}
            </Button>
            <Button
              variant="outline"
              disabled={pending !== null || !endAt}
              onClick={() => void submit('propose')}
            >
              <Clock3 size={17} />{' '}
              {pending === 'propose'
                ? 'Enregistrement…'
                : 'Proposer un délai ultérieur'}
            </Button>
            <Button
              variant="destructive"
              disabled={pending !== null}
              onClick={() => setRefuseConfirmationOpen(true)}
            >
              <XCircle size={17} />{' '}
              {pending === 'refuse' ? 'Refus…' : 'Refuser la demande'}
            </Button>
          </div>
        </section>
      ) : (
        <section className="rounded-xl border border-border bg-muted p-5 text-sm">
          Cette demande a reçu une décision définitive. Les actions sont
          verrouillées pour éviter les doublons.
        </section>
      )}
      {finished &&
      demande.decision === 'Validée' &&
      !demande.evenementAgendaId ? (
        <div className="rounded-xl border border-border bg-secondary p-5">
          <p className="font-semibold text-foreground">
            Événement Google Calendar non confirmé
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            La décision est conservée. Vous pouvez réessayer sans créer deux
            événements grâce à un identifiant stable.
          </p>
          <Button
            className="mt-4"
            disabled={pending !== null}
            onClick={() => void submit('retry_calendar')}
          >
            <CalendarDays size={16} />{' '}
            {pending === 'retry_calendar'
              ? 'Synchronisation…'
              : 'Réessayer Google Calendar'}
          </Button>
        </div>
      ) : null}
      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <CalendarDays size={16} /> Lorsqu’un délai est validé, cette page
        demande la création de l’événement Google Calendar. Les confirmations
        Gmail et notifications Discord restent à raccorder à leurs workflows.
      </p>
      <ConfirmDialog
        open={refuseConfirmationOpen}
        onOpenChange={setRefuseConfirmationOpen}
        title="Confirmer le refus de la demande"
        description="Souhaitez-vous vraiment refuser cette demande ? La décision sera enregistrée. Vous pouvez annuler sans modifier le dossier."
        confirmLabel="Confirmer le refus"
        cancelLabel="Annuler"
        pending={pending !== null}
        onConfirm={() => {
          setRefuseConfirmationOpen(false)
          void submit('refuse')
        }}
      />
    </main>
  )
}
