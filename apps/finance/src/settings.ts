export const settings = {
  currency: 'USD',
  stale: '6 hours',
  range: '3M',
  ranges: {
    '1W': { words: 'Past week', days: 7 },
    '1M': { words: 'Past month', days: 30 },
    '3M': { words: 'Past 3 months', days: 91 },
    YTD: { words: 'This year' },
    '1Y': { words: 'Past year', days: 365 },
    All: { words: 'All time', days: Infinity },
  } as Record<string, { words: string; days?: number }>,
  labels: { depository: 'Cash', investment: 'Investments', credit: 'Cards', loan: 'Loans' } as Record<string, string>,
  plaid: {
    language: 'en',
    countries: ['US'],
    products: ['transactions'],
    consented: ['investments', 'liabilities'],
  },
} as const
