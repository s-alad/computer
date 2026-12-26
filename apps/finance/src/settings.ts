export const settings = {
  currency: 'USD',
  stale: '6 hours',
  plaid: {
    language: 'en',
    countries: ['US'],
    products: ['transactions'],
    consented: ['investments', 'liabilities'],
  },
} as const
