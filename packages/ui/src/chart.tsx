import { useId } from 'react'
import { Area, AreaChart, ResponsiveContainer, YAxis } from 'recharts'

const top = 0.12
const bottom = 0.18

export const level = (values: number[], value: number) => {
  const low = Math.min(...values)
  const span = Math.max(...values) - low
  return span ? top + (1 - top - bottom) * (1 - (value - low) / span) : top / (top + bottom)
}

export function Chart({ values }: { values: number[] }) {
  const dots = useId()
  const low = Math.min(...values)
  const high = Math.max(...values)
  const unit = (high - low || Math.abs(high) || 1) / (1 - top - bottom)

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={[...values, values.at(-1)].map((value) => ({ value }))} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
        <defs>
          <pattern id={dots} width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="2" height="2" fill="#ffffff" />
          </pattern>
        </defs>
        <YAxis hide domain={[low - unit * bottom, high + unit * top]} />
        <Area
          type="stepAfter"
          dataKey="value"
          baseValue="dataMin"
          stroke="#ffffff"
          strokeWidth={3}
          fill={`url(#${dots})`}
          fillOpacity={1}
          isAnimationActive={false}
          activeDot={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
