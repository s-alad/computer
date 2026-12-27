import type { Plaid } from 'plaid'

type Kind = { label: string; owed: boolean }

export const settings = {
  currency: 'USD',
  range: '3M',
  ranges: { '1W': 7, '1M': 30, '3M': 91, YTD: undefined, '1Y': 365, All: Infinity } as Record<string, number | undefined>,
  kinds: {
    depository: { label: 'Cash', owed: false },
    investment: { label: 'Investments', owed: false },
    brokerage: { label: 'Investments', owed: false },
    other: { label: 'Other', owed: false },
    payroll: { label: 'Other', owed: false },
    credit: { label: 'Cards', owed: true },
    loan: { label: 'Loans', owed: true },
  } satisfies Record<Plaid.AccountType, Kind> as Record<string, Kind>,
  plaid: {
    language: 'en',
    countries: ['US'],
    products: ['transactions'],
    consented: ['investments', 'liabilities'],
  },
  daily: { pattern: '0 22 * * *', timezone: 'UTC' },
  sorts: { money: 'Money', az: 'A–Z' },
  order: 'money',
  banked: 'Bank',
  unlinked: 'Manual',
  wallet: 'Wallet',
  pause: 300,
  notes: {
    failed: 'Not saved, try again',
    twice: 'Already added',
    address: 'Not a public address',
    looking: 'Looking it up',
    lookup: 'Lookup failed, try again',
    empty: 'Nothing found',
  },
  okx: {
    url: 'https://web3.okx.com/api/v6',
    limit: { interval: 250, intervalCap: 1 },
    batch: 100,
    chains: 50,
    least: 1,
    depth: 10,
    evm: 'eth',
    misfit: '81001',
    kind: 'investment',
    digits: 4,
    address: '[0-9A-Za-z]{26,50}|(bc|ltc)1[02-9ac-hj-np-z]{38,59}',
  },
  zerion: { url: 'https://api.zerion.io/v1', limit: { interval: 1100, intervalCap: 1 } },
  logo: { url: 'https://img.logo.dev', token: 'pk_QXWl6Ea8TWi8Kv4NR4c91g' },
} as const
