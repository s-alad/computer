import { Chart } from '@salad/ui/chart'
import { Heading } from '@salad/ui/drawer'
import { fit, level } from '@salad/ui/fit'
import { Icon } from '@salad/ui/icon'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, lines, space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { use, type ReactNode } from 'react'
import { useHistory } from './client'
import { marks } from './dates'
import { Figure } from './figure'
import { Badge } from './list'
import { Veil } from './money'
import { Axis, Layer, Mark } from './picture'
import { settings } from './settings'
import { chart } from './theme.stylex'

export const Top = ({
  title,
  sub,
  logo,
  amount,
  word,
  back,
  children,
}: {
  title: string
  sub?: string | null
  logo?: { picture: string | null | undefined; open: () => void }
  amount: number
  word?: string
  back?: (() => void) | undefined
  children?: ReactNode
}) => {
  const { hidden } = use(Veil)
  return (
    <div>
      <Heading
        title={title}
        sub={sub}
        back={back}
        lead={
          logo && (
            <button aria-label="Change logo" onClick={logo.open} {...stylex.props(looks.plain, styles.tile)}>
              <Badge large picture={logo.picture} name={title} />
              <i {...stylex.props(styles.swap)}>
                <Icon small name="down" style={tones.soft} />
              </i>
            </button>
          )
        }
      />
      <div {...stylex.props(styles.top)}>
        <div {...stylex.props(styles.sum)}>
          <Figure small amount={hidden ? undefined : amount} />
          {word && <span {...stylex.props(text.label, tones.quiet)}>{word}</span>}
        </div>
        {children}
      </div>
    </div>
  )
}

export function Owed({ id }: { id: string }) {
  const points = (useHistory(id).data ?? []).slice(-settings.recent)
  if (points.length < 2) return null
  const values = points.map(({ amount }) => Math.abs(amount))
  const domain = fit(values)
  const ticks = { marks: marks(points.map(({ day }) => day)), slots: points.length }
  return (
    <div>
      <div {...stylex.props(styles.line)}>
        <Layer lit>
          <Chart slots={values.length} domain={domain} series={[{ values, line: lines.bold, dots: true }]} />
        </Layer>
        <Mark left="100%" top={`${level(domain, values.at(-1)!) * 100}%`} />
      </div>
      <Axis {...ticks} />
    </div>
  )
}

const styles = stylex.create({
  top: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: space.large,
    marginBottom: space.wide,
  },
  sum: {
    display: 'flex',
    alignItems: 'baseline',
    gap: space.medium,
  },
  tile: {
    position: 'relative',
    display: 'grid',
  },
  swap: {
    position: 'absolute',
    insetInlineEnd: `calc(-1 * ${chart.tile})`,
    bottom: `calc(-1 * ${chart.tile})`,
    display: 'grid',
    placeItems: 'center',
    width: chart.chip,
    height: chart.chip,
    backgroundColor: colors.ground,
  },
  line: {
    position: 'relative',
    height: chart.strip,
    borderBottomWidth: lines.thin,
    borderBottomStyle: 'solid',
    borderBottomColor: colors.strong,
  },
})
