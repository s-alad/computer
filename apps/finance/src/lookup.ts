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

export async function lookup(item: string) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': process.env['PARALLEL']! },
    body: JSON.stringify({
      state: { item, ...state },
      questions: { known: { type: 'noul', instructions: known }, price: { type: 'choice', instructions: price, criteria } },
    }),
  })
  const { answers } = reply.parse(await response.json())
  const odds = bands.map((band) => answers.price.probabilities[band] ?? 0)
  const best = odds.indexOf(Math.max(...odds))
  const close = bands.filter((band) => Math.abs(band - best) <= near)
  const share = close.reduce((total, band) => total + odds[band]!, 0)
  const middle = close.reduce((total, band) => total + odds[band]! * (band + 0.5), 0) / share
  return Math.min(answers.known.noul, share) < sure ? null : Number(edge(middle).toPrecision(digits))
}
