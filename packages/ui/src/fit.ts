const top = 0.12
const bottom = 0.18

export type Domain = [number, number]

export const fit = (values: number[], floor?: number): Domain => {
  const low = floor ?? Math.min(...values)
  const high = Math.max(low, ...values)
  const under = floor === undefined ? bottom : 0
  const unit = (high - low || Math.abs(high) || 1) / (1 - top - under)
  return [low - unit * under, high + unit * top]
}

export const level = ([low, high]: Domain, value: number) => (high - value) / (high - low)
