import { Toast } from '@base-ui/react/toast'
import * as stylex from '@stylexjs/stylex'
import { Button } from './button'
import { Icon } from './icon'
import { looks, text, tones } from './styles'
import { toasts } from './toast'
import { colors, heights, motion, page, screens, space } from './tokens.stylex'

export const Toasts = () => (
  <Toast.Provider toastManager={toasts}>
    <Toast.Portal>
      <Toast.Viewport {...stylex.props(styles.list)}>
        <List />
      </Toast.Viewport>
    </Toast.Portal>
  </Toast.Provider>
)

const List = () =>
  Toast.useToastManager().toasts.map((toast) => (
    <Toast.Root key={toast.id} toast={toast} swipeDirection={['up', 'right']} {...stylex.props(toast.type === 'saved' ? looks.chosen : looks.alert, styles.toast)}>
      <Toast.Content {...stylex.props(styles.content)}>
        <Toast.Title {...stylex.props(text.name, tones.ink, styles.title)} />
        <Toast.Action render={<Button look="line" small />} />
        <Toast.Close render={<Button look="bare" aria-label="Close" />}>
          <Icon name="close" />
        </Toast.Close>
      </Toast.Content>
    </Toast.Root>
  ))

const styles = stylex.create({
  list: {
    position: 'fixed',
    zIndex: 3,
    top: { default: 'auto', [screens.phone]: space.large },
    bottom: { default: space.huge, [screens.phone]: 'auto' },
    right: { default: space.huge, [screens.phone]: space.large },
    width: { default: page.column, [screens.phone]: `calc(100% - 2 * ${space.large})` },
    display: 'grid',
    gap: space.small,
  },
  toast: {
    backgroundColor: colors.ground,
    opacity: { default: 1, ':is([data-starting-style], [data-ending-style])': 0 },
    transform: 'translate(var(--toast-swipe-movement-x), var(--toast-swipe-movement-y))',
    transitionProperty: 'opacity, transform',
    transitionDuration: { default: motion.speed, ':is([data-swiping])': '0ms' },
    transitionTimingFunction: motion.ease,
  },
  content: {
    display: 'flex',
    alignItems: 'center',
    gap: space.medium,
    minHeight: heights.large,
    paddingInline: space.large,
  },
  title: {
    flexGrow: 1,
    margin: 0,
  },
})
