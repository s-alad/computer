import PQueue from 'p-queue'
import { z } from 'zod'
import type { Holding } from './okx'
import { settings } from './settings'

type Network = { chainIndex: string; name: string }

const queue = new PQueue(settings.zerion.limit)

const network = z.object({ id: z.string(), attributes: z.object({ external_id: z.string(), name: z.string() }) })
const token = z.object({
  name: z.string(),
  symbol: z.string(),
  icon: z.object({ url: z.string().nullable() }).nullish(),
  implementations: z.array(z.object({ chain_id: z.string(), address: z.string().nullable() })),
})
const listing = z.object({ attributes: token })
const position = z.object({
  attributes: z.object({ value: z.number().nullable(), quantity: z.object({ numeric: z.string() }), fungible_info: token }),
  relationships: z.object({ chain: z.object({ data: z.object({ id: z.string() }) }) }),
})

export async function positions(address: string, networks: Network[]): Promise<Holding[]> {
  const chains = await match(networks)
  const found = await ask(z.array(position), `/wallets/${address}/positions/?filter[position_types]=wallet`)
  return found.flatMap(({ attributes: { value, quantity, fungible_info: token }, relationships }) => {
    const chain = chains.find(({ id }) => id === relationships.chain.data.id)
    if (!chain) return []
    const contract = token.implementations.find(({ chain_id }) => chain_id === chain.id)?.address ?? ''
    return [
      {
        coin: `${chain.chainIndex}:${contract}`,
        name: token.name,
        ticker: token.symbol,
        held: Number(quantity.numeric),
        amount: value ?? 0,
        network: chain.name,
        logo: token.icon?.url ?? null,
      },
    ]
  })
}

export async function picture({ chainIndex, tokenContractAddress }: { chainIndex: string; tokenContractAddress: string }, ticker: string, networks: Network[]) {
  const chain = (await match(networks)).find((chain) => chain.chainIndex === chainIndex)
  if (!chain) return undefined
  const [[token], { attributes: native }] = await Promise.all([
    ask(z.array(listing), `/fungibles/?filter[implementation_chain_id]=${chain.id}&filter[implementation_address]=${tokenContractAddress}`),
    ask(listing, `/fungibles/by-implementation?implementation=${chain.id}:`),
  ])
  return token?.attributes.icon?.url ?? (native.symbol === ticker ? native.icon?.url : undefined)
}

async function match(networks: Network[]) {
  return (await ask(z.array(network), '/chains/')).map(({ id, attributes: { external_id, name } }) => {
    const number = String(Number(external_id))
    return { id, name, chainIndex: networks.find((known) => known.chainIndex === number || known.name === name)?.chainIndex ?? number }
  })
}

async function ask<T>(shape: z.ZodType<T>, path: string): Promise<T> {
  const response = await queue.add(() =>
    fetch(settings.zerion.url + path, { headers: { authorization: `Basic ${btoa(`${process.env['ZERION_API_KEY']}:`)}` } }),
  )
  if (!response.ok) throw new Error(`zerion ${response.status} ${await response.text()}`)
  return z.object({ data: shape }).parse(await response.json()).data
}
