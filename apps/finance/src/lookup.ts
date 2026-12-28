import { z } from 'zod'
import { settings } from './settings'

const { url, state, known, price, low, high, step, near, sure, digits } = settings.lookup

const edge = (band: number) => low * step ** band

const bands = Array.from({ length: Math.ceil(Math.log(high / low) / Math.log(step)) }, (_, band) => band)

const criteria = Object.fromEntries(bands.map((band) => [band, `${Math.round(edge(band))} to ${Math.round(edge(band + 1))} ${settings.currency}`]))

const reply = z.object({
  answers: z.object({
    known: z.object({ noul: z.number().default(0) }),
    price: z.object({ probabilities: z.record(z.string(), z.number()).default({}) }),
  }),
})

export async function lookup(item: string, context: string) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': process.env['PARALLEL']! },
    body: JSON.stringify({
      state: { item, context, ...state },
      questions: { known: { type: 'noul', instructions: known }, price: { type: 'choice', instructions: price, criteria } },
    }),
  })
  const { answers } = reply.parse(await response.json())
  const odds = bands.map((band) => answers.price.probabilities[band] ?? 0)
  const below = (band: number) => odds.slice(0, band).reduce((total, share) => total + share, 0)
  const half = below(bands.length) / 2
  if (answers.known.noul < sure || !half) return { value: null, rough: false }
  const middle = bands.findLast((band) => below(band) < half)!
  const close = below(middle + near + 1) - below(Math.max(middle - near, 0))
  return {
    value: Number(edge(middle + (half - below(middle)) / odds[middle]!).toPrecision(digits)),
    rough: close / half / 2 < sure,
  }
}
