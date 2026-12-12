import { joinDuration, splitDuration } from './field-values.ts'
import type { DurationUnit } from './field-values.ts'
import { cn } from '#/lib/utils.ts'

const UNIT_NAMES: Record<DurationUnit, string> = { d: 'days', h: 'hours', m: 'minutes', s: 'seconds', ms: 'milliseconds' }

/**
 * A duration as one box holding a small number field per unit the field shows: `1 h 30 m`. The value is
 * milliseconds, as the datasource stores it, and null when every field is empty. A unit typed past the
 * next one up carries over, so 90 minutes reads back as 1 h 30 m.
 */
export function DurationInput({
  id,
  value,
  onChange,
  onBlur,
  units,
  disabled,
  className,
  'aria-invalid': invalid,
}: {
  id: string
  value: number | null
  onChange: (value: number | null) => void
  onBlur?: () => void
  units: ReadonlyArray<DurationUnit>
  disabled?: boolean
  className?: string
  'aria-invalid'?: boolean
}) {
  const parts = splitDuration(value, units)
  return (
    <div
      data-kit="duration-input"
      role="group"
      data-disabled={disabled === true ? '' : undefined}
      className={cn(
        'flex h-8 items-center gap-3 rounded-lg border border-input bg-transparent px-2.5 text-base transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 has-[[aria-invalid=true]]:border-destructive has-[[aria-invalid=true]]:ring-3 has-[[aria-invalid=true]]:ring-destructive/20 data-disabled:opacity-50 md:text-sm dark:bg-input/30',
        className,
      )}
      // Only when focus leaves the whole box, not when it moves between units.
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) onBlur?.()
      }}
    >
      {units.map((unit, index) => {
        const inputId = index === 0 ? id : `${id}-${unit}`
        const shown = value === null ? '' : String(parts[unit])
        return (
          <span key={unit} className="flex items-baseline gap-0.5">
            <input
              id={inputId}
              inputMode="numeric"
              placeholder="0"
              disabled={disabled}
              aria-invalid={invalid}
              value={shown}
              // As wide as what it holds, so the units sit close to their numbers.
              style={{ width: `${Math.max(shown.length, 1) + 0.5}ch` }}
              className="bg-transparent text-right tabular-nums outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
              onChange={event => {
                const typed = event.target.value
                // Whole numbers only: "1.5" or "1:30" would otherwise read as 15 or 130.
                if (!/^\d*$/.test(typed)) return
                const next = { ...parts, [unit]: Number(typed) }
                const allEmpty = typed === '' && units.every(other => other === unit || parts[other] === 0)
                onChange(allEmpty ? null : joinDuration(next))
              }}
            />
            <label htmlFor={inputId} className="text-muted-foreground">
              <span aria-hidden>{unit}</span>
              <span className="sr-only">{UNIT_NAMES[unit]}</span>
            </label>
          </span>
        )
      })}
    </div>
  )
}
