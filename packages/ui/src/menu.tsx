import { authClient } from '@salad/auth/client'
import { fonts } from '@salad/fonts/fonts.stylex'
import * as stylex from '@stylexjs/stylex'
import { useState } from 'react'
import { Drawer } from './drawer'
import mark from './mark.svg'
import { settings } from './settings'
import { menu } from './tokens.stylex'

const here = settings.apps.find((app) => location.host.startsWith(`${app}.`)) ?? settings.home
const root = location.host.replace(`${here}.`, '')

export function Menu() {
  const { data: session } = authClient.useSession()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  if (!session) return location.hostname

  return (
    <>
      <button onClick={() => setOpen(true)} {...stylex.props(styles.name)}>
        {location.hostname}
      </button>
      <Drawer side="left" open={open} close={close} style={styles.panel}>
        <nav aria-label="Apps">
          {settings.apps.map((app) => (
            <a key={app} href={app === settings.home ? `//${root}` : `//${app}.${root}`} onClick={close} {...stylex.props(styles.app, app === here && styles.here)}>
              <img src={mark} alt="" {...stylex.props(styles.mark, app !== here && styles.hidden)} />
              {app}
            </a>
          ))}
        </nav>
      </Drawer>
    </>
  )
}

const styles = stylex.create({
  name: {
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    color: 'inherit',
    font: 'inherit',
    letterSpacing: 'inherit',
    textTransform: 'inherit',
    cursor: 'pointer',
  },
  panel: {
    maxWidth: menu.width,
    paddingTop: menu.top,
    paddingInline: 0,
    backgroundColor: menu.ground,
    fontFamily: fonts.mono,
    fontSize: menu.type,
    fontWeight: 700,
    lineHeight: 1,
    letterSpacing: menu.track,
    textTransform: 'uppercase',
  },
  app: {
    display: 'flex',
    alignItems: 'center',
    gap: menu.gap,
    height: menu.row,
    paddingInline: menu.inset,
    color: { default: menu.soft, ':hover': menu.ink },
    backgroundImage: { default: 'none', ':hover': menu.hover },
    textDecoration: 'none',
  },
  here: {
    color: menu.ink,
    backgroundImage: menu.fill,
    boxShadow: menu.glow,
  },
  mark: {
    width: menu.mark,
    height: menu.mark,
  },
  hidden: { visibility: 'hidden' },
})
