import { useAccounts, useCharges, useTargets, useTerms } from './client'
import { move, today } from './dates'
import { bunch, sum, type Charge } from './flows'
import { settings } from './settings'

const { posted, fee, portal, direct, airline, cash, parts } = settings.perks

export type Card = ReturnType<typeof useCards>[number]
export type Credit = Card['credits'][number]
type Terms = NonNullable<ReturnType<typeof useTerms>['data']>[number]
type Benefit = Terms['benefits'][number]

const words = ({ memo, name }: Charge) => (memo ?? name).toLowerCase()

const pays = ({ matchKeywords, descriptorExamples }: Benefit, row: Charge) =>
  row.amount < 0 &&
  (descriptorExamples.some((text) => text.toLowerCase() === words(row)) || (posted.test(words(row)) && matchKeywords.some((word) => words(row).includes(word))))

export const useHeld = () => useAccounts().data?.filter(({ type, connection }) => type === settings.pair.card && connection)

export function useCards() {
  const now = today()
  const charges = useCharges(move(now, -12, 'month'), now).data
  const terms = useTerms().data
  const targets = useTargets().data
  const cards = useHeld()
  if (!charges || !terms || !targets || !cards) return []
  const since = targets.since ?? now
  return cards.map((asset) => {
    const rows = charges.filter(({ mask, account }) => mask === asset.mask && account === asset.name)
    const found = terms.find(({ id }) => id === asset.id)
    const benefits = (found?.benefits ?? []).filter(({ endDate }) => !endDate || endDate >= now)
    const seen = benefits.filter(({ matchKeywords, frequency }) => matchKeywords.length > 0 && parts[frequency])
    const given = Map.groupBy(rows, (row) => seen.find((benefit) => pays(benefit, row)))
    const paid = rows.find((row) => fee.test(words(row)))?.day
    const credits = seen.map((benefit) => credit(benefit, given.get(benefit) ?? [], { now, since, paid }))
    const spent = (given.get(undefined) ?? []).filter((row) => row.counted && !fee.test(words(row)))
    return {
      ...asset,
      terms: found,
      credits,
      others: benefits.filter((benefit) => !seen.includes(benefit)),
      back: sum(credits.map(({ back }) => ({ amount: back }))),
      due: paid && move(paid, 12, 'month'),
      since,
      spent,
    }
  })
}

function credit(benefit: Benefit, rows: Charge[], { now, since, paid }: { now: string; since: string; paid: string | undefined }) {
  const count = parts[benefit.frequency]!
  const value = benefit.value ?? 0
  const yearly = benefit.alignment === 'anniversary'
  const start = yearly ? (paid ?? move(now, -12, 'month')) : `${now.slice(0, 4)}-01-01`
  const periods = Array.from({ length: count }, (_, index) => {
    const from = move(start, (index * 12) / count, 'month')
    const to = move(move(start, ((index + 1) * 12) / count, 'month'), -1, 'day')
    const got = Math.abs(sum(rows.filter(({ day }) => day >= from && day <= to)))
    const state = from > now ? 'ahead' : to >= now ? 'now' : got > 0 ? 'used' : from < since ? 'unknown' : 'missed'
    return { from, to, got, share: Math.min(got / value, 1), state } as const
  })
  const current = periods.find(({ state }) => state === 'now') ?? periods.at(-1)!
  const left = Math.max(value - current.got, 0)
  return {
    name: named(benefit.name),
    value,
    often: benefit.frequency,
    periods,
    until: current.to,
    left,
    unsure: left > 0 && (current.from < since || (yearly && !paid)),
    back: sum(periods.map(({ got }) => ({ amount: got }))),
  }
}

export const named = (name: string) => name.charAt(0).toUpperCase() + name.slice(1).replace(/ credit$/i, '')

const rates = ({ terms }: Card) => (terms?.earn?.rates ?? []).filter(({ channel }) => channel !== portal)

const own = ({ category, channel }: ReturnType<typeof rates>[number]) => category === 'brand' || (channel === direct.channel && !direct.open.includes(category))

function branded(card: Card, store: string) {
  const name = store.split(/\W+/).filter((word) => !airline.includes(word))
  return rates(card).filter((rate) => own(rate) && name.every((word) => rate.merchants.split(/\W+/).includes(word)))
}

function earned(card: Card, group: string, stores: string[]) {
  if (!card.terms?.earn) return
  const { unit, baseRate } = card.terms.earn
  const open = rates(card).filter((rate) => !own(rate))
  const [mine] = (settings.uses.find(({ name }) => name === group)?.earns ?? []).flatMap((earn) => open.filter(({ category }) => category === earn).toSorted((a, b) => a.rate - b.rate).slice(0, 1))
  const rate = Math.max(baseRate, mine?.rate ?? 0, ...(stores.length === 1 ? branded(card, stores[0]!).map(({ rate }) => rate) : []))
  return unit === cash ? `${rate}% cash back` : `${rate} ${rate === 1 ? unit.slice(0, -1) : unit} a dollar`
}

export const uses = (card: Card) =>
  bunch(card.spent, ({ name, kind, category }) => settings.uses.find(({ of }) => of.includes(kind) || of.includes(category))?.name ?? (branded(card, name).length ? name : settings.rest))
    .filter(({ amount }) => amount)
    .map(({ key: name, rows, amount }) => ({ name, amount, earns: earned(card, name, [...new Set(rows.map(({ name }) => name))]) }))
