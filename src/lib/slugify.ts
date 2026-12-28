import { customAlphabet } from 'nanoid'

const nanoid = customAlphabet('abcdefghijklmnopqrstuvwxyz0123456789', 6)
// Unicode combining diacritical marks block (U+0300-U+036F) -- what NFD
// normalization splits accented Vietnamese letters into.
const COMBINING_DIACRITICS = new RegExp('[̀-ͯ]', 'g')

/** Strips Vietnamese diacritics and non-alphanumerics, then appends a short
 * random suffix so two deals with the same title don't collide on the
 * unique slug column. */
export function slugify(title: string): string {
  const base = title
    .normalize('NFD')
    .replace(COMBINING_DIACRITICS, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return `${base}-${nanoid()}`
}
