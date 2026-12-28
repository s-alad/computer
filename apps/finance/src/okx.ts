import { coinNameToTypeMap, getCoderByCoinName, type CoinName } from '@ensdomains/address-encoder'
import { createHmac } from 'node:crypto'
import PQueue from 'p-queue'
import { z } from 'zod'
import { settings } from './settings'
import { picture, positions } from './zerion'

export type Holding = { coin: string; name: string; ticker: string; held: string; amount: number; network: string; logo: string | null }

const queue = new PQueue(settings.okx.limit)

const chain = z.object({ chainIndex: z.string() })
const place = chain.extend({ tokenContractAddress: z.string() })
const network = chain.extend({ name: z.string(), shortName: z.string(), logoUrl: z.string() })
const token = place.extend({ symbol: z.string(), balance: z.string(), tokenPrice: z.string() })
const quote = place.extend({ price: z.string() })
const market = place.extend({ liquidity: z.string() })
const listing = place.extend({
  tokenName: z.string(),
  tokenSymbol: z.string(),
  tokenLogoUrl: z.string(),
  tagList: z.object({ communityRecognized: z.boolean().optional() }).optional(),
})
const result = listing.extend({ price: z.string(), marketCap: z.string() })
const reply = z.object({ code: z.string(), msg: z.string(), data: z.unknown().optional() })

const coin = ({ chainIndex, tokenContractAddress }: z.infer<typeof place>) => `${chainIndex}:${tokenContractAddress}`

const locate = (id: string) => ({ chainIndex: id.slice(0, id.indexOf(':')), tokenContractAddress: id.slice(id.indexOf(':') + 1) })

const verified = ({ tokenName, tagList }: z.infer<typeof listing>) => Boolean(tokenName && tagList?.communityRecognized)

const pages = <T>(items: T[], size: number) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, page) => items.slice(page * size, (page + 1) * size))

export async function wallet(address: string): Promise<Holding[]> {
  const networks = await ask(z.array(network), '/dex/balance/supported/chain')
  const found = (await Promise.all((await reach(address, networks)).map((chains) => balances(address, chains)))).flat()
  const worth = found
    .map((item) => ({ ...item, amount: Number(item.balance) * Number(item.tokenPrice) }))
    .filter(({ amount }) => amount >= settings.okx.least)
  const listed = await describe(worth.filter(({ tokenContractAddress }) => tokenContractAddress).map(coin))
  const depth = await liquidity([...listed].flatMap(([id, { verified }]) => (verified ? [] : [id])))
  const native = (symbol: string) => {
    const found = networks.find(({ shortName }) => shortName.toLowerCase() === symbol.toLowerCase())
    return { name: found?.name ?? symbol, logo: found?.logoUrl, verified: true }
  }
  const names = new Map(networks.map(({ chainIndex, name }) => [chainIndex, name]))
  const seen = settings.zerion.families.some((family) => fits(family, address)) ? await positions(address, networks) : []
  const logos = new Map(seen.map(({ coin, logo }) => [coin, logo]))
  return worth.flatMap((item) => {
    const id = coin(item)
    const token = item.tokenContractAddress ? listed.get(id) : native(item.symbol)
    const real = token?.verified || (depth.get(id) ?? 0) >= item.amount * settings.okx.depth
    if (!token || !real) return []
    return [
      {
        coin: id,
        name: token.name,
        ticker: item.symbol,
        held: item.balance,
        amount: item.amount,
        network: names.get(item.chainIndex)!,
        logo: logos.get(id) || token.logo || null,
      },
    ]
  }).concat(seen.filter(({ coin, amount }) => amount >= settings.okx.least && !names.has(locate(coin).chainIndex)))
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

export async function pick(id: string) {
  const [networks, listed, quotes] = await Promise.all([ask(z.array(network), '/dex/balance/supported/chain'), describe([id]), prices([id])])
  const [found, price] = [listed.get(id), quotes.get(id)]
  if (!found?.verified || !price) return undefined
  const logo = (await picture(locate(id), found.ticker, networks)) || networks.find(({ name }) => name === found.name)?.logoUrl || found.logo
  return { name: found.name, ticker: found.ticker, price, logo }
}

async function describe(coins: string[]) {
  const found = await Promise.all(
    pages(coins, settings.okx.batch).map((page) => ask(z.array(listing), '/dex/market/token/basic-info', page.map(locate))),
  )
  return new Map(
    found.flatMap((page) => page.map((item) => [coin(item), { name: item.tokenName || item.tokenSymbol, ticker: item.tokenSymbol, logo: item.tokenLogoUrl, verified: verified(item) }])),
  )
}

async function liquidity(coins: string[]) {
  const found = await Promise.all(
    pages(coins, settings.okx.batch).map((page) => ask(z.array(market), '/dex/market/price-info', page.map(locate))),
  )
  return new Map(found.flatMap((page) => page.map((item) => [coin(item), Number(item.liquidity)])))
}

async function reach(address: string, networks: z.infer<typeof network>[]) {
  if (!fits(settings.okx.evm, address)) {
    return networks.filter(({ shortName }) => fits(shortName.toLowerCase(), address)).map(({ chainIndex }) => chainIndex)
  }
  const known = await ask(z.array(chain), '/explorer/address/supported-chains')
  const chains = networks.filter(({ chainIndex, shortName }) => {
    const name = shortName.toLowerCase()
    return known.some((item) => item.chainIndex === chainIndex) || !(name in coinNameToTypeMap) || fits(name, address)
  })
  return pages(chains, settings.okx.chains).map((page) => page.map(({ chainIndex }) => chainIndex).join())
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
