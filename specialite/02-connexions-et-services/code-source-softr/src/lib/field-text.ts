/**
 * The text a field value reads as. A SELECT and a linked record answer with their own `{ id, label }`
 * object, and a multi-value field with a list of them, so handing the value straight to a string is what
 * writes `[object Object]` onto the page.
 *
 * It takes `unknown` because that is what a record's fields are: a loader's rows and a read a page makes
 * itself both hand over values the schema alone describes.
 */
export function fieldText(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (Array.isArray(value))
    return value
      .map(fieldText)
      .filter((text) => text !== '')
      .join(', ')
  if (typeof value === 'object') {
    return 'label' in value && value.label !== null && value.label !== undefined
      ? String(value.label)
      : ''
  }
  return String(value)
}
