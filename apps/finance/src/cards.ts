import list from './cards.json'
import { settings } from './settings'

const words = (text: string) =>
  [...new Set(text.replace(/(?<=[a-z])SM\b|[®™℠]/g, '').toLowerCase().match(/[a-z0-9]+/g))]
    .filter((word) => !settings.common.includes(word))
    .toSorted()
    .join(' ')

const known = new Map(
  list.cards
    .toReversed()
    .map(({ bank, name, picture }) => [words(`${bank} ${name}`), picture] as const)
    .filter(([key]) => !list.cards.some(({ bank }) => words(bank) === key)),
)

export const pictures = list.cards.map(({ picture }) => picture)

export const match = (bank: string | null | undefined, name: string) => known.get(words(`${bank} ${name}`))
