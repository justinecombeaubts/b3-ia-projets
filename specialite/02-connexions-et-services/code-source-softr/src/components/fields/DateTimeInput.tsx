import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { FormattedDate, formatDate, useFormatting } from '@softr/sdk'
import { CalendarIcon } from 'lucide-react'
import { Button } from '#/components/ui/button.tsx'
import { Calendar } from '#/components/ui/calendar.tsx'
import { Popover, PopoverContent, PopoverTrigger } from '#/components/ui/popover.tsx'
import { cn } from '#/lib/utils.ts'
import { fromZoned, zonedParts } from './field-values.ts'

/**
 * A date and time, picked in `timeZone` and stored as a UTC instant. The popover shows a calendar
 * beside a scrolling list of times, `minuteStep` apart, in the app's 12- or 24-hour form. The zone
 * name sits in the popover, not on the closed input. With no `timeZone`, it uses the visitor's.
 */
export function DateTimeInput({
  id,
  value,
  onChange,
  onBlur,
  timeZone: namedZone,
  minuteStep = 5,
  disabled,
  className,
  'aria-invalid': invalid,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  timeZone?: string
  minuteStep?: number
  disabled?: boolean
  className?: string
  'aria-invalid'?: boolean
}) {
  const [open, setOpen] = useState(false)
  const formatting = useFormatting()
  // On a first visit the server does not know the visitor's zone, so it reads in UTC until hydration.
  const timeZone = namedZone ?? formatting.timeZone ?? 'UTC'
  const parts = value === '' ? null : zonedParts(value, timeZone)
  const times = Array.from({ length: (24 * 60) / minuteStep }, (_, index) => {
    const minutes = index * minuteStep
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    const hh = String(hours).padStart(2, '0')
    const mm = String(mins).padStart(2, '0')
    return { value: `${hh}:${mm}`, label: formatDate(Date.UTC(2000, 0, 1, hours, mins), formatting, { parts: { hour: 'numeric', minute: '2-digit' }, timeZone: 'UTC' }) }
  })

  function pick(date: string, time: string) {
    onChange(fromZoned(date, time, timeZone))
  }

  return (
    <Popover
      open={open}
      onOpenChange={next => {
        setOpen(next)
        if (!next) onBlur?.()
      }}
    >
      <PopoverTrigger
        render={
          <Button data-kit="date-time-input" id={id} variant="outline" disabled={disabled} aria-invalid={invalid} className={cn('w-full justify-start font-normal', className)} />
        }
      >
        <CalendarIcon className="size-4" />
        {parts === null ? (
          <span className="text-muted-foreground">Pick a date and time</span>
        ) : (
          // One span, so the trigger's gap does not split the date from its time.
          <span>
            <FormattedDate value={parts.date} dateStyle="medium" />,{' '}
            <FormattedDate value={`2000-01-01T${parts.time}:00Z`} parts={{ hour: 'numeric', minute: '2-digit' }} timeZone="UTC" />
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <div className="flex">
          <Calendar
            mode="single"
            selected={parts === null ? undefined : parseISO(parts.date)}
            onSelect={day => {
              if (day === undefined) return
              pick(format(day, 'yyyy-MM-dd'), parts?.time ?? '09:00')
            }}
          />
          <div className="flex w-28 flex-col border-l">
            <div className="max-h-72 overflow-y-auto p-1">
              {times.map(time => (
                <button
                  key={time.value}
                  type="button"
                  className={cn(
                    'w-full rounded-sm px-2 py-1 text-left text-sm hover:bg-muted',
                    parts?.time === time.value && 'bg-primary text-primary-foreground hover:bg-primary',
                  )}
                  onClick={() => pick(parts?.date ?? format(new Date(), 'yyyy-MM-dd'), time.value)}
                >
                  {time.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        {/* Under both columns, so the zone name has the popover's width and never wraps. */}
        <div className="flex items-center justify-between gap-2 border-t px-3 py-2 text-xs whitespace-nowrap text-muted-foreground">
          <span className="truncate">{timeZone.replace(/_/g, ' ')}</span>
          {parts === null ? null : (
            <button type="button" className="font-medium text-foreground hover:underline" onClick={() => onChange('')}>
              Clear
            </button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
