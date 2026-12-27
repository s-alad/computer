import { settings } from './settings'

const plain = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const money = (amount: number) => plain.format(amount).replace('-', '−')

export const currency = new Intl.NumberFormat(undefined, {
  style: 'currency',
  currency: settings.currency,
  currencyDisplay: 'narrowSymbol',
})

export const compact = new Intl.NumberFormat(undefined, {
  style: 'currency',
  currency: settings.currency,
  currencyDisplay: 'narrowSymbol',
  notation: 'compact',
  maximumFractionDigits: 1,
})
