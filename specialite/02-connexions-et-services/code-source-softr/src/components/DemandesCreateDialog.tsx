import { useState } from 'react'
import { useServerFn } from '@tanstack/react-start'
import { toast } from 'sonner'
import { AddDialog } from '#/components/kit/add-dialog.tsx'
import { NumberInput } from '#/components/fields/NumberInput.tsx'
import { DateTimeInput } from '#/components/fields/DateTimeInput.tsx'
import { PillSelect } from '#/components/kit/pill-select.tsx'
import { Field, FieldError, FieldLabel } from '#/components/ui/field.tsx'
import { Textarea } from '#/components/ui/textarea.tsx'
import { Globe, Mail } from 'lucide-react'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '#/components/ui/input-group.tsx'
import { Input } from '#/components/ui/input.tsx'
import { isEmail } from '#/lib/field-values.ts'
import { optionsWithoutServicePrices } from '#/lib/service-display.ts'
import { FIELDS, createItem } from '#/server/demandes.ts'
import type { Options } from '#/server/demandes.ts'

/**
 * The Add button a list page header owns, and the quick-capture window it opens: a large name line, the
 * long texts as plain areas under it, a row of compact pills for the status, each single choice, each
 * single link and each date, and the rest of the fields as a small grid below. Ctrl or ⌘ + Enter creates;
 * "Create more" keeps the window open, with the pills as they were, for the next one.
 *
 * It writes through the entity's own create, from its server module, so the page only renders it and
 * refreshes its loader when `onCreated` fires. A failure keeps what was typed and says so beside the
 * button; a success closes the window with a toast. With a status, a new record starts on the first choice.
 */

/**
 * The words of the Add window, as the kit's AddDialog names them. An app made before the kit took them
 * keeps an older AddDialog. So this file names them itself, and passes `labels` only when a page sets them.
 */
type DialogLabels = Partial<
  Record<
    | 'trigger'
    | 'title'
    | 'description'
    | 'submit'
    | 'pending'
    | 'createMore'
    | 'shortcut',
    string
  >
>

/** What a new record starts with: the record whose section opened this dialog, as the link to it, or any field. */
export type DialogDefaults = Partial<{
  title: string
  status: string | null
  type: { id: string; label: string } | null
  email: string
  entreprise: string
  service: { id: string; label: string } | null
  message: string
  budget: number | null
  delai: string
  dateCreation: string
  dateRelance: string
  dateDevisEnvoi: string | null
  dateRelanceEffective: string | null
  lienPaiementTest: string
  erreurAutomatisation: string
  nombreRelances: number | null
}>

export function DemandesCreateDialog({
  options = {},
  defaults = {},
  trigger = 'primary',
  // Named apart: a linked field's generated code has its own `labels`.
  labels: dialogLabels,
  onCreated,
}: {
  /** What each choice and linked field picks from, loaded by the page. */
  options?: Options
  /** Values the form starts with, such as the link to the record this dialog was opened from. */
  defaults?: DialogDefaults
  /** How the button opening it reads: the page's own action, or a smaller one beside a related section's heading. */
  trigger?: 'primary' | 'secondary'
  /** The words of the Add window, for this page only. */
  labels?: DialogLabels
  /** After a create, with the new record's id: the page reads its rows again, and may open it. */
  onCreated?: (recordId: string) => void | Promise<void>
}) {
  const create = useServerFn(createItem)
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState(defaults.title ?? '')
  const [picked, setStatus] = useState(defaults.status ?? null)
  // The first choice until one is picked: the choices can arrive after the dialog mounts.
  const status = picked ?? options.status?.[0]?.id ?? null
  const [type, setType] = useState<{ id: string; label: string } | null>(
    defaults.type ?? null,
  )
  const [email, setEmail] = useState(defaults.email ?? '')
  const [entreprise, setEntreprise] = useState(defaults.entreprise ?? '')
  const [service, setService] = useState<{ id: string; label: string } | null>(
    defaults.service ?? null,
  )
  const [message, setMessage] = useState(defaults.message ?? '')
  const [budget, setBudget] = useState<number | null>(defaults.budget ?? null)
  const [delai, setDelai] = useState(defaults.delai ?? '')
  const [dateCreation, setDateCreation] = useState(defaults.dateCreation ?? '')
  const [dateRelance, setDateRelance] = useState(defaults.dateRelance ?? '')
  const [dateDevisEnvoi, setDateDevisEnvoi] = useState<string | null>(
    defaults.dateDevisEnvoi ?? null,
  )
  const [dateRelanceEffective, setDateRelanceEffective] = useState<
    string | null
  >(defaults.dateRelanceEffective ?? null)
  const [lienPaiementTest, setLienPaiementTest] = useState(
    defaults.lienPaiementTest ?? '',
  )
  const [erreurAutomatisation, setErreurAutomatisation] = useState(
    defaults.erreurAutomatisation ?? '',
  )
  const [nombreRelances, setNombreRelances] = useState<number | null>(
    defaults.nombreRelances ?? null,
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
  const [createMore, setCreateMore] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  async function submit() {
    if (title.trim() === '') {
      setErrorMsg('Renseignez d’abord un nom.')
      return
    }
    setTried(true)
    if (Object.keys(problems).length > 0) return
    setSaving(true)
    setErrorMsg('')
    try {
      const newRecord = await create({
        data: {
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
      toast('Demande créée avec succès.')
      setTried(false)
      setTitle(defaults.title ?? '')
      setMessage('')
      setErreurAutomatisation('')
      // Creating more keeps the pills and the rest as they were: the next record is usually alike.
      if (!createMore) {
        setStatus(defaults.status ?? null)
        setType(defaults.type ?? null)
        setEmail(defaults.email ?? '')
        setEntreprise(defaults.entreprise ?? '')
        setService(defaults.service ?? null)
        setMessage(defaults.message ?? '')
        setBudget(defaults.budget ?? null)
        setDelai(defaults.delai ?? '')
        setDateCreation(defaults.dateCreation ?? '')
        setDateRelance(defaults.dateRelance ?? '')
        setDateDevisEnvoi(defaults.dateDevisEnvoi ?? null)
        setDateRelanceEffective(defaults.dateRelanceEffective ?? null)
        setLienPaiementTest(defaults.lienPaiementTest ?? '')
        setErreurAutomatisation(defaults.erreurAutomatisation ?? '')
        setNombreRelances(defaults.nombreRelances ?? null)
        setOpen(false)
      }
      await onCreated?.(newRecord.id)
    } catch (err) {
      // A refusal of the app's own checks is written for the visitor, so it shows. An SDK failure starts with
      // "datasource " and is for developers: the visitor reads a plain line, and the console keeps the cause.
      console.error(err)
      const message = err instanceof Error ? err.message : '' // eslint-disable-line no-shadow
      setErrorMsg(
        message === '' || message.startsWith('datasource ')
          ? 'Impossible de créer la demande. Veuillez réessayer.'
          : message,
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <AddDialog
      placement="top"
      singular="demande"
      {...(dialogLabels === undefined ? {} : { labels: dialogLabels })}
      trigger={trigger}
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        setTried(false)
      }}
      saving={saving}
      error={errorMsg}
      createMore={createMore}
      onCreateMoreChange={setCreateMore}
      onSubmit={submit}
      noValidate
    >
      <div className="space-y-3">
        <Input
          aria-label={FIELDS.title.name}
          value={title}
          autoFocus
          placeholder={FIELDS.title.name}
          onChange={(event) => {
            setTitle(event.target.value)
            if (errorMsg !== '') setErrorMsg('')
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.metaKey && !event.ctrlKey)
              event.preventDefault()
          }}
        />
        <Textarea
          aria-label={'Message'}
          value={message}
          placeholder={'Précisez le besoin du client…'}
          onChange={(event) => setMessage(event.target.value)}
        />
        <Textarea
          aria-label={'Erreur automatisation'}
          value={erreurAutomatisation}
          placeholder={'Décrivez l’erreur rencontrée…'}
          onChange={(event) => setErreurAutomatisation(event.target.value)}
        />
      </div>
      <div className="flex flex-wrap items-center gap-1.5 pt-3 pb-1">
        {FIELDS.status && (
          <PillSelect
            label="Statut"
            value={status}
            choices={options.status ?? []}
            onChange={(next) => setStatus(next?.id ?? null)}
          />
        )}
        <PillSelect
          label={'Type'}
          value={type?.id ?? null}
          choices={options.type ?? []}
          noneLabel={'Type'}
          onChange={setType}
        />
        <PillSelect
          label={'Service'}
          value={service?.id ?? null}
          choices={optionsWithoutServicePrices(options.service ?? [])}
          noneLabel={'Service'}
          onChange={setService}
        />
      </div>
      <div className="mt-3 grid gap-3 border-t pt-4 pb-1 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="new-email">Email</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <Mail />
            </InputGroupAddon>
            <InputGroupInput
              id="new-email"
              type="email"
              value={email}
              placeholder="name@example.com"
              aria-invalid={invalid.email !== undefined}
              onChange={(event) => setEmail(event.target.value)}
            />
          </InputGroup>
          <FieldError>{invalid.email}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="new-entreprise">Entreprise</FieldLabel>
          <Input
            id="new-entreprise"
            value={entreprise}
            onChange={(event) => setEntreprise(event.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="new-budget">Budget</FieldLabel>
          <NumberInput
            id="new-budget"
            value={budget}
            prefix=""
            onChange={(next) => setBudget(next)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="new-delai">Delai</FieldLabel>
          <Input
            id="new-delai"
            value={delai}
            onChange={(event) => setDelai(event.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="new-dateCreation">Date creation</FieldLabel>
          <Input
            id="new-dateCreation"
            value={dateCreation}
            onChange={(event) => setDateCreation(event.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="new-dateRelance">Date relance</FieldLabel>
          <Input
            id="new-dateRelance"
            value={dateRelance}
            onChange={(event) => setDateRelance(event.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="new-dateDevisEnvoi">Date devis envoi</FieldLabel>
          <DateTimeInput
            id="new-dateDevisEnvoi"
            value={dateDevisEnvoi ?? ''}
            onChange={(next) => setDateDevisEnvoi(next === '' ? null : next)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="new-dateRelanceEffective">
            Date relance effective
          </FieldLabel>
          <DateTimeInput
            id="new-dateRelanceEffective"
            value={dateRelanceEffective ?? ''}
            onChange={(next) =>
              setDateRelanceEffective(next === '' ? null : next)
            }
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="new-lienPaiementTest">
            Lien paiement test
          </FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <Globe />
            </InputGroupAddon>
            <InputGroupInput
              id="new-lienPaiementTest"
              inputMode="url"
              value={lienPaiementTest}
              placeholder="example.com"
              aria-invalid={invalid.lienPaiementTest !== undefined}
              onChange={(event) => setLienPaiementTest(event.target.value)}
            />
          </InputGroup>
          <FieldError>{invalid.lienPaiementTest}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="new-nombreRelances">Nombre relances</FieldLabel>
          <NumberInput
            id="new-nombreRelances"
            value={nombreRelances}
            onChange={(next) => setNombreRelances(next)}
          />
        </Field>
      </div>
    </AddDialog>
  )
}
