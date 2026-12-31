import { createContext } from 'react'
import { settings } from './settings'

export const Veil = createContext({ hidden: false, toggle: () => {} })

export const cents = { minimumFractionDigits: 2, maximumFractionDigits: 2 }

const plain = new Intl.NumberFormat(undefined, cents)

export const money = (amount: number) => plain.format(amount).replace('-', '−')

export const fraction = { maximumFractionDigits: 8 }

export const portion = new Intl.NumberFormat(undefined, { style: 'percent', maximumSignificantDigits: 2 })

export const quantity = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2, maximumSignificantDigits: 4, roundingPriority: 'morePrecision' })

export const currency = new Intl.NumberFormat(undefined, {
  style: 'currency',
  currency: settings.currency,
  currencyDisplay: 'narrowSymbol',
})

export const symbol = currency.formatToParts(0).find(({ type }) => type === 'currency')?.value

export const compact = new Intl.NumberFormat(undefined, {
  style: 'currency',
  currency: settings.currency,
  currencyDisplay: 'narrowSymbol',
  notation: 'compact',
  maximumFractionDigits: 1,
})
