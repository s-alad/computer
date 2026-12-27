export const settings = {
  currency: 'USD',
  stale: '6 hours',
  labels: { depository: 'Cash', investment: 'Investments', credit: 'Cards', loan: 'Loans' } as Record<string, string>,
  plaid: {
    language: 'en',
    countries: ['US'],
    products: ['transactions'],
    consented: ['investments', 'liabilities'],
  },
} as const
