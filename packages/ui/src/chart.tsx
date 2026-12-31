import { useId } from 'react'
import { level, type Domain } from './fit'
import { colors } from './tokens.stylex'

type Values = (number | undefined)[]

export type Series = { values: Values; base?: Values; tone?: string; line?: string; dash?: string; dots?: boolean }

const percent = (share: number) => `${share * 100}%`

export function Chart({ slots, domain, series }: { slots: number; domain: Domain; series: Series[] }) {
  const id = useId()

  return (
    <svg width="100%" height="100%">
      {series.map(({ values, base, tone = colors.lit, line, dash, dots }, key) => {
        const steps = values.flatMap((value, index) => (value === undefined ? [] : [{ index, top: level(domain, value), low: level(domain, base?.[index] ?? domain[0]) }]))
        return (
          <g key={key}>
            <pattern id={`${id}${key}`} width="6" height="6" patternUnits="userSpaceOnUse">
              <rect width="2" height="2" fill={tone} />
            </pattern>
            {dots && steps.map(({ index, top, low }) => <rect key={index} x={percent(index / slots)} y={percent(top)} width={percent(1 / slots)} height={percent(Math.max(low - top, 0))} fill={`url(#${id}${key})`} />)}
            {line && (
              <svg viewBox={`0 0 ${slots} 1`} preserveAspectRatio="none" overflow="visible">
                <path
                  d={steps.map(({ index, top }) => `${values[index - 1] === undefined ? `M${index} ` : 'V'}${top}H${index + 1}`).join('')}
                  fill="none"
                  stroke={tone}
                  strokeWidth={line}
                  strokeDasharray={dash}
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            )}
          </g>
        )
      })}
    </svg>
  )
}
