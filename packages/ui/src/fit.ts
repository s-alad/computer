const top = 0.12
const bottom = 0.18

export type Domain = [number, number]

export const fit = (values: number[], floor?: number): Domain => {
  const all = floor === undefined ? values : [floor, ...values]
  const [low, high] = [Math.min(...all), Math.max(...all)]
  const under = low === floor ? 0 : bottom
  const unit = (high - low || Math.abs(high) || 1) / (1 - top - under)
  return [low - unit * under, high + unit * top]
}

export const level = ([low, high]: Domain, value: number) => (high - value) / (high - low)
