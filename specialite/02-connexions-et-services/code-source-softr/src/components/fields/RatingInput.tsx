import { useRef, useState } from 'react'
import { Star } from 'lucide-react'
import { cn } from '#/lib/utils.ts'

/**
 * Stars from 1 to `max`. Clicking the current value clears it. Hovering a star previews that score.
 * Like a radio group, one star takes the Tab stop, and the arrow keys change the score.
 */
export function RatingInput({
  id,
  value,
  onChange,
  onBlur,
  max,
  disabled,
  className,
  'aria-invalid': invalid,
}: {
  id: string
  value: number | null
  onChange: (value: number | null) => void
  onBlur?: () => void
  max: number
  disabled?: boolean
  className?: string
  'aria-invalid'?: boolean
}) {
  const [hovered, setHovered] = useState<number | null>(null)
  const stars = useRef<Array<HTMLButtonElement | null>>([])
  const shown = hovered ?? value

  function step(by: number) {
    const next = Math.min(max, Math.max(1, (value ?? 0) + by))
    onChange(next)
    stars.current[next - 1]?.focus()
  }

  return (
    <div
      data-kit="rating-input"
      id={id}
      role="radiogroup"
      aria-invalid={invalid}
      className={cn('flex gap-1', className)}
      onBlur={onBlur}
      onMouseLeave={() => setHovered(null)}
      onKeyDown={event => {
        if (disabled) return
        const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key]
        if (by === undefined) return
        event.preventDefault()
        step(by)
      }}
    >
      {Array.from({ length: max }, (_, index) => index + 1).map(star => (
        <button
          key={star}
          ref={button => {
            stars.current[star - 1] = button
          }}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} of ${max}`}
          tabIndex={star === (value ?? 1) ? 0 : -1}
          disabled={disabled}
          className="rounded-sm p-0.5 text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
          onMouseEnter={() => {
            if (!disabled) setHovered(star)
          }}
          onClick={() => onChange(value === star ? null : star)}
        >
          <Star
            className={cn(
              'size-5',
              shown !== null && star <= shown && 'fill-primary text-primary',
              // A preview past the saved score is outlined, not filled, so it reads as not yet picked.
              hovered !== null && star <= hovered && (value === null || star > value) && 'fill-none text-primary',
            )}
          />
        </button>
      ))}
    </div>
  )
}
