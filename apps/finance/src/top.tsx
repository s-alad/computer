import { Heading, type Rename } from '@salad/ui/drawer'
import { Icon } from '@salad/ui/icon'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { use, type ReactNode } from 'react'
import { Figure } from './figure'
import { Badge } from './list'
import { Veil } from './money'
import { chart } from './theme.stylex'

export const Top = ({
  title,
  sub,
  logo,
  amount,
  word,
  pills,
  rename,
  back,
  children,
}: {
  title: string
  sub?: ReactNode
  logo?: { picture: string | null | undefined; open?: () => void } | undefined
  amount: number
  word?: ReactNode
  pills?: ReactNode
  rename?: Rename | undefined
  back?: (() => void) | undefined
  children?: ReactNode
}) => {
  const { hidden } = use(Veil)
  const tile = logo && <Badge large picture={logo.picture} name={title} />
  return (
    <div>
      <Heading
        title={title}
        sub={sub}
        rename={rename}
        back={back}
        lead={
          logo?.open ? (
            <button aria-label="Change logo" onClick={logo.open} {...stylex.props(looks.plain, styles.tile)}>
              {tile}
              <i {...stylex.props(styles.swap)}>
                <Icon small name="down" style={tones.soft} />
              </i>
            </button>
          ) : (
            tile
          )
        }
      />
      <div {...stylex.props(styles.top)}>
        <div {...stylex.props(styles.sum)}>
          <Figure small amount={hidden ? undefined : amount} />
          {word && <span {...stylex.props(text.label, tones.quiet)}>{word}</span>}
        </div>
        {pills && <div {...stylex.props(styles.pills)}>{pills}</div>}
        {children}
      </div>
    </div>
  )
}

const styles = stylex.create({
  top: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: space.large,
    marginTop: `calc(-1 * ${space.small})`,
    marginBottom: space.wide,
  },
  sum: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: space.medium,
    rowGap: space.tiny,
  },
  pills: {
    display: { default: 'flex', ':empty': 'none' },
    flexWrap: 'wrap',
    gap: space.small,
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
})
