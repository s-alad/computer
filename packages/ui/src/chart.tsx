import { useId } from 'react'
import { Area, AreaChart, ResponsiveContainer, YAxis } from 'recharts'
import { colors } from './tokens.stylex'

const top = 0.12
const bottom = 0.18

type Values = (number | undefined)[]
type Domain = [number, number]

export type Series = { values: Values; base?: Values; tone?: string; line?: string; dash?: string; dots?: boolean }

export const fit = (values: number[], floor?: number): Domain => {
  const low = floor ?? Math.min(...values)
  const high = Math.max(low, ...values)
  const under = floor === undefined ? bottom : 0
  const unit = (high - low || Math.abs(high) || 1) / (1 - top - under)
  return [low - unit * under, high + unit * top]
}

export const level = ([low, high]: Domain, value: number) => (high - value) / (high - low)

const closed = (values: Values, index: number) => values[index] ?? values[index - 1]

export function Chart({ slots, domain, series }: { slots: number; domain: Domain; series: Series[] }) {
  const id = useId()
  const data = Array.from({ length: slots + 1 }, (_, index) =>
    Object.fromEntries(
      series.map(({ values, base }, key) => {
        const [high, low] = [closed(values, index), base && closed(base, index)]
        return [key, base ? (high === undefined || low === undefined ? undefined : [low, high]) : high]
      }),
    ),
  )

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
        <defs>
          {series.map(({ tone = colors.lit }, key) => (
            <pattern key={key} id={`${id}${key}`} width="6" height="6" patternUnits="userSpaceOnUse">
              <rect width="2" height="2" fill={tone} />
            </pattern>
          ))}
        </defs>
        <YAxis hide domain={domain} />
        {series.map(({ tone = colors.lit, line, dash, dots }, key) => (
          <Area
            key={key}
            type="stepAfter"
            dataKey={String(key)}
            baseValue="dataMin"
            stroke={line ? tone : 'none'}
            {...(line && { strokeWidth: line })}
            {...(dash && { strokeDasharray: dash })}
            fill={dots ? `url(#${id}${key})` : 'none'}
            fillOpacity={1}
            isAnimationActive={false}
            activeDot={false}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  )
}
