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
  logo: { url: 'https://img.logo.dev', token: 'pk_QXWl6Ea8TWi8Kv4NR4c91g' },
} as const
