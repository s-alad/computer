import { getCoderByCoinName, type CoinName } from '@ensdomains/address-encoder'
import { createHmac } from 'node:crypto'
import PQueue from 'p-queue'
import { z } from 'zod'
import { settings } from './settings'

export type Holding = { coin: string; name: string; ticker: string; held: string; amount: number }

const queue = new PQueue(settings.okx.limit)

const chain = z.object({ chainIndex: z.string() })
const place = chain.extend({ tokenContractAddress: z.string() })
const network = chain.extend({ name: z.string(), shortName: z.string() })
const token = place.extend({ symbol: z.string(), balance: z.string(), tokenPrice: z.string() })
const quote = place.extend({ price: z.string() })
const listing = place.extend({
  tokenName: z.string(),
  tokenSymbol: z.string(),
  tagList: z.object({ communityRecognized: z.boolean().optional() }).optional(),
})
const result = listing.extend({ price: z.string(), marketCap: z.string() })
const reply = z.object({ code: z.string(), msg: z.string(), data: z.unknown().optional() })

const coin = ({ chainIndex, tokenContractAddress }: z.infer<typeof place>) => `${chainIndex}:${tokenContractAddress}`

const locate = (id: string) => ({ chainIndex: id.slice(0, id.indexOf(':')), tokenContractAddress: id.slice(id.indexOf(':') + 1) })

const verified = ({ tokenName, tagList }: z.infer<typeof listing>) => tokenName && tagList?.communityRecognized

export async function wallet(address: string): Promise<Holding[]> {
  const networks = await ask(z.array(network), '/dex/balance/supported/chain')
  const found = (await Promise.all((await reach(address, networks)).map((chains) => balances(address, chains)))).flat()
  const worth = found.filter(({ balance, tokenPrice }) => Number(balance) * Number(tokenPrice) >= settings.okx.least)
  const listed = await describe(worth.filter(({ tokenContractAddress }) => tokenContractAddress).map(coin))
  const native = (symbol: string) => networks.find(({ shortName }) => shortName.toLowerCase() === symbol.toLowerCase())?.name ?? symbol
  return worth.flatMap((item) => {
    const name = item.tokenContractAddress ? listed.get(coin(item))?.name : native(item.symbol)
    return name
      ? [{ coin: coin(item), name, ticker: item.symbol, held: item.balance, amount: Number(item.balance) * Number(item.tokenPrice) }]
      : []
  })
}

export async function search(text: string) {
  const chains = await ask(z.array(chain), '/dex/market/supported/chain')
  const query = new URLSearchParams({
    chains: chains.map(({ chainIndex }) => chainIndex).join(),
    search: text,
    limit: String(settings.okx.batch),
  })
  const exact = ({ tokenName, tokenSymbol }: z.infer<typeof listing>) =>
    Number([tokenName, tokenSymbol].some((word) => word.toLowerCase() === text.toLowerCase()))
  const size = ({ marketCap }: z.infer<typeof result>) => (marketCap ? Number(marketCap) : Number.MAX_VALUE)
  return (await ask(z.array(result), `/dex/market/token/search?${query}`))
    .filter(verified)
    .filter(({ price }) => Number(price))
    .toSorted((a, b) => exact(b) - exact(a) || size(b) - size(a))
    .filter(({ tokenName }, index, all) => all.findIndex((other) => other.tokenName === tokenName) === index)
    .map((item) => ({ coin: coin(item), name: item.tokenName, ticker: item.tokenSymbol, price: Number(item.price) }))
}

export async function prices(coins: string[]) {
  const quotes = await ask(z.array(quote), '/dex/index/current-price', coins.map(locate))
  return new Map(quotes.filter(({ price }) => Number(price)).map((item) => [coin(item), Number(item.price)]))
}

export async function describe(coins: string[]) {
  const pages = Array.from({ length: Math.ceil(coins.length / settings.okx.batch) }, (_, page) =>
    coins.slice(page * settings.okx.batch, (page + 1) * settings.okx.batch),
  )
  const found = await Promise.all(pages.map((page) => ask(z.array(listing), '/dex/market/token/basic-info', page.map(locate))))
  return new Map(
    found
      .flat()
      .filter(verified)
      .map((item) => [coin(item), { name: item.tokenName, ticker: item.tokenSymbol }]),
  )
}

async function reach(address: string, networks: z.infer<typeof network>[]) {
  if (!fits(settings.okx.evm, address)) {
    return networks.filter(({ shortName }) => fits(shortName.toLowerCase(), address)).map(({ chainIndex }) => chainIndex)
  }
  const used = await ask(z.array(chain), `/explorer/address/address-active-chain?${new URLSearchParams({ address })}`)
  const chains = used.filter(({ chainIndex }) => networks.some((network) => network.chainIndex === chainIndex))
  return chains.length ? [chains.map(({ chainIndex }) => chainIndex).join()] : []
}

async function balances(address: string, chains: string) {
  const query = new URLSearchParams({ address, chains })
  const path = `/dex/balance/all-token-balances-by-address?${query}`
  const held = await ask(z.array(z.object({ tokenAssets: z.array(token) })), path, undefined, settings.okx.misfit)
  return held.flatMap(({ tokenAssets }) => tokenAssets)
}

function fits(name: string, address: string) {
  try {
    return getCoderByCoinName(name as CoinName).decode(address).length > 0
  } catch {
    return false
  }
}

async function ask<T>(shape: z.ZodType<T[]>, path: string, body?: object, ignored?: string): Promise<T[]> {
  const url = new URL(settings.okx.url + path)
  const method = body ? 'POST' : 'GET'
  const text = body ? JSON.stringify(body) : ''
  const { code, msg, data } = await queue.add(async () => {
    const time = new Date().toISOString()
    const response = await fetch(url, {
      method,
      headers: {
        'content-type': 'application/json',
        'OK-ACCESS-KEY': process.env['OKX_API_KEY']!,
        'OK-ACCESS-PASSPHRASE': process.env['OKX_PASSPHRASE']!,
        'OK-ACCESS-TIMESTAMP': time,
        'OK-ACCESS-SIGN': createHmac('sha256', process.env['OKX_SECRET_KEY']!)
          .update(time + method + url.pathname + url.search + text)
          .digest('base64'),
      },
      ...(body && { body: text }),
    })
    return reply.parse(await response.json())
  })
  if (code === ignored) return []
  if (code !== '0') throw new Error(`okx ${code} ${msg}`)
  return shape.parse(data)
}
