import { useState } from 'react'
import type { ReactNode } from 'react'
import { useServerFn } from '@tanstack/react-start'
import { formatDateTime, formatNumber, useFormatting } from '@softr/sdk'
import { toast } from 'sonner'
import { ConfirmDialog } from '#/components/kit/confirm-dialog.tsx'
import { fieldText } from '#/lib/field-text.ts'
import {
  withoutServicePrices,
  optionsWithoutServicePrices,
} from '#/lib/service-display.ts'
import { isEmail, linkId, linksOf } from '#/lib/field-values.ts'
import { LocaleText } from '#/components/kit/locale-text.tsx'
import { FIELDS, removeItem, toRow, updateItem } from '#/server/demandes.ts'
import type { Loaded, Options, Patch } from '#/server/demandes.ts'
import { PillSelect } from '#/components/kit/pill-select.tsx'
import { StatusBadge } from '#/components/kit/status-badge.tsx'
import { Button } from '#/components/ui/button.tsx'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '#/components/ui/dialog.tsx'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu.tsx'
import { Input } from '#/components/ui/input.tsx'
import { Field, FieldError, FieldLabel } from '#/components/ui/field.tsx'
import { SelectInput } from '#/components/fields/SelectInput.tsx'
import { Textarea } from '#/components/ui/textarea.tsx'
import { NumberInput } from '#/components/fields/NumberInput.tsx'
import { DateTimeInput } from '#/components/fields/DateTimeInput.tsx'
import { MoreHorizontal, X } from 'lucide-react'
import { Detail, DetailList } from '#/components/kit/detail.tsx'
import { Badge } from '#/components/ui/badge.tsx'

/**
 * One record's body: a header of image, title, status and description, a grid of every other field with
 * its label above its value, an Edit dialog that writes the whole form at once, and Delete behind a
 * confirmation. Its writes are the entity's own, from its server module.
 *
 * The host — the inbox, or the record's own page — owns where the record comes from and what happens
 * around it: it reads the record, puts its own buttons in `toolbar`, and decides what follows a save or a
 * delete.
 */

/** A record as the view reads it: as the datasource answers with it, with what its controls pick from. */
type Viewed = Loaded & { options: Options }

export function DemandesRecord({
  record,
  toolbar,
  onClose,
  onSaved,
  onChanged,
  onDeleted,
  canEdit = true,
  canDelete = true,
}: {
  record: Viewed
  /** The host's own buttons in the bar, left of Edit and the ⋯ menu: a way back, a previous and a next. */
  toolbar?: ReactNode
  onClose: () => void
  /** The status as it changes, before its write lands, and again with the old one when the write fails. */
  onSaved?: (patch: Patch) => void
  /** After a save landed: the host reads the record again. */
  onChanged: () => void | Promise<void>
  /** After Delete: the record is gone, so the host moves on. */
  onDeleted: () => void | Promise<void>
  /** False for a visitor whose groups may not edit: Edit is hidden and the status cannot change. */
  canEdit?: boolean
  /** False for a visitor whose groups may not delete: Delete is hidden. */
  canDelete?: boolean
}) {
  const formatting = useFormatting()
  const title = fieldText(record.fields[FIELDS.title.name])
  // The key the datasource names it by, as BUG-12, shown above the title and not among the fields.
  const { recordKey } = toRow(record)

  const missingRequiredFields = [
    !title.trim() ? 'Nom' : null,
    !fieldText(record.fields['email']).trim() ? 'Email' : null,
    !fieldText(record.fields['message']).trim()
      ? 'Description du projet'
      : null,
    ['Devis', 'Commande'].includes(fieldText(record.fields['type'])) &&
    !fieldText(record.fields['service']).trim()
      ? 'Service'
      : null,
  ].filter((label): label is string => Boolean(label))
  return (
    <div className="space-y-6">
      {missingRequiredFields.length > 0 ? (
        <div
          role="status"
          className="rounded-xl border border-border bg-secondary px-4 py-3 text-sm text-foreground"
        >
          <p className="font-semibold">Dossier à compléter</p>
          <p className="mt-1">
            Informations manquantes : {missingRequiredFields.join(', ')}.
            Utilisez « Modifier » pour les renseigner.
          </p>
        </div>
      ) : null}
      <div className="flex min-h-10 items-center justify-end gap-2 border-b">
        {toolbar}
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            aria-label="Fermer la fiche de la demande"
            title="Fermer la fiche"
          >
            <X className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Fermer</span>
          </Button>
          {canEdit && <EditDialog record={record} onChanged={onChanged} />}
          {canDelete && <DeleteMenu record={record} onDeleted={onDeleted} />}
        </div>
      </div>

      {/*
        One box for the header, the description and the grid, so they share both edges: capped in the inbox's
        pane, the page's own width on the record's page. The grid counts its columns by this box, not the window.
      */}
      <div className="@container max-w-3xl space-y-6 [&_header_p]:max-w-none">
        <header>
          <section className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="space-y-1">
                {recordKey ? (
                  <p className="font-mono text-xs text-muted-foreground">
                    {recordKey}
                  </p>
                ) : null}
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-2xl font-semibold tracking-tight">
                    {title}
                  </h2>
                  {FIELDS.status && (
                    <StatusSelect
                      record={record}
                      readOnly={!canEdit}
                      onSaved={onSaved}
                      onChanged={onChanged}
                    />
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground [&>*+*]:before:mr-1.5 [&>*+*]:before:content-['·']">
                {record.fields['budget'] === null ? null : (
                  <span>
                    {formatNumber(record.fields['budget'], formatting, {
                      minimumFractionDigits: Number.isInteger(
                        record.fields['budget'],
                      )
                        ? 0
                        : 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                )}
              </div>
              {fieldText(record.fields['message']) !== '' && (
                <p className="max-w-prose text-sm text-muted-foreground whitespace-pre-wrap">
                  {fieldText(record.fields['message'])}
                </p>
              )}
            </div>
          </section>
        </header>

        <DetailList container>
          <Detail label="Type">
            <dd className="text-sm">
              {fieldText(record.fields['type']) === '' ? (
                '—'
              ) : (
                <Badge variant="secondary">
                  {fieldText(record.fields['type'])}
                </Badge>
              )}
            </dd>
          </Detail>
          <Detail label="Email">
            <dd className="text-sm">
              {typeof record.fields['email'] === 'string' &&
              record.fields['email'] !== '' ? (
                <a
                  href={`mailto:${record.fields['email']}`}
                  className="break-all underline underline-offset-4 hover:text-primary"
                >
                  {record.fields['email']}
                </a>
              ) : (
                '—'
              )}
            </dd>
          </Detail>
          <Detail label="Entreprise">
            <dd className="text-sm">
              {fieldText(record.fields['entreprise']) || '—'}
            </dd>
          </Detail>
          <Detail label="Service">
            <dd className="text-sm">
              {fieldText(record.fields['service']) === '' ? (
                '—'
              ) : (
                <Badge variant="secondary">
                  {withoutServicePrices(fieldText(record.fields['service']))}
                </Badge>
              )}
            </dd>
          </Detail>
          <Detail label="Budget">
            <dd className="text-sm">
              {record.fields['budget'] === null
                ? '—'
                : formatNumber(record.fields['budget'], formatting, {
                    minimumFractionDigits: Number.isInteger(
                      record.fields['budget'],
                    )
                      ? 0
                      : 2,
                    maximumFractionDigits: 2,
                  })}
            </dd>
          </Detail>
          <Detail label="Délai">
            <dd className="text-sm">
              {fieldText(record.fields['delai']) || '—'}
            </dd>
          </Detail>
          <Detail label="Date de création">
            <dd className="text-sm">
              {fieldText(record.fields['dateCreation']) || '—'}
            </dd>
          </Detail>
          <Detail label="Date de relance">
            <dd className="text-sm">
              {fieldText(record.fields['dateRelance']) || '—'}
            </dd>
          </Detail>
          <Detail label="Date d’envoi du devis">
            <dd className="text-sm">
              <LocaleText>
                {record.fields['dateDevisEnvoi'] === null
                  ? '—'
                  : formatDateTime(
                      record.fields['dateDevisEnvoi'],
                      formatting,
                      { dateStyle: 'medium' },
                    )}
              </LocaleText>
            </dd>
          </Detail>
          <Detail label="Date de relance effective">
            <dd className="text-sm">
              <LocaleText>
                {record.fields['dateRelanceEffective'] === null
                  ? '—'
                  : formatDateTime(
                      record.fields['dateRelanceEffective'],
                      formatting,
                      { dateStyle: 'medium' },
                    )}
              </LocaleText>
            </dd>
          </Detail>
          <Detail label="Lien paiement test">
            <dd className="text-sm">
              {typeof record.fields['lienPaiementTest'] === 'string' &&
              record.fields['lienPaiementTest'] !== '' ? (
                <a
                  href={record.fields['lienPaiementTest']}
                  target="_blank"
                  rel="noreferrer"
                  className="break-all underline underline-offset-4 hover:text-primary"
                >
                  {record.fields['lienPaiementTest']}
                </a>
              ) : (
                '—'
              )}
            </dd>
          </Detail>
          <Detail label="Erreur automatisation" wide>
            <dd className="max-w-prose text-sm whitespace-pre-wrap">
              {fieldText(record.fields['erreurAutomatisation']) ||
                'Aucune erreur enregistrée pour cette demande.'}
            </dd>
          </Detail>
          <Detail label="Nombre relances">
            <dd className="text-sm">
              {record.fields['nombreRelances'] === null
                ? '—'
                : formatNumber(record.fields['nombreRelances'], formatting)}
            </dd>
          </Detail>
        </DetailList>
      </div>
    </div>
  )
}

/**
 * The status beside the heading, saving the moment it changes and going back on failure, as the drawer's
 * does. Read-only, it is the badge alone: for a visitor who may not edit.
 */
function StatusSelect({
  record,
  readOnly = false,
  onSaved,
  onChanged,
}: {
  record: Viewed
  readOnly?: boolean
  onSaved?: (patch: Patch) => void
  onChanged: () => void | Promise<void>
}) {
  const put = useServerFn(updateItem)
  const saved = FIELDS.status ? linkId(record.fields[FIELDS.status.name]) : null
  const [status, setStatus] = useState(saved)
  // A new read of the record, as after Edit, shows its status here.
  const [seen, setSeen] = useState(saved)
  if (saved !== seen) {
    setSeen(saved)
    setStatus(saved)
  }
  const [pending, setPending] = useState(false)
  const column = record.options.status?.find((entry) => entry.id === status)

  async function change(next: string | null) {
    if (!FIELDS.status || next === null || next === status) return
    const previous = status
    setStatus(next)
    onSaved?.({ status: next })
    setPending(true)
    try {
      await put({ data: { recordId: record.id, status: next } })
    } catch {
      setStatus(previous)
      onSaved?.({ status: previous })
      toast.error('Impossible de modifier le statut.')
      return
    } finally {
      setPending(false)
    }
    await onChanged()
  }

  // A choice deleted in Studio since reads as the label the record holds.
  const label =
    column?.label ??
    (FIELDS.status ? fieldText(record.fields[FIELDS.status.name]) : '')
  if (readOnly)
    return label === '' ? null : (
      <StatusBadge label={label} color={column?.color} />
    )
  return (
    <PillSelect
      label="Statut"
      value={status}
      choices={record.options.status ?? []}
      disabled={pending}
      onChange={(next) => void change(next?.id ?? null)}
    />
  )
}

/** Delete behind a menu and a confirmation, then the host moves on, since there is nothing left to show. */
function DeleteMenu({
  record,
  onDeleted,
}: {
  record: Viewed
  onDeleted: () => void | Promise<void>
}) {
  const remove = useServerFn(removeItem)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const title = fieldText(record.fields[FIELDS.title.name])

  async function confirmDelete() {
    setDeleting(true)
    try {
      await remove({ data: { recordId: record.id } })
      toast('Demande supprimée.')
      await onDeleted()
    } catch {
      toast.error('Impossible de supprimer cette demande.')
      setDeleting(false)
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Autres actions"
            />
          }
        >
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            variant="destructive"
            disabled={deleting}
            onClick={() => setConfirming(true)}
          >
            {deleting ? 'Suppression…' : 'Supprimer'}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Confirmer la suppression définitive"
        description={`Attention : vous allez supprimer définitivement la demande « ${title === '' ? 'Sans titre' : title} ». Cette action est irréversible. Vérifiez le dossier avant de confirmer.`}
        confirmLabel="Supprimer définitivement"
        cancelLabel="Annuler"
        pending={deleting}
        onConfirm={() => void confirmDelete()}
      />
    </>
  )
}

function EditDialog({
  record,
  onChanged,
}: {
  record: Viewed
  onChanged: () => void | Promise<void>
}) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        Modifier
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Modifier la demande</DialogTitle>
        </DialogHeader>
        {/* Mounted only while open, so every opening starts from the record as the host last read it. */}
        {open && (
          <EditForm
            record={record}
            onChanged={onChanged}
            onDone={() => setOpen(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function EditForm({
  record,
  onChanged,
  onDone,
}: {
  record: Viewed
  onChanged: () => void | Promise<void>
  onDone: () => void
}) {
  const save = useServerFn(updateItem)
  const [title, setTitle] = useState(
    fieldText(record.fields[FIELDS.title.name]),
  )
  const [status, setStatus] = useState(
    FIELDS.status ? linkId(record.fields[FIELDS.status.name]) : null,
  )
  const options = record.options
  const [type, setType] = useState<{ id: string; label: string } | null>(
    linksOf(record.fields['type'])[0] ?? null,
  )
  const [email, setEmail] = useState(fieldText(record.fields['email']))
  const [entreprise, setEntreprise] = useState(
    fieldText(record.fields['entreprise']),
  )
  const [service, setService] = useState<{ id: string; label: string } | null>(
    linksOf(record.fields['service'])[0] ?? null,
  )
  const [message, setMessage] = useState(fieldText(record.fields['message']))
  const [budget, setBudget] = useState<number | null>(
    typeof record.fields['budget'] === 'number'
      ? record.fields['budget']
      : null,
  )
  const [delai, setDelai] = useState(fieldText(record.fields['delai']))
  const [dateCreation, setDateCreation] = useState(
    fieldText(record.fields['dateCreation']),
  )
  const [dateRelance, setDateRelance] = useState(
    fieldText(record.fields['dateRelance']),
  )
  const [dateDevisEnvoi, setDateDevisEnvoi] = useState<string | null>(
    fieldText(record.fields['dateDevisEnvoi']) || null,
  )
  const [dateRelanceEffective, setDateRelanceEffective] = useState<
    string | null
  >(fieldText(record.fields['dateRelanceEffective']) || null)
  const [lienPaiementTest, setLienPaiementTest] = useState(
    fieldText(record.fields['lienPaiementTest']),
  )
  const [erreurAutomatisation, setErreurAutomatisation] = useState(
    fieldText(record.fields['erreurAutomatisation']),
  )
  const [nombreRelances, setNombreRelances] = useState<number | null>(
    typeof record.fields['nombreRelances'] === 'number'
      ? record.fields['nombreRelances']
      : null,
  )
  const [tried, setTried] = useState(false)
  const problems: Partial<Record<string, string>> = {}
  if (email.trim() !== '' && !isEmail(email.trim()))
    problems.email = 'Saisissez une adresse email valide.'
  if (
    lienPaiementTest.trim() !== '' &&
    !/^(https?:\/\/)?([^\s./?#@:]+\.)+[^\s./?#@:\d]{2,}(:\d{1,5})?([/?#]\S*)?$/.test(
      lienPaiementTest.trim(),
    )
  )
    problems.lienPaiementTest = 'Saisissez une adresse web valide.'
  const invalid: Partial<Record<string, string>> = tried ? problems : {}
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (title.trim() === '') {
      setErrorMsg('Renseignez d’abord un nom.')
      return
    }
    setTried(true)
    if (Object.keys(problems).length > 0) return
    setSaving(true)
    setErrorMsg('')
    try {
      await save({
        data: {
          recordId: record.id,
          title: title.trim(),
          status,
          type: type === null ? null : type.id,
          email,
          entreprise,
          service: service === null ? null : service.id,
          message,
          budget,
          delai,
          dateCreation,
          dateRelance,
          dateDevisEnvoi,
          dateRelanceEffective,
          lienPaiementTest,
          erreurAutomatisation,
          nombreRelances,
        },
      })
      onDone()
      toast('Modifications enregistrées.')
      await onChanged()
    } catch (err) {
      // A refusal of the app's own checks is written for the visitor, so it shows. An SDK failure starts with
      // "datasource " and is for developers: the visitor reads a plain line, and the console keeps the cause.
      console.error(err)
      const message = err instanceof Error ? err.message : '' // eslint-disable-line no-shadow
      setErrorMsg(
        message === '' || message.startsWith('datasource ')
          ? 'Impossible d’enregistrer la demande. Veuillez réessayer.'
          : message,
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="space-y-4" onSubmit={submit} noValidate>
      <Field>
        <FieldLabel htmlFor="item-title">{FIELDS.title.name}</FieldLabel>
        <Input
          id="item-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
        />
      </Field>
      {FIELDS.status && (
        <Field>
          <FieldLabel htmlFor="item-status">{FIELDS.status.name}</FieldLabel>
          <SelectInput
            id="item-status"
            value={status ?? ''}
            options={record.options.status ?? []}
            placeholder="Aucun"
            clearable={false}
            onChange={(next) => setStatus(next)}
          />
        </Field>
      )}
      <Field>
        <FieldLabel htmlFor="item-type">Type</FieldLabel>
        <SelectInput
          id="item-type"
          value={type?.id ?? ''}
          options={options.type ?? []}
          onChange={(next) =>
            setType(
              (options.type ?? []).find((choice) => choice.id === next) ?? null,
            )
          }
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="item-email">Email</FieldLabel>
        <Input
          id="item-email"
          type="email"
          value={email}
          placeholder="name@example.com"
          aria-invalid={invalid.email !== undefined}
          onChange={(event) => setEmail(event.target.value)}
        />
        <FieldError>{invalid.email}</FieldError>
      </Field>
      <Field>
        <FieldLabel htmlFor="item-entreprise">Entreprise</FieldLabel>
        <Input
          id="item-entreprise"
          value={entreprise}
          onChange={(event) => setEntreprise(event.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="item-service">Service</FieldLabel>
        <SelectInput
          id="item-service"
          value={service?.id ?? ''}
          options={optionsWithoutServicePrices(options.service ?? [])}
          onChange={(next) =>
            setService(
              (options.service ?? []).find((choice) => choice.id === next) ??
                null,
            )
          }
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="item-message">Message</FieldLabel>
        <Textarea
          id="item-message"
          value={message}
          rows={3}
          onChange={(event) => setMessage(event.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="item-budget">Budget</FieldLabel>
        <NumberInput
          id="item-budget"
          value={budget}
          prefix=""
          onChange={(next) => setBudget(next)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="item-delai">Délai</FieldLabel>
        <Input
          id="item-delai"
          value={delai}
          onChange={(event) => setDelai(event.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="item-dateCreation">Date de création</FieldLabel>
        <Input
          id="item-dateCreation"
          value={dateCreation}
          onChange={(event) => setDateCreation(event.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="item-dateRelance">Date de relance</FieldLabel>
        <Input
          id="item-dateRelance"
          value={dateRelance}
          onChange={(event) => setDateRelance(event.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="item-dateDevisEnvoi">
          Date d’envoi du devis
        </FieldLabel>
        <DateTimeInput
          id="item-dateDevisEnvoi"
          value={dateDevisEnvoi ?? ''}
          onChange={(next) => setDateDevisEnvoi(next === '' ? null : next)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="item-dateRelanceEffective">
          Date relance effective
        </FieldLabel>
        <DateTimeInput
          id="item-dateRelanceEffective"
          value={dateRelanceEffective ?? ''}
          onChange={(next) =>
            setDateRelanceEffective(next === '' ? null : next)
          }
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="item-lienPaiementTest">
          Lien paiement test
        </FieldLabel>
        <Input
          id="item-lienPaiementTest"
          type="url"
          value={lienPaiementTest}
          placeholder="example.com"
          aria-invalid={invalid.lienPaiementTest !== undefined}
          onChange={(event) => setLienPaiementTest(event.target.value)}
        />
        <FieldError>{invalid.lienPaiementTest}</FieldError>
      </Field>
      <Field>
        <FieldLabel htmlFor="item-erreurAutomatisation">
          Erreur automatisation
        </FieldLabel>
        <Textarea
          id="item-erreurAutomatisation"
          value={erreurAutomatisation}
          rows={3}
          onChange={(event) => setErreurAutomatisation(event.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="item-nombreRelances">Nombre relances</FieldLabel>
        <NumberInput
          id="item-nombreRelances"
          value={nombreRelances}
          onChange={(next) => setNombreRelances(next)}
        />
      </Field>
      <FieldError>{errorMsg}</FieldError>
      <DialogFooter>
        <Button type="submit" disabled={saving}>
          {saving ? 'Enregistrement…' : 'Enregistrer'}
        </Button>
      </DialogFooter>
    </form>
  )
}
