import PQueue from 'p-queue'
import { z } from 'zod'
import type { Holding } from './okx'
import { settings } from './settings'

const queue = new PQueue(settings.zerion.limit)

const network = z.object({ id: z.string(), attributes: z.object({ external_id: z.string() }) })
const position = z.object({
  attributes: z.object({
    value: z.number().nullable(),
    quantity: z.object({ numeric: z.string() }),
    fungible_info: z.object({
      name: z.string(),
      symbol: z.string(),
      implementations: z.array(z.object({ chain_id: z.string(), address: z.string().nullable() })),
    }),
  }),
  relationships: z.object({ chain: z.object({ data: z.object({ id: z.string() }) }) }),
})

export async function beyond(address: string, known: string[]): Promise<Holding[]> {
  const networks = await ask(network, '/chains/')
  const chains = new Map(networks.map(({ id, attributes }) => [id, String(Number(attributes.external_id))]))
  const positions = await ask(position, `/wallets/${address}/positions/?filter[position_types]=wallet`)
  return positions.flatMap(({ attributes: { value, quantity, fungible_info: token }, relationships }) => {
    const { id } = relationships.chain.data
    const chain = chains.get(id)
    if (!chain || known.includes(chain) || !value || value < settings.okx.least) return []
    const contract = token.implementations.find(({ chain_id }) => chain_id === id)?.address ?? ''
    return [{ coin: `${chain}:${contract}`, name: token.name, ticker: token.symbol, held: quantity.numeric, amount: value }]
  })
}

async function ask<T>(shape: z.ZodType<T>, path: string): Promise<T[]> {
  const response = await queue.add(() =>
    fetch(settings.zerion.url + path, { headers: { authorization: `Basic ${btoa(`${process.env['ZERION_API_KEY']}:`)}` } }),
  )
  if (!response.ok) throw new Error(`zerion ${response.status} ${await response.text()}`)
  return z.object({ data: z.array(shape) }).parse(await response.json()).data
}
