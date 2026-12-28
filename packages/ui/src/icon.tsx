import * as stylex from '@stylexjs/stylex'
import { icons } from './tokens.stylex'

const paths = {
  add: 'M12 4v16M4 12h16',
  back: 'M11 5l-7 7 7 7M4 12h16',
  calendar: 'M4 5h16v15H4zM4 10h16M9 5v15M15 5v15',
  close: 'M5 5l14 14M19 5L5 19',
  down: 'M5 9l7 7 7-7',
  left: 'M15 5l-7 7 7 7',
  line: 'M4 17l5-6 4 3 7-9',
  refresh: 'M20 5v5h-5M4 19v-5h5M19.5 10A8 8 0 0 0 5 8.5M4.5 14A8 8 0 0 0 19 15.5',
  right: 'M9 5l7 7-7 7',
  search: 'M17 10.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 0 1 13 0M15.5 15.5L21 21',
  sort: 'M4 7h16M4 12h11M4 17h6',
}

export const Icon = ({ name, small, style }: { name: keyof typeof paths; small?: boolean; style?: stylex.StyleXStyles }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" {...stylex.props(styles.icon, small && styles.small, style)}>
    <path d={paths[name]} />
  </svg>
)

const styles = stylex.create({
  icon: {
    flexShrink: 0,
    width: icons.medium,
    height: icons.medium,
  },
  small: {
    width: icons.small,
    height: icons.small,
  },
})
