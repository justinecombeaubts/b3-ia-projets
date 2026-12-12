import { Fragment, useEffect, useEffectEvent, useRef, useState } from 'react'
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from '#/components/ui/combobox.tsx'
import { Spinner } from '#/components/ui/spinner.tsx'

export type LinkOption = { id: string; label: string }
export type LoadOptions = (query: string, offset: number) => Promise<{ options: LinkOption[]; nextOffset: number | null }>

/**
 * Rows of another table, loaded a page at a time as the list scrolls. With `searchable`, typing asks the
 * server to filter on the row's label. Without it the label cannot be searched (a number, a date), so
 * the list only pages.
 *
 * The value is always an array. A single link is a 0- or 1-element array, which the form maps.
 */
export function LinkedRecordPicker({
  id,
  multiple,
  value,
  onChange,
  onBlur,
  load,
  searchable,
  disabled,
  onOpen,
  className,
  'aria-invalid': invalid,
}: {
  id: string
  multiple: boolean
  value: LinkOption[]
  onChange: (value: LinkOption[]) => void
  onBlur?: () => void
  load: LoadOptions
  searchable: boolean
  disabled?: boolean
  /** With several links, a chip's label opens that record, by its id. */
  onOpen?: (id: string) => void
  className?: string
  'aria-invalid'?: boolean
}) {
  const anchor = useComboboxAnchor()
  const [open, setOpen] = useState(false)
  // null while the input shows the selection (or is empty), a string once the viewer starts typing.
  const [search, setSearch] = useState<string | null>(null)
  const [options, setOptions] = useState<LinkOption[]>([])
  const [nextOffset, setNextOffset] = useState<number | null>(0)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState(false)
  // The query the shown options answer. Until it matches the typed one, a search is on its way.
  const [answered, setAnswered] = useState<string | null>(null)
  // The query a response answers, so a slow earlier response never overwrites a newer one.
  const latest = useRef('')
  // Read at call time, so a caller passing a new `load` each render does not restart the search.
  const loadFirst = useEffectEvent((term: string) => load(term, 0))

  useEffect(() => {
    if (!open) return
    const term = searchable ? (search ?? '').trim() : ''
    latest.current = term
    const timer = setTimeout(() => {
      setLoading(true)
      setLoadError(false)
      loadFirst(term)
        .then(page => {
          if (latest.current !== term) return
          setOptions(page.options)
          setNextOffset(page.nextOffset)
          setAnswered(term)
        })
        .catch(() => {
          if (latest.current !== term) return
          setOptions([])
          setNextOffset(null)
          setLoadError(true)
          setAnswered(term)
        })
        .finally(() => setLoading(false))
    }, 300)
    return () => clearTimeout(timer)
  }, [open, search, searchable])

  function loadMore() {
    if (nextOffset === null || nextOffset === 0 || loading) return
    const term = latest.current
    setLoading(true)
    load(term, nextOffset)
      .then(page => {
        if (latest.current !== term) return
        setOptions(current => [...current, ...page.options.filter(option => !current.some(c => c.id === option.id))])
        setNextOffset(page.nextOffset)
      })
      .catch(() => {
        if (latest.current !== term) return
        setNextOffset(null)
        setLoadError(true)
      })
      .finally(() => setLoading(false))
  }

  // Busy from the first keystroke, not only once the debounced request starts, so "No matches" never flashes.
  const busy = loading || (open && answered !== (searchable ? (search ?? '').trim() : ''))

  // Not actively typing: show the selected label (single) or nothing (chips show the selection instead).
  const inputText = search ?? (multiple ? '' : (value[0]?.label ?? ''))

  const shared = {
    items: options,
    open,
    onOpenChange: (next: boolean) => {
      setOpen(next)
      // Opening or closing always drops a stale typed term, back to the selection/empty text.
      setSearch(null)
      if (!next) onBlur?.()
    },
    disabled,
    // The server filters; the combobox must not filter again on the label.
    filter: null,
    itemToStringLabel: (option: LinkOption) => option.label,
    isItemEqualToValue: (a: LinkOption, b: LinkOption) => a.id === b.id,
    inputValue: searchable ? inputText : undefined,
    onInputValueChange: searchable
      ? (next: string, details: { reason: string }) => {
          // Base UI also fires this to echo a pick's label back into the input; only typing is a search.
          if (details.reason === 'input-change' || details.reason === 'input-paste') setSearch(next)
        }
      : undefined,
  }

  const list = (
    <ComboboxContent anchor={multiple ? anchor : undefined}>
      <ComboboxEmpty>
        {busy ? (
          <span className="flex items-center gap-2">
            <Spinner />
            Loading…
          </span>
        ) : loadError ? (
          'Could not load options'
        ) : (
          'No matches'
        )}
      </ComboboxEmpty>
      <ComboboxList
        onScroll={event => {
          const el = event.currentTarget
          if (el.scrollTop + el.clientHeight >= el.scrollHeight - 24) loadMore()
        }}
      >
        {(option: LinkOption) => (
          <ComboboxItem key={option.id} value={option}>
            {option.label === '' ? 'Untitled' : option.label}
          </ComboboxItem>
        )}
      </ComboboxList>
      {busy && options.length > 0 ? (
        <div className="flex items-center gap-2 px-2 py-1.5 text-xs text-muted-foreground">
          <Spinner className="size-3.5" />
          Loading…
        </div>
      ) : null}
      {loadError && options.length > 0 ? <p className="px-2 py-1 text-xs text-destructive">Could not load options</p> : null}
    </ComboboxContent>
  )

  if (multiple) {
    return (
      <Combobox
        multiple
        {...shared}
        value={value}
        onValueChange={(next: LinkOption[]) => {
          // A pick commits base-ui's own input text; drop our typed term too. A chip removal doesn't
          // touch the input, so keep the term the viewer is still filtering by.
          if (next.length > value.length) setSearch(null)
          onChange(next)
        }}
      >
        {/* Both modes put the name on a wrapper, so `[data-kit=linked-record-picker] > *` reaches the box in either. */}
        <div data-kit="linked-record-picker" className={className}>
          <ComboboxChips ref={anchor} aria-invalid={invalid}>
            <ComboboxValue>
              {(chosen: LinkOption[]) => (
                <Fragment>
                  {chosen.map(option => {
                    const label = option.label === '' ? 'Untitled' : option.label
                    return (
                      <ComboboxChip key={option.id} className="max-w-full">
                        {onOpen ? (
                          // A button, so the box does not open its list on the press. It stays clickable while the
                          // picker is disabled, as a record opens read-only.
                          <button
                            type="button"
                            aria-label={`Open ${label}`}
                            className="pointer-events-auto truncate underline-offset-4 hover:underline"
                            onClick={() => onOpen(option.id)}
                          >
                            {label}
                          </button>
                        ) : (
                          <span className="truncate">{label}</span>
                        )}
                      </ComboboxChip>
                    )
                  })}
                  <ComboboxChipsInput id={id} readOnly={!searchable} placeholder={chosen.length === 0 ? 'Choose…' : undefined} />
                </Fragment>
              )}
            </ComboboxValue>
          </ComboboxChips>
        </div>
        {list}
      </Combobox>
    )
  }

  return (
    <Combobox
      {...shared}
      value={value[0] ?? null}
      onValueChange={(next: LinkOption | null) => {
        // A pick (or a clear) also commits base-ui's own input text; drop our typed term too.
        setSearch(null)
        onChange(next === null ? [] : [next])
      }}
    >
      {/* ComboboxInput gives its extra props to the input inside its box, so the name sits on a wrapper. */}
      <div data-kit="linked-record-picker" className={className}>
        <ComboboxInput id={id} aria-invalid={invalid} readOnly={!searchable} placeholder="Choose…" showClear />
      </div>
      {list}
    </Combobox>
  )
}
