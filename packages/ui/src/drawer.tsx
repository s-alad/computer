import { Drawer as Base } from '@base-ui/react/drawer'
import { useMediaQuery } from '@base-ui/react/unstable-use-media-query'
import * as stylex from '@stylexjs/stylex'
import type { ReactNode } from 'react'
import { colors, lights, motion, panel, screens, space } from './tokens.stylex'

export const Title = Base.Title
export const Close = Base.Close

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
              <Base.Content>{children}</Base.Content>
            </Base.Popup>
          </Base.Viewport>
        </Base.Portal>
      </Base.VirtualKeyboardProvider>
    </Base.Root>
  )
}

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
    boxSizing: 'border-box',
    width: '100%',
    overflowY: 'auto',
    overscrollBehavior: 'contain',
    outlineStyle: 'none',
    transitionProperty: 'transform',
    transitionDuration: { default: motion.speed, ':is([data-swiping])': '0ms' },
    transitionTimingFunction: motion.ease,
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
