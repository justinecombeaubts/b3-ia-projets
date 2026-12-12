import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { CalendarIcon } from 'lucide-react'
import { Button } from '#/components/ui/button.tsx'
import { Calendar } from '#/components/ui/calendar.tsx'
import { Popover, PopoverContent, PopoverTrigger } from '#/components/ui/popover.tsx'
import { cn } from '#/lib/utils.ts'

/** A calendar date with no time. The value is 'yyyy-MM-dd', or '' when empty. */
export function DateInput({
  id,
  value,
  onChange,
  onBlur,
  disabled,
  className,
  'aria-invalid': invalid,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  disabled?: boolean
  className?: string
  'aria-invalid'?: boolean
}) {
  const [open, setOpen] = useState(false)
  const selected = value === '' ? undefined : parseISO(value)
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
          <Button data-kit="date-input" id={id} variant="outline" disabled={disabled} aria-invalid={invalid} className={cn('w-full justify-start font-normal', className)} />
        }
      >
        <CalendarIcon className="size-4" />
        {selected === undefined ? <span className="text-muted-foreground">Pick a date</span> : format(selected, 'PP')}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selected}
          onSelect={day => {
            onChange(day === undefined ? '' : format(day, 'yyyy-MM-dd'))
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
