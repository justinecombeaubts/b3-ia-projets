/** Removes displayed service prices, without changing Softr choice ids or stored values. */
export function withoutServicePrices(label: string): string {
  return label.replace(/\s*[—–-]\s*\d[\d\s.,]*€/g, '').trim()
}

export function optionsWithoutServicePrices<T extends { label: string }>(
  options: readonly T[],
): T[] {
  return options.map((option) => ({
    ...option,
    label: withoutServicePrices(option.label),
  }))
}
