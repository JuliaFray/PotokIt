/** Formats a date value with the Russian locale's medium date style. */
export function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' }).format(new Date(value));
}
