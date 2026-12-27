import { Drawer as Base } from '@base-ui/react/drawer'
import { useMediaQuery } from '@base-ui/react/unstable-use-media-query'
import * as stylex from '@stylexjs/stylex'
import type { ReactNode } from 'react'
import { drawer, screens } from './tokens.stylex'

export const Title = Base.Title
export const Close = Base.Close

export function Drawer({ open, close, style, children }: { open: boolean; close: () => void; style?: stylex.StyleXStyles; children: ReactNode }) {
  const phone = useMediaQuery(screens.phone, { noSsr: true })

  return (
    <Base.Root open={open} onOpenChange={(open) => !open && close()} swipeDirection={phone ? 'down' : 'right'}>
      <Base.VirtualKeyboardProvider>
        <Base.Portal>
          <Base.Backdrop {...stylex.props(styles.cover, styles.backdrop)} />
          <Base.Viewport {...stylex.props(styles.cover, styles.viewport)}>
            <Base.Popup {...stylex.props(styles.popup, phone ? styles.sheet : styles.panel, style)}>
              <Base.Content>{children}</Base.Content>
            </Base.Popup>
          </Base.Viewport>
        </Base.Portal>
      </Base.VirtualKeyboardProvider>
    </Base.Root>
  )
}

const ease = 'cubic-bezier(0.32, 0.72, 0, 1)'

const styles = stylex.create({
  cover: {
    position: 'fixed',
    inset: 0,
    zIndex: 2,
  },
  backdrop: {
    backgroundColor: drawer.cover,
    opacity: {
      default: 'calc(1 - var(--drawer-swipe-progress))',
      ':is([data-starting-style], [data-ending-style])': 0,
    },
    transitionProperty: 'opacity',
    transitionDuration: { default: drawer.speed, ':is([data-swiping])': '0ms' },
    transitionTimingFunction: ease,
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
    transitionDuration: { default: drawer.speed, ':is([data-swiping])': '0ms' },
    transitionTimingFunction: ease,
  },
  panel: {
    maxWidth: drawer.width,
    height: '100%',
    padding: drawer.panel,
    boxShadow: drawer.right,
    transform: {
      default: 'translateX(var(--drawer-swipe-movement-x))',
      ':is([data-starting-style], [data-ending-style])': 'translateX(100%)',
    },
  },
  sheet: {
    maxHeight: drawer.height,
    paddingTop: drawer.sheet,
    paddingInline: drawer.sheet,
    paddingBottom: `calc(${drawer.foot} + env(safe-area-inset-bottom, 0px))`,
    boxShadow: drawer.bottom,
    transform: {
      default: 'translateY(var(--drawer-swipe-movement-y))',
      ':is([data-starting-style], [data-ending-style])': 'translateY(100%)',
    },
  },
})
