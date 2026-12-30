import { authClient } from '@salad/auth/client'
import * as stylex from '@stylexjs/stylex'
import { useState } from 'react'
import { Drawer } from './drawer'
import mark from './mark.svg'
import { settings } from './settings'
import { looks, text } from './styles'
import { colors, heights, icons, lights, panel, space } from './tokens.stylex'

const here = settings.apps.find((app) => location.host.startsWith(`${app}.`)) ?? settings.home
const root = location.host.replace(`${here}.`, '')

export function Menu() {
  const { data: session } = authClient.useSession()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  if (!session) return <span {...stylex.props(looks.clip)}>{location.hostname}</span>

  return (
    <>
      <button onClick={() => setOpen(true)} {...stylex.props(looks.plain, looks.clip, styles.name)}>
        {location.hostname}
      </button>
      <Drawer side="left" open={open} close={close} style={styles.panel}>
        <nav aria-label="Apps">
          {settings.apps.map((app) => (
            <a key={app} href={app === settings.home ? `//${root}` : `//${app}.${root}`} onClick={close} {...stylex.props(text.menu, styles.app, app === here && looks.chosen)}>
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
    color: 'inherit',
    font: 'inherit',
    letterSpacing: 'inherit',
    textTransform: 'inherit',
  },
  panel: {
    maxWidth: `min(${panel.menu}, 100vw - ${space.vast})`,
    paddingTop: `calc(${heights.medium} + ${space.huge})`,
    paddingInline: 0,
  },
  app: {
    display: 'flex',
    alignItems: 'center',
    gap: space.small,
    height: heights.medium,
    paddingInline: space.wide,
    color: { default: colors.soft, ':hover': colors.ink },
    backgroundImage: { default: 'none', ':hover': lights.glass },
    textDecoration: 'none',
  },
  mark: {
    width: icons.small,
    height: icons.small,
  },
  hidden: { visibility: 'hidden' },
})
