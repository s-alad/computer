import { z } from 'zod'
import { settings } from './settings'

const { url, state, known, price, made, maker, low, high, step, near, sure, likely, digits } = settings.lookup

const edge = (band: number) => low * step ** band

const bands = Array.from({ length: Math.ceil(Math.log(high / low) / Math.log(step)) }, (_, band) => band)

const criteria = Object.fromEntries(bands.map((band) => [band, `${Math.round(edge(band))} to ${Math.round(edge(band + 1))} ${settings.currency}`]))

const chance = z.object({ noul: z.number().default(0) })

const decided = z.object({
  answers: z.object({
    known: chance,
    made: chance,
    price: z.object({ probabilities: z.record(z.string(), z.number()).default({}) }),
  }),
})

const searched = z.object({ results: z.array(z.object({ url: z.url() })).default([]) })

const ask = async (path: string, body: object) => {
  const response = await fetch(`${url}/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': process.env['PARALLEL']! },
    body: JSON.stringify(body),
  })
  return response.json()
}

export async function lookup(item: string, context: string) {
  const [decision, search] = await Promise.all([
    ask('decisions', {
      state: { item, context, ...state },
      questions: {
        known: { type: 'noul', instructions: known },
        made: { type: 'noul', instructions: made },
        price: { type: 'choice', instructions: price, criteria },
      },
    }),
    ask('search', { objective: `${maker} ${item}`, search_queries: [`${item} ${maker}`], mode: 'turbo' }),
  ])
  const { answers } = decided.parse(decision)
  const [home] = searched.parse(search).results
  const odds = bands.map((band) => answers.price.probabilities[band] ?? 0)
  const below = (band: number) => odds.slice(0, band).reduce((total, share) => total + share, 0)
  const half = below(bands.length) / 2
  if (answers.known.noul < sure || !half) return { value: null, rough: false, site: null }
  const middle = bands.findLast((band) => below(band) < half)!
  const close = below(middle + near + 1) - below(Math.max(middle - near, 0))
  return {
    value: Number(edge(middle + (half - below(middle)) / odds[middle]!).toPrecision(digits)),
    rough: close / half / 2 < sure,
    site: home && answers.made.noul > likely ? new URL(home.url).hostname : null,
  }
}
