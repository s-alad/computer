import { fonts } from '@salad/fonts/fonts.stylex'
import * as stylex from '@stylexjs/stylex'
import type { ReactNode } from 'react'
import { Account } from './account'
import mark from './mark.svg'
import { Menu } from './menu'
import { text } from './styles'
import { Toasts } from './toasts'
import { colors, icons, page, space } from './tokens.stylex'

export const Page = ({ clear, children }: { clear?: boolean; children?: ReactNode }) => (
  <main {...stylex.props(styles.page)}>
    <header {...stylex.props(styles.bar, clear && styles.clear)}>
      <h1 {...stylex.props(text.head, styles.name)}>
        <img src={mark} alt="" {...stylex.props(styles.mark)} />
        <Menu />
      </h1>
      <Account />
    </header>
    {children}
    <Toasts />
  </main>
)

const styles = stylex.create({
  page: {
    position: 'relative',
    boxSizing: 'border-box',
    minHeight: '100vh',
    paddingInline: page.gutter,
    paddingBottom: space.huge,
    backgroundColor: colors.ground,
    color: colors.ink,
    fontFamily: fonts.display,
  },
  bar: {
    position: 'sticky',
    top: 0,
    zIndex: 2,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.medium,
    marginInline: `calc(-1 * ${page.gutter})`,
    marginBottom: space.wide,
    paddingBlock: space.wide,
    paddingInline: page.gutter,
    backgroundColor: colors.ground,
  },
  clear: { backgroundColor: 'transparent' },
  name: {
    display: 'flex',
    alignItems: 'center',
    gap: space.medium,
    minWidth: 0,
    margin: 0,
  },
  mark: {
    width: icons.medium,
    height: icons.medium,
  },
})
