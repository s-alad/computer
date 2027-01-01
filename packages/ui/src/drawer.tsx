import { Drawer as Base } from '@base-ui/react/drawer'
import { useMediaQuery } from '@base-ui/react/unstable-use-media-query'
import * as stylex from '@stylexjs/stylex'
import type { ComponentProps, ReactNode } from 'react'
import { Button } from './button'
import { TextEdit } from './field'
import { Icon } from './icon'
import { text, tones } from './styles'
import { colors, heights, lights, lines, motion, panel, screens, space } from './tokens.stylex'

type Props = { side?: 'left' | 'right'; open: boolean; close: () => void; style?: stylex.StyleXStyles; children: ReactNode }

export function Drawer({ side = 'right', open, close, style, children }: Props) {
  const phone = useMediaQuery(screens.phone, { noSsr: true })
  const edge = side === 'right' && phone ? 'down' : side

  return (
    <Base.Root open={open} onOpenChange={(open) => !open && close()} swipeDirection={edge}>
      <Base.VirtualKeyboardProvider>
        <Base.Portal>
          <Base.Backdrop {...stylex.props(styles.cover, styles.backdrop)} />
          <Base.Viewport {...stylex.props(styles.cover, styles.viewport)}>
            <Base.Popup {...stylex.props(styles.popup, edge !== 'down' && styles.panel, styles[edge], style)}>
              <Base.Content {...stylex.props(styles.content)}>{children}</Base.Content>
            </Base.Popup>
          </Base.Viewport>
        </Base.Portal>
      </Base.VirtualKeyboardProvider>
    </Base.Root>
  )
}

export type Rename = Pick<ComponentProps<typeof TextEdit>, 'save' | 'optional' | 'maxLength'>

export const Heading = ({ title, sub, lead, rename, back }: { title: string; sub?: ReactNode; lead?: ReactNode; rename?: Rename | undefined; back?: (() => void) | undefined }) => (
  <div {...stylex.props(styles.heading)}>
    {lead}
    <div {...stylex.props(styles.title)}>
      <Base.Title {...stylex.props(text.heading, styles.name)}>{rename ? <TextEdit wrap aria-label="Name" value={title} {...rename} style={[text.heading, styles.rename]} /> : title}</Base.Title>
      {sub && <span {...stylex.props(text.label, tones.quiet)}>{sub}</span>}
    </div>
    {back ? (
      <Button look="bare" aria-label="Back" onClick={back}>
        <Icon name="back" />
      </Button>
    ) : (
      <Base.Close render={<Button look="bare" aria-label="Close" />}>
        <Icon name="close" />
      </Base.Close>
    )}
  </div>
)

export const Foot = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.foot)}>{children}</div>

const styles = stylex.create({
  cover: {
    position: 'fixed',
    inset: 0,
    zIndex: 2,
  },
  backdrop: {
    backgroundColor: colors.cover,
    opacity: {
      default: 'calc(1 - var(--drawer-swipe-progress))',
      ':is([data-starting-style], [data-ending-style])': 0,
    },
    transitionProperty: 'opacity',
    transitionDuration: { default: motion.speed, ':is([data-swiping])': '0ms' },
    transitionTimingFunction: motion.ease,
  },
  viewport: {
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
  },
  popup: {
    backgroundColor: colors.ground,
    color: colors.ink,
    display: 'flex',
    flexDirection: 'column',
    boxSizing: 'border-box',
    width: '100%',
    overflowY: 'auto',
    overscrollBehavior: 'contain',
    outlineStyle: 'none',
    transitionProperty: 'transform',
    transitionDuration: { default: motion.speed, ':is([data-swiping])': '0ms' },
    transitionTimingFunction: motion.ease,
  },
  content: {
    display: 'flex',
    flexDirection: 'column',
    flexGrow: 1,
    flexShrink: 0,
  },
  foot: {
    position: 'sticky',
    bottom: `calc(-1 * ${space.huge})`,
    display: 'grid',
    marginTop: 'auto',
    marginInline: { default: `calc(-1 * ${space.huge})`, [screens.phone]: `calc(-1 * ${space.wide})` },
    marginBottom: `calc(-1 * ${space.huge})`,
    paddingInline: { default: space.huge, [screens.phone]: space.wide },
    paddingTop: space.large,
    paddingBottom: space.wide,
    backgroundColor: colors.ground,
    boxShadow: { default: lights.foot, [screens.phone]: `inset 0 ${lines.thin} 0 ${colors.strong}` },
  },
  heading: {
    display: 'flex',
    alignItems: 'center',
    gap: space.medium,
    minHeight: heights.medium,
    marginBottom: space.wide,
  },
  title: {
    flexGrow: 1,
    minWidth: 0,
  },
  name: { margin: 0 },
  rename: {
    display: 'block',
    flexGrow: 0,
    width: 'auto',
    minWidth: space.huge,
    maxWidth: '100%',
    minHeight: 0,
    marginBlock: 0,
    borderBottomWidth: lines.mid,
    borderBottomStyle: 'dotted',
    borderBottomColor: { default: colors.strong, ':hover': colors.ink, ':focus': colors.accent },
  },
  panel: {
    maxWidth: panel.width,
    height: '100%',
    padding: space.huge,
  },
  left: {
    marginRight: 'auto',
    boxShadow: lights.left,
    transform: {
      default: 'translateX(var(--drawer-swipe-movement-x))',
      ':is([data-starting-style], [data-ending-style])': 'translateX(-100%)',
    },
  },
  right: {
    boxShadow: lights.right,
    transform: {
      default: 'translateX(var(--drawer-swipe-movement-x))',
      ':is([data-starting-style], [data-ending-style])': 'translateX(100%)',
    },
  },
  down: {
    maxHeight: panel.height,
    paddingTop: space.wide,
    paddingInline: space.wide,
    paddingBottom: `calc(${space.huge} + env(safe-area-inset-bottom, 0px))`,
    boxShadow: lights.down,
    transform: {
      default: 'translateY(var(--drawer-swipe-movement-y))',
      ':is([data-starting-style], [data-ending-style])': 'translateY(100%)',
    },
  },
})
