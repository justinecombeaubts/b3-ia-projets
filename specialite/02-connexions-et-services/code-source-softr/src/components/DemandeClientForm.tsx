import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, ComponentProps } from 'react'
import { flushSync } from 'react-dom'
import { createServerFn, useServerFn } from '@tanstack/react-start'
import { useForm } from '@tanstack/react-form'
import { z } from 'zod'
import { defineMutation } from '@softr/sdk'
import { ds } from '@softr/sdk/server'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button.tsx'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '#/components/ui/empty.tsx'
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from '#/components/ui/field.tsx'
import { Progress } from '#/components/ui/progress.tsx'
import { Spinner } from '#/components/ui/spinner.tsx'
import { Input } from '#/components/ui/input.tsx'
import { Textarea } from '#/components/ui/textarea.tsx'
import { RadioGroup, RadioGroupItem } from '#/components/ui/radio-group.tsx'
import { NumberInput } from '#/components/fields/NumberInput.tsx'
import { Skeleton } from '#/components/ui/skeleton.tsx'
import { Globe2, Workflow, Bot } from 'lucide-react'

/**
 * Create one demande through a form in steps. Steps and questions show by rules over earlier
 * answers. A rule reads a hidden question as empty, so hiding one can hide the questions after it.
 *
 * This file owns the steps, the checks and the save. The page owns where it goes and what happens
 * after: without `onSaved` a thank-you panel replaces the form.
 *
 * A hidden question keeps what was typed, so showing it again restores it. It is never checked and
 * never written, and the server holds to that too: a request cannot skip a shown required question
 * or write a hidden one. A choice a question no longer offers reads as not chosen, the same way.
 */

/**
 * A choice id as a SELECT write takes it, once it is one of `choices`, the field's own now. Softr adds a
 * choice for an id it does not know, so a stale or forged id is refused rather than written.
 */
function multiChoiceIn(
  choices: Array<{ id: string }>,
  ids: string[],
): Array<{ id: string }> {
  return ids.map((id) => choiceIn(choices, id))
}

function choiceIn(choices: Array<{ id: string }>, id: string): { id: string } {
  if (!choices.some((choice) => choice.id === id))
    throw new Error(`No choice with id "${id}"`)
  return { id }
}

/** Each select's choices as the field holds them now, filled when a form opens: its controls and the text naming an answer read them here. */
const CHOICES: Partial<
  Record<string, Array<{ id: string; label: string; color?: string | null }>>
> = {}

const createMutation = defineMutation({
  id: 'stepsCreateDemandes',
  datasourceId: '58877e9e-6197-4940-81cf-d5a46f108921',
  operation: 'create',
  fields: {
    type: 'Tr7Cp',
    nom: 'SdlMZ',
    email: 'RaCe4',
    entreprise: 'OtmqB',
    service: 'U2MoK',
    budget: 'TyFfa',
    delai: 'epmkr',
    message: '8mh8E',
    statut: 'UWyjJ',
    decision: '6sCtb',
  },
  permissions: { userGroupTypes: ['NON_LOGGED_IN_USERS', 'LOGGED_IN_USERS'] },
})

/** Each answer's own rules. Required depends on what is shown, so it is checked in formSchema. */
const fieldsSchema = z.object({
  type: z.string().max(200, 'Le type est trop long.'),
  nom: z.string().max(150, 'Le nom ne peut pas dépasser 150 caractères.'),
  email: z
    .string()
    .max(254, 'L’adresse email est trop longue.')
    .pipe(
      z.union([z.literal(''), z.email('Saisissez une adresse email valide.')]),
    ),
  entreprise: z.string().max(200, 'Le nom de l’entreprise est trop long.'),
  service: z
    .array(z.string().max(200))
    .max(30, 'Choisissez au maximum 30 services.'),
  budget: z
    .number()
    .nonnegative('Le budget ne peut pas être négatif.')
    .nullable(),
  delai: z.string().max(100, 'Le délai est trop long.'),
  message: z
    .string()
    .max(5000, 'La description ne peut pas dépasser 5 000 caractères.'),
})

export type DemandeClientFormValues = z.infer<typeof fieldsSchema>

const EMPTY_VALUES: DemandeClientFormValues = {
  type: '',
  nom: '',
  email: '',
  entreprise: '',
  service: [],
  budget: null,
  delai: '',
  message: '',
}

/** Whether each question is shown, given the answers so far. */
const SHOWN: Record<
  keyof DemandeClientFormValues,
  (values: DemandeClientFormValues) => boolean
> = {
  type: () => true,
  nom: () => true,
  email: () => true,
  entreprise: () => true,
  service: (values) =>
    [
      '04b2ac27-037e-4686-873b-a07e1cd2e95c',
      '6c2c0194-a37b-41eb-b748-ddab4482d4fe',
    ].includes(answer(values, 'type')),
  budget: (values) =>
    answer(values, 'type') === '04b2ac27-037e-4686-873b-a07e1cd2e95c',
  delai: (values) =>
    answer(values, 'type') === '04b2ac27-037e-4686-873b-a07e1cd2e95c',
  message: () => true,
}

/** For a question whose choices depend on earlier answers: its answer kept to the choices it offers. */
const OFFERED: Partial<{
  [TKey in keyof DemandeClientFormValues]: (
    values: DemandeClientFormValues,
    value: DemandeClientFormValues[TKey],
  ) => DemandeClientFormValues[TKey]
}> = {}

/** An answer as rules and the save read it: empty while its question is hidden. */
function answer<TKey extends keyof DemandeClientFormValues>(
  values: DemandeClientFormValues,
  key: TKey,
): DemandeClientFormValues[TKey] {
  if (!SHOWN[key](values)) return EMPTY_VALUES[key]
  const keep = OFFERED[key]
  return keep === undefined ? values[key] : keep(values, values[key])
}

type Step = {
  /** Text that may name earlier answers, so it is read from them. */
  title: (values: DemandeClientFormValues) => string
  description: (values: DemandeClientFormValues) => string
  keys: Array<keyof DemandeClientFormValues>
  shown: (values: DemandeClientFormValues) => boolean
}

const STEPS: [Step, ...Array<Step>] = [
  {
    title: () => 'Votre demande',
    description: () => '',
    keys: ['type'],
    shown: () => true,
  },
  {
    title: () => 'Vos coordonnées',
    description: () => '',
    keys: ['nom', 'email', 'entreprise'],
    shown: () => true,
  },
  {
    title: () => 'Votre projet',
    description: () => '',
    keys: ['service', 'budget', 'delai', 'message'],
    shown: () => true,
  },
]

/** The answers' rules, plus required for each shown question. */
const formSchema = fieldsSchema.superRefine((values, ctx) => {
  const requireText = (
    field: 'type' | 'nom' | 'email' | 'message',
    label: string,
  ) => {
    if (!values[field].trim()) {
      ctx.addIssue({
        code: 'custom',
        path: [field],
        message: `${label} est obligatoire.`,
      })
    }
  }
  requireText('type', 'Le type de demande')
  requireText('nom', 'Le nom')
  requireText('email', 'L’adresse email')
  requireText('message', 'La description du projet')
  if (SHOWN.service(values) && values.service.length === 0) {
    ctx.addIssue({
      code: 'custom',
      path: ['service'],
      message: 'Choisissez au moins un service.',
    })
  }
})

/** The answers with every hidden question emptied: what is checked and what is sent. */
function visibleOnly(values: DemandeClientFormValues): DemandeClientFormValues {
  return {
    type: answer(values, 'type'),
    nom: answer(values, 'nom'),
    email: answer(values, 'email'),
    entreprise: answer(values, 'entreprise'),
    service: SHOWN.service(values) ? values.service : [],
    budget: answer(values, 'budget'),
    delai: answer(values, 'delai'),
    message: answer(values, 'message'),
  }
}

/** The shown questions' errors, by field, as TanStack Form takes them from a form validator. */
function fieldErrors(
  values: DemandeClientFormValues,
): { fields: Record<string, { message: string }> } | undefined {
  const result = formSchema.safeParse(visibleOnly(values))
  if (result.success) return undefined
  const fields: Record<string, { message: string }> = {}
  for (const issue of result.error.issues) {
    const key = issue.path[0]
    if (typeof key === 'string') fields[key] ??= { message: issue.message }
  }
  return { fields }
}

/** The next step in that direction whose rules hold, or `from` when there is none. */
function nextShown(
  from: number,
  direction: 1 | -1,
  values: DemandeClientFormValues,
): number {
  for (
    let index = from + direction;
    index >= 0 && index < STEPS.length;
    index += direction
  ) {
    if (STEPS[index]?.shown(values)) return index
  }
  return from
}

/** An empty or hidden field is left out, so the server applies its default. */
const createRecord = createServerFn({ method: 'POST' })
  .validator(
    formSchema.and(z.object({ fax_contact: z.string().max(0).optional() })),
  )
  .handler(async ({ data }) => {
    // The rules run here too, so a request cannot write what they hide or no longer offer.
    const values = visibleOnly(data)
    const saved = await ds.create(createMutation, {
      data: {
        statut: { id: '92cec141-881d-4033-bbf3-8e7c1a5071f1' },
        decision: { id: '0b639c67-c3aa-4e67-a35a-1bac109310e0' },
        ...(values.type === ''
          ? {}
          : {
              type: choiceIn(
                await ds.choices(createMutation, 'type'),
                values.type,
              ),
            }),
        ...(values.nom === '' ? {} : { nom: values.nom }),
        ...(values.email === '' ? {} : { email: values.email }),
        ...(values.entreprise === '' ? {} : { entreprise: values.entreprise }),
        ...(values.service.length === 0
          ? {}
          : {
              service: multiChoiceIn(
                await ds.choices(createMutation, 'service'),
                values.service,
              ),
            }),
        ...(values.budget === null ? {} : { budget: values.budget }),
        ...(values.delai === '' ? {} : { delai: values.delai }),
        ...(values.message === '' ? {} : { message: values.message }),
      },
    })
    return { id: saved.id }
  })

/** Each select's choices as the field holds them now. */
const loadChoices = createServerFn().handler(async () => ({
  type: await ds.choices(createMutation, 'type'),
  service: await ds.choices(createMutation, 'service'),
}))

type FormProps = {
  /** Answers to start from, over the empty form. */
  defaults?: Partial<DemandeClientFormValues>
  /** Called with the saved record in place of the thank-you panel. */
  onSaved?: (record: { id: string }) => void | Promise<void>
}

export function DemandeClientForm(props: FormProps) {
  // A new round remounts the form, so its answers, step and uploads all start over.
  const [round, setRound] = useState(0)
  // The answers as sent, so the copy here can name them. A choice is its id; its label is in CHOICES.
  const [sent, setSent] = useState<DemandeClientFormValues | null>(null)
  if (sent !== null) {
    return (
      <Empty
        role="status"
        className="motion-safe:animate-in motion-safe:fade-in"
      >
        <EmptyHeader>
          <EmptyTitle>Merci pour votre demande !</EmptyTitle>
          <EmptyDescription>
            Votre demande a bien été enregistrée. Nous vous répondrons dans les
            meilleurs délais.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button
            variant="outline"
            onClick={() => {
              setRound((current) => current + 1)
              setSent(null)
            }}
          >
            Envoyer une autre demande
          </Button>
        </EmptyContent>
      </Empty>
    )
  }
  return <StepFormBody key={round} {...props} onDone={setSent} />
}

type GuidedDelayProps = ComponentProps<typeof Input>

function GuidedDelayInput({
  value,
  onChange,
  ...inputProps
}: GuidedDelayProps) {
  const [selectedUnit, setSelectedUnit] = useState('semaines')
  const saved = typeof value === 'string' ? value : String(value ?? '')
  const parsed = saved.match(/^(\d+)\s+(heures|jours|semaines|mois)$/i)
  const quantity = parsed?.[1] ?? ''
  const unit = parsed?.[2]?.toLowerCase() ?? selectedUnit

  function updateDuration(nextQuantity: string, nextUnit: string) {
    setSelectedUnit(nextUnit)
    const normalized = nextQuantity.trim()
    const valid = /^\d+$/.test(normalized) && Number(normalized) > 0
    const formatted = valid ? `${Number(normalized)} ${nextUnit}` : ''
    onChange?.({
      target: { value: formatted },
    } as ChangeEvent<HTMLInputElement>)
  }

  return (
    <div className="space-y-3">
      <div className="space-y-3">
        <Input
          {...inputProps}
          type="number"
          min="1"
          step="1"
          inputMode="numeric"
          placeholder="Ex. 3"
          value={quantity}
          onChange={(event) => updateDuration(event.target.value, unit)}
        />
        <p className="text-xs font-medium text-muted-foreground">
          Choisissez l’unité de durée
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(['heures', 'jours', 'semaines', 'mois'] as const).map((choice) => (
            <Button
              key={choice}
              type="button"
              size="sm"
              variant="outline"
              aria-pressed={unit === choice}
              className={
                unit === choice
                  ? 'border-primary bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground'
                  : 'border-border bg-card text-foreground'
              }
              onClick={() => updateDuration(quantity, choice)}
            >
              {choice.charAt(0).toUpperCase() + choice.slice(1)}
            </Button>
          ))}
        </div>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Indiquez votre délai idéal : par exemple 48 heures, 5 jours, 3 semaines
        ou 2 mois. Cette estimation pourra être ajustée ensemble.
      </p>
    </div>
  )
}

function StepFormBody({
  defaults,
  onSaved,
  onDone,
}: FormProps & { onDone: (sent: DemandeClientFormValues) => void }) {
  const create = useServerFn(createRecord)
  const loadChoicesFn = useServerFn(loadChoices)
  const faxContact = useRef<HTMLInputElement>(null)
  const saving = useRef(false)
  const [ready, setReady] = useState(false)
  const [choicesUnavailable, setChoicesUnavailable] = useState(false)
  const [choicesAttempt, setChoicesAttempt] = useState(0)
  const [step, setStep] = useState(0)
  // Which way the visitor moved, so the step slides in from that side.
  const [back, setBack] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const top = useRef<HTMLDivElement>(null)

  /** Shows a step, then either focuses a question on it or brings its top into view. */
  function showStep(index: number, focus?: keyof DemandeClientFormValues) {
    flushSync(() => {
      setBack(index < step)
      setStep(index)
    })
    if (focus === undefined) top.current?.scrollIntoView({ block: 'nearest' })
    else document.getElementById(`form-${focus}`)?.focus()
  }

  const form = useForm({
    // The address prefills over the empty form, and `defaults` over both.
    defaultValues: {
      ...EMPTY_VALUES,
      ...defaults,
    },
    // Checked on Continue and Submit only. A change clears that field's error; the next check finds it again.
    validators: { onSubmit: ({ value }) => fieldErrors(value) },
    onSubmit: async ({ value }) => {
      if (saving.current) return
      saving.current = true
      try {
        setErrorMsg('')
        const sent = visibleOnly(value)
        let saved: { id: string }
        try {
          saved = await create({
            data: { ...sent, fax_contact: faxContact.current?.value ?? '' },
          })
        } catch {
          setErrorMsg(
            'Nous n’avons pas pu confirmer l’enregistrement. Si le problème persiste, contactez-nous avant de renvoyer votre demande.',
          )
          return
        }
        if (onSaved === undefined) {
          onDone(sent)
        } else {
          toast('Votre demande a bien été enregistrée.')
          try {
            await onSaved(saved)
          } catch {
            toast.error(
              'La demande a été enregistrée. Actualisez la liste pour la voir.',
            )
          }
        }
      } finally {
        saving.current = false
      }
    },
    // Submit checks every shown question. One that fails goes back to its step.
    onSubmitInvalid: ({ value, formApi }) => {
      const failing = (key: keyof DemandeClientFormValues) =>
        SHOWN[key](value) && (formApi.getFieldMeta(key)?.errors.length ?? 0) > 0
      const target = STEPS.findIndex(
        (candidate) => candidate.shown(value) && candidate.keys.some(failing),
      )
      const first = STEPS[target]?.keys.find(failing)
      // Only a field taken from the link is on no step.
      if (first === undefined) {
        setErrorMsg(
          'Ce lien contient une option qui n’est plus disponible. Rouvrez le formulaire depuis le site.',
        )
        return
      }
      formApi.setFieldMeta(first, (prev) => ({ ...prev, isTouched: true }))
      showStep(target, first)
    },
  })
  useEffect(() => {
    let active = true
    void loadChoicesFn()
      .then((next) => {
        if (!active) return
        Object.assign(CHOICES, next)
        setReady(true)
      })
      .catch(() => {
        if (active) setChoicesUnavailable(true)
      })
    return () => {
      active = false
    }
  }, [loadChoicesFn, choicesAttempt])
  if (choicesUnavailable) {
    return (
      <div className="space-y-3">
        <p role="alert">Impossible de charger les options du formulaire.</p>
        <Button
          type="button"
          onClick={() => {
            setChoicesUnavailable(false)
            setChoicesAttempt((attempt) => attempt + 1)
          }}
        >
          Réessayer
        </Button>
      </div>
    )
  }
  if (!ready) return <Skeleton className="h-48" aria-busy />

  /** Continue checks only the shown questions of this step, and stays on the first that fails. */
  async function continueStep() {
    const values = form.state.values
    const keys = STEPS[step]?.keys.filter((key) => SHOWN[key](values)) ?? []
    for (const key of keys)
      form.setFieldMeta(key, (prev) => ({ ...prev, isTouched: true }))
    await form.validate('submit')
    const failed = keys.find(
      (key) => (form.getFieldMeta(key)?.errors.length ?? 0) > 0,
    )
    if (failed === undefined) showStep(nextShown(step, 1, values))
    else document.getElementById(`form-${failed}`)?.focus()
  }

  async function submitForm() {
    // A question hidden since it was last checked keeps that error until the next full check, and
    // handleSubmit reads the errors it finds before checking again.
    await form.validate('submit')
    await form.handleSubmit()
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        void (nextShown(step, 1, form.state.values) === step
          ? submitForm()
          : continueStep())
      }}
    >
      <form.Subscribe
        selector={(formState) =>
          [formState.values, formState.isSubmitting] as const
        }
      >
        {([values, submitting]) => {
          const current = STEPS[step] ?? STEPS[0]
          const shownSteps = STEPS.flatMap((candidate, index) =>
            candidate.shown(values) ? [index] : [],
          )
          const position = shownSteps.indexOf(step) + 1
          const last = nextShown(step, 1, values) === step
          return (
            <fieldset disabled={submitting} className="space-y-6">
              <div hidden aria-hidden="true">
                <label htmlFor="form-fax-contact">Laissez ce champ vide</label>
                <input
                  ref={faxContact}
                  id="form-fax-contact"
                  name="fax_contact"
                  autoComplete="off"
                  tabIndex={-1}
                />
              </div>
              <div ref={top} className="scroll-mt-4 space-y-2">
                <p className="text-sm text-muted-foreground">
                  Étape {position} sur {shownSteps.length}
                </p>
                <Progress
                  aria-label="Progression de la demande"
                  value={(position / shownSteps.length) * 100}
                />
              </div>
              {/* Keyed by step, so each step slides in from the side the visitor moves toward. */}
              <div
                key={step}
                className={`space-y-6 motion-safe:animate-in motion-safe:fade-in ${back ? 'motion-safe:slide-in-from-left-4' : 'motion-safe:slide-in-from-right-4'}`}
              >
                <FieldSet>
                  <FieldLegend>{current.title(values)}</FieldLegend>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Les champs signalés par * sont obligatoires.
                  </p>
                  {current.description(values) === '' ? null : (
                    <FieldDescription>
                      {current.description(values)}
                    </FieldDescription>
                  )}
                  <FieldGroup className="motion-safe:**:data-[slot=field-error]:animate-in motion-safe:**:data-[slot=field-error]:fade-in">
                    {step === 0 ? (
                      <>
                        <form.Field name="type">
                          {(field) => {
                            const invalid =
                              field.state.meta.isTouched &&
                              !field.state.meta.isValid
                            return (
                              <Field data-invalid={invalid}>
                                <FieldLabel id="form-type-label">
                                  Quel type de demande ?{' '}
                                  <span
                                    className="text-primary"
                                    aria-hidden="true"
                                  >
                                    *
                                  </span>
                                </FieldLabel>
                                <RadioGroup
                                  id="form-type"
                                  tabIndex={-1}
                                  aria-labelledby="form-type-label"
                                  aria-invalid={invalid}
                                  onBlur={(event) => {
                                    if (
                                      !event.currentTarget.contains(
                                        event.relatedTarget,
                                      )
                                    )
                                      field.handleBlur()
                                  }}
                                  value={field.state.value}
                                  onValueChange={(next) =>
                                    field.handleChange(
                                      typeof next === 'string' ? next : '',
                                    )
                                  }
                                >
                                  {(CHOICES.type ?? []).map((choice) => (
                                    <FieldLabel key={choice.id}>
                                      <Field orientation="horizontal">
                                        <RadioGroupItem value={choice.id} />
                                        <FieldContent>
                                          <FieldTitle>
                                            {choice.label}
                                          </FieldTitle>
                                        </FieldContent>
                                      </Field>
                                    </FieldLabel>
                                  ))}
                                </RadioGroup>
                                {field.state.value === '' ? null : (
                                  <div>
                                    <Button
                                      type="button"
                                      variant="link"
                                      size="sm"
                                      className="h-auto p-0"
                                      onClick={() => field.handleChange('')}
                                    >
                                      Effacer
                                    </Button>
                                  </div>
                                )}
                                {invalid ? (
                                  <FieldError
                                    errors={field.state.meta.errors}
                                  />
                                ) : null}
                              </Field>
                            )
                          }}
                        </form.Field>
                      </>
                    ) : null}
                    {step === 1 ? (
                      <>
                        <form.Field name="nom">
                          {(field) => {
                            const invalid =
                              field.state.meta.isTouched &&
                              !field.state.meta.isValid
                            return (
                              <Field data-invalid={invalid}>
                                <FieldLabel htmlFor="form-nom">
                                  Votre nom{' '}
                                  <span
                                    className="text-primary"
                                    aria-hidden="true"
                                  >
                                    *
                                  </span>
                                </FieldLabel>
                                <Input
                                  type="text"
                                  id="form-nom"
                                  placeholder="Ex. Camille Martin"
                                  value={field.state.value}
                                  onBlur={field.handleBlur}
                                  aria-invalid={invalid}
                                  onChange={(event) =>
                                    field.handleChange(event.target.value)
                                  }
                                />
                                {invalid ? (
                                  <FieldError
                                    errors={field.state.meta.errors}
                                  />
                                ) : null}
                              </Field>
                            )
                          }}
                        </form.Field>
                        <form.Field name="email">
                          {(field) => {
                            const invalid =
                              field.state.meta.isTouched &&
                              !field.state.meta.isValid
                            return (
                              <Field data-invalid={invalid}>
                                <FieldLabel htmlFor="form-email">
                                  Votre adresse email{' '}
                                  <span
                                    className="text-primary"
                                    aria-hidden="true"
                                  >
                                    *
                                  </span>
                                </FieldLabel>
                                <Input
                                  type="email"
                                  id="form-email"
                                  value={field.state.value}
                                  onBlur={field.handleBlur}
                                  aria-invalid={invalid}
                                  placeholder="Ex. camille@entreprise.fr"
                                  onChange={(event) =>
                                    field.handleChange(event.target.value)
                                  }
                                />
                                {invalid ? (
                                  <FieldError
                                    errors={field.state.meta.errors}
                                  />
                                ) : null}
                              </Field>
                            )
                          }}
                        </form.Field>
                        <form.Field name="entreprise">
                          {(field) => {
                            const invalid =
                              field.state.meta.isTouched &&
                              !field.state.meta.isValid
                            return (
                              <Field data-invalid={invalid}>
                                <FieldLabel htmlFor="form-entreprise">
                                  Votre entreprise (facultatif)
                                </FieldLabel>
                                <Input
                                  type="text"
                                  id="form-entreprise"
                                  placeholder="Ex. Atelier Martin (facultatif)"
                                  value={field.state.value}
                                  onBlur={field.handleBlur}
                                  aria-invalid={invalid}
                                  onChange={(event) =>
                                    field.handleChange(event.target.value)
                                  }
                                />
                                <p
                                  id="form-message-privacy"
                                  className="text-sm text-muted-foreground"
                                >
                                  Décrivez le besoin sans indiquer de mot de
                                  passe, de coordonnées bancaires ni de données
                                  sensibles.
                                </p>
                                {invalid ? (
                                  <FieldError
                                    errors={field.state.meta.errors}
                                  />
                                ) : null}
                              </Field>
                            )
                          }}
                        </form.Field>
                      </>
                    ) : null}
                    {step === 2 ? (
                      <>
                        {SHOWN.service(values) ? (
                          <form.Field name="service">
                            {(field) => {
                              const invalid =
                                field.state.meta.isTouched &&
                                !field.state.meta.isValid
                              return (
                                <Field data-invalid={invalid}>
                                  <FieldLabel id="form-service-label">
                                    Quel(s) service(s) vous intéressent ?{' '}
                                    <span
                                      className="text-primary"
                                      aria-hidden="true"
                                    >
                                      *
                                    </span>
                                  </FieldLabel>
                                  <RadioGroup
                                    id="form-service"
                                    tabIndex={-1}
                                    aria-labelledby="form-service-label"
                                    aria-invalid={invalid}
                                    onBlur={(event) => {
                                      if (
                                        !event.currentTarget.contains(
                                          event.relatedTarget,
                                        )
                                      )
                                        field.handleBlur()
                                    }}
                                    value={
                                      field.state.value[
                                        field.state.value.length - 1
                                      ] ?? ''
                                    }
                                    onValueChange={(next) =>
                                      field.handleChange(
                                        typeof next === 'string'
                                          ? [
                                              ...new Set([
                                                ...field.state.value,
                                                next,
                                              ]),
                                            ]
                                          : field.state.value,
                                      )
                                    }
                                  >
                                    {(CHOICES.service ?? []).map((choice) => (
                                      <FieldLabel
                                        key={choice.id}
                                        className={`block w-full cursor-pointer rounded-2xl border p-4 transition-all ${field.state.value.includes(choice.id) ? 'border-primary bg-secondary shadow-sm ring-1 ring-primary/20' : 'border-border bg-card hover:border-primary hover:bg-accent'}`}
                                      >
                                        <Field orientation="horizontal">
                                          <input
                                            type="checkbox"
                                            className="size-4 accent-primary"
                                            checked={field.state.value.includes(
                                              choice.id,
                                            )}
                                            onChange={(event) =>
                                              field.handleChange(
                                                event.target.checked
                                                  ? [
                                                      ...field.state.value,
                                                      choice.id,
                                                    ]
                                                  : field.state.value.filter(
                                                      (id) => id !== choice.id,
                                                    ),
                                              )
                                            }
                                            aria-label={choice.label.replace(
                                              /\s*[—–-]\s*\d+\s*€\s*$/,
                                              '',
                                            )}
                                          />
                                          <FieldContent>
                                            <FieldTitle className="flex items-center gap-3">
                                              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
                                                {choice.id ===
                                                'c8432091-9bc8-407c-bdc0-0bf667af94d8' ? (
                                                  <Globe2 className="size-5" />
                                                ) : choice.id ===
                                                  'c7e75ddb-c362-4747-bb36-8c4e64ec658f' ? (
                                                  <Workflow className="size-5" />
                                                ) : (
                                                  <Bot className="size-5" />
                                                )}
                                              </span>
                                              {choice.label.replace(
                                                /\s*[—–-]\s*\d+\s*€\s*$/,
                                                '',
                                              )}
                                            </FieldTitle>
                                            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                              {choice.id ===
                                              'c8432091-9bc8-407c-bdc0-0bf667af94d8'
                                                ? 'Un site moderne pour présenter votre activité et convaincre vos visiteurs.'
                                                : choice.id ===
                                                    'c7e75ddb-c362-4747-bb36-8c4e64ec658f'
                                                  ? 'Reliez vos outils et automatisez vos tâches répétitives.'
                                                  : 'Un assistant intelligent pour renseigner vos clients à tout moment.'}
                                            </p>
                                          </FieldContent>
                                        </Field>
                                      </FieldLabel>
                                    ))}
                                  </RadioGroup>
                                  <p className="mt-3 text-sm text-muted-foreground">
                                    {field.state.value.length === 0
                                      ? 'Choisissez un ou plusieurs services selon votre projet.'
                                      : `${field.state.value.length} service${field.state.value.length > 1 ? 's' : ''} sélectionné${field.state.value.length > 1 ? 's' : ''}. Vous pouvez en choisir plusieurs.`}
                                  </p>
                                  {field.state.value.length === 0 ? null : (
                                    <div>
                                      <Button
                                        type="button"
                                        variant="link"
                                        size="sm"
                                        className="h-auto p-0"
                                        onClick={() => field.handleChange([])}
                                      >
                                        Effacer
                                      </Button>
                                    </div>
                                  )}
                                  {invalid ? (
                                    <FieldError
                                      errors={field.state.meta.errors}
                                    />
                                  ) : null}
                                </Field>
                              )
                            }}
                          </form.Field>
                        ) : null}
                        {SHOWN.budget(values) ? (
                          <form.Field name="budget">
                            {(field) => {
                              const invalid =
                                field.state.meta.isTouched &&
                                !field.state.meta.isValid
                              return (
                                <Field data-invalid={invalid}>
                                  <FieldLabel htmlFor="form-budget">
                                    Votre budget indicatif (€)
                                  </FieldLabel>
                                  <NumberInput
                                    id="form-budget"
                                    placeholder="Ex. 1 500"
                                    value={field.state.value}
                                    onBlur={field.handleBlur}
                                    aria-invalid={invalid}
                                    precision={2}
                                    prefix="€"
                                    onChange={(next) =>
                                      field.handleChange(next)
                                    }
                                  />
                                  {invalid ? (
                                    <FieldError
                                      errors={field.state.meta.errors}
                                    />
                                  ) : null}
                                </Field>
                              )
                            }}
                          </form.Field>
                        ) : null}
                        {SHOWN.delai(values) ? (
                          <form.Field name="delai">
                            {(field) => {
                              const invalid =
                                field.state.meta.isTouched &&
                                !field.state.meta.isValid
                              return (
                                <Field data-invalid={invalid}>
                                  <FieldLabel htmlFor="form-delai">
                                    Quel est votre délai idéal ?
                                  </FieldLabel>
                                  <GuidedDelayInput
                                    type="text"
                                    id="form-delai"
                                    value={field.state.value}
                                    onBlur={field.handleBlur}
                                    aria-invalid={invalid}
                                    onChange={(event) =>
                                      field.handleChange(event.target.value)
                                    }
                                  />
                                  {invalid ? (
                                    <FieldError
                                      errors={field.state.meta.errors}
                                    />
                                  ) : null}
                                </Field>
                              )
                            }}
                          </form.Field>
                        ) : null}
                        <form.Field name="message">
                          {(field) => {
                            const invalid =
                              field.state.meta.isTouched &&
                              !field.state.meta.isValid
                            return (
                              <Field data-invalid={invalid}>
                                <FieldLabel htmlFor="form-message">
                                  Décrivez votre projet{' '}
                                  <span
                                    className="text-primary"
                                    aria-hidden="true"
                                  >
                                    *
                                  </span>
                                </FieldLabel>
                                <Textarea
                                  id="form-message"
                                  maxLength={5000}
                                  aria-describedby="form-message-privacy"
                                  placeholder="Ex. Je souhaite moderniser mon site, automatiser mes prises de rendez-vous et disposer d’un chatbot pour les questions fréquentes."
                                  value={field.state.value}
                                  onBlur={field.handleBlur}
                                  aria-invalid={invalid}
                                  onChange={(event) =>
                                    field.handleChange(event.target.value)
                                  }
                                />
                                {invalid ? (
                                  <FieldError
                                    errors={field.state.meta.errors}
                                  />
                                ) : null}
                              </Field>
                            )
                          }}
                        </form.Field>
                      </>
                    ) : null}
                  </FieldGroup>
                </FieldSet>
              </div>
              <FieldError>{errorMsg}</FieldError>
              {step === 2 ? (
                <section
                  aria-label="Récapitulatif de votre demande"
                  className="rounded-2xl border border-border bg-secondary p-5 shadow-sm sm:p-7"
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                    Avant l'envoi
                  </p>
                  <h3 className="mt-2 font-heading text-2xl font-semibold text-foreground">
                    Récapitulatif de votre demande
                  </h3>
                  <dl className="mt-5 grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="font-medium text-muted-foreground">
                        Type
                      </dt>
                      <dd className="mt-1 font-semibold text-foreground">
                        {(
                          {
                            '04b2ac27-037e-4686-873b-a07e1cd2e95c': 'Devis',
                            'b5edd86d-2e46-437b-89ab-065863891596':
                              'Information',
                            '6c2c0194-a37b-41eb-b748-ddab4482d4fe': 'Commande',
                          } as Record<string, string>
                        )[values.type] ?? 'Non précisé'}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-medium text-muted-foreground">
                        Contact
                      </dt>
                      <dd className="mt-1 font-semibold text-foreground">
                        {values.nom || 'Non renseigné'}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="font-medium text-muted-foreground">
                        Email
                      </dt>
                      <dd className="mt-1 break-all text-foreground">
                        {values.email || 'Non renseigné'}
                      </dd>
                    </div>
                    {values.entreprise ? (
                      <div>
                        <dt className="font-medium text-muted-foreground">
                          Entreprise
                        </dt>
                        <dd className="mt-1 text-foreground">
                          {values.entreprise}
                        </dd>
                      </div>
                    ) : null}
                    {values.service.length > 0 ? (
                      <div>
                        <dt className="font-medium text-muted-foreground">
                          Service
                        </dt>
                        <dd className="mt-1 font-semibold text-primary">
                          {values.service
                            .map(
                              (selectedId) =>
                                (
                                  ({
                                    'c8432091-9bc8-407c-bdc0-0bf667af94d8':
                                      'Site vitrine',
                                    'c7e75ddb-c362-4747-bb36-8c4e64ec658f':
                                      'Automatisation n8n',
                                    'eff19f57-96a1-42f6-9e24-fb3a1a604ce0':
                                      'Chatbot IA',
                                  }) as Record<string, string>
                                )[selectedId] ?? 'Service sélectionné',
                            )
                            .join(', ')}
                        </dd>
                      </div>
                    ) : null}
                    {values.budget !== null ? (
                      <div>
                        <dt className="font-medium text-muted-foreground">
                          Budget indicatif
                        </dt>
                        <dd className="mt-1 text-foreground">
                          {values.budget} €
                        </dd>
                      </div>
                    ) : null}
                    {values.delai ? (
                      <div>
                        <dt className="font-medium text-muted-foreground">
                          Délai souhaité
                        </dt>
                        <dd className="mt-1 text-foreground">{values.delai}</dd>
                      </div>
                    ) : null}
                    {values.message ? (
                      <div className="sm:col-span-2">
                        <dt className="font-medium text-muted-foreground">
                          Message
                        </dt>
                        <dd className="mt-1 whitespace-pre-wrap break-words text-foreground">
                          {values.message}
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                </section>
              ) : null}
              <div className="sticky bottom-0 flex items-center gap-2 bg-background py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-12px_16px_-12px_color-mix(in_oklab,var(--foreground)_15%,transparent)]">
                {position > 1 ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => showStep(nextShown(step, -1, values))}
                  >
                    Retour
                  </Button>
                ) : null}
                <div className="ml-auto flex items-center gap-2">
                  {last ? (
                    <Button type="submit" disabled={submitting}>
                      {submitting ? (
                        <>
                          <Spinner />
                          Envoi en cours…
                        </>
                      ) : (
                        'Envoyer ma demande'
                      )}
                    </Button>
                  ) : (
                    <Button type="submit">Continuer</Button>
                  )}
                </div>
              </div>
            </fieldset>
          )
        }}
      </form.Subscribe>
    </form>
  )
}
