import { Input } from '#/components/ui/input.tsx'

/** A time of day with no date. The value is 'HH:mm:ss', or null when empty. */
export function TimeInput({
  id,
  value,
  onChange,
  onBlur,
  disabled,
  className,
  'aria-invalid': invalid,
}: {
  id: string
  value: string | null
  onChange: (value: string | null) => void
  onBlur?: () => void
  disabled?: boolean
  className?: string
  'aria-invalid'?: boolean
}) {
  // Seconds only show in the picker, and in the value, when the stored time actually has them.
  const hasSeconds = value !== null && !value.endsWith(':00')
  return (
    <Input
      data-kit="time-input"
      className={className}
      id={id}
      type="time"
      step={hasSeconds ? 1 : undefined}
      value={value === null ? '' : hasSeconds ? value : value.slice(0, 5)}
      disabled={disabled}
      aria-invalid={invalid}
      onChange={event => {
        const next = event.target.value
        onChange(next === '' ? null : next.length === 5 ? `${next}:00` : next)
      }}
      onBlur={onBlur}
    />
  )
}
