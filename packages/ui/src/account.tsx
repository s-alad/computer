import { authClient, github } from '@salad/auth/client'
import * as stylex from '@stylexjs/stylex'
import { useState } from 'react'
import { Button } from './button'
import { Drawer, Heading } from './drawer'
import { Fact } from './fact'
import { Note } from './field'
import { Icon } from './icon'
import { looks, text, tones } from './styles'
import { toast } from './toast'
import { colors, heights, lights, lines, page, space } from './tokens.stylex'
import icon from './user-icon.png'

const notes: Record<string, string> = {
  refused: 'That GitHub account has no access here',
  PASSKEY_NOT_FOUND: 'That passkey was removed. Use GitHub.',
  SESSION_NOT_FRESH: 'Check in with GitHub, then add it',
  ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED: 'This device already has a passkey',
}
const failed = new URLSearchParams(location.search).get('error')
if (failed) history.replaceState(null, '', location.pathname)
const reason = (error: object | null | undefined) => (error && 'code' in error ? String(error.code) : '')
const check = ({ error }: { error: unknown }) => error && toast()
const day = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })

export function Account() {
  const { data: session } = authClient.useSession()
  const [open, setOpen] = useState(Boolean(failed))
  const close = () => setOpen(false)

  return (
    <>
      <button aria-label={session ? 'Your account' : 'Sign in'} onClick={() => setOpen(true)} {...stylex.props(looks.plain, styles.avatar, session ? tones.accent : styles.guest)}>
        <img src={icon} alt="" {...stylex.props(styles.icon)} />
      </button>
      <Drawer open={open} close={close}>
        {session ? <Passkeys email={session.user.email} close={close} /> : <Enter close={close} />}
      </Drawer>
    </>
  )
}

function Enter({ close }: { close: () => void }) {
  const [note, setNote] = useState(failed && (notes[failed] ?? 'GitHub did not finish signing you in'))
  const enter = async () => {
    const { error } = await authClient.signIn.passkey()
    if (!error) return close()
    setNote(notes[reason(error)] ?? null)
  }

  return (
    <>
      <Heading title="Sign in" />
      <div {...stylex.props(styles.actions)}>
        <Note>{note}</Note>
        <Button onClick={enter}>Use a passkey</Button>
        <Button look="line" onClick={github}>
          Continue with GitHub
        </Button>
      </div>
    </>
  )
}

function Passkeys({ email, close }: { email: string; close: () => void }) {
  const { data: passkeys } = authClient.useListPasskeys()
  const [code, setCode] = useState('')
  const stale = code === 'SESSION_NOT_FRESH'
  const add = async () => setCode(reason((await authClient.passkey.addPasskey()).error))
  const leave = () => {
    close()
    return authClient.signOut()
  }

  return (
    <>
      <Heading title="Account" />
      <Fact label="Email">{email}</Fact>
      <Fact label="Passkeys" />
      {passkeys?.length === 0 && <p {...stylex.props(text.name, tones.quiet, styles.none)}>None yet</p>}
      {passkeys
        ?.toSorted((a, b) => Number(a.createdAt) - Number(b.createdAt))
        .map(({ id, name, createdAt }) => (
          <div key={id} {...stylex.props(styles.passkey)}>
            <label {...stylex.props(text.label, tones.quiet, styles.words)}>
              <input
                aria-label="Name"
                defaultValue={name ?? ''}
                placeholder="Passkey"
                onKeyDown={({ key, currentTarget }) => key === 'Enter' && currentTarget.blur()}
                onBlur={({ target }) => {
                  const next = target.value.trim()
                  if (next && next !== name) authClient.passkey.updatePasskey({ id, name: next }).then(check, () => toast())
                  else target.value = name ?? ''
                }}
                {...stylex.props(text.name, tones.ink, styles.name)}
              />
              Added {day.format(createdAt)}
            </label>
            <Button look="bare" aria-label="Remove" onClick={() => authClient.passkey.deletePasskey({ id }).then(check, () => toast())} style={styles.remove}>
              <Icon name="close" />
            </Button>
          </div>
        ))}
      <div {...stylex.props(styles.actions, styles.below)}>
        <Note>{notes[code]}</Note>
        <Button onClick={stale ? github : add}>{stale ? 'Continue with GitHub' : 'Add a passkey'}</Button>
        <Button look="warm" onClick={leave}>
          Sign out
        </Button>
      </div>
    </>
  )
}

const styles = stylex.create({
  avatar: {
    boxSizing: 'border-box',
    width: page.avatar,
    height: page.avatar,
    borderWidth: lines.thin,
    borderStyle: 'solid',
    borderColor: 'currentColor',
    boxShadow: lights.halo,
  },
  guest: { color: colors.lit },
  icon: {
    display: 'block',
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  actions: {
    display: 'grid',
    gap: space.medium,
  },
  below: { marginTop: space.wide },
  none: {
    display: 'flex',
    alignItems: 'center',
    height: heights.medium,
    margin: 0,
  },
  passkey: {
    display: 'flex',
    alignItems: 'center',
    height: heights.large,
    marginInline: `calc(-1 * ${space.large})`,
    paddingInlineStart: space.large,
    backgroundImage: { default: 'none', ':focus-within': lights.chosen },
    boxShadow: { default: 'none', ':focus-within': lights.glow },
  },
  words: {
    display: 'grid',
    flexGrow: 1,
    gap: space.tiny,
    minWidth: 0,
  },
  name: {
    width: '100%',
    padding: 0,
    borderWidth: 0,
    outlineStyle: 'none',
    backgroundColor: 'transparent',
    '::placeholder': { color: 'inherit' },
    textOverflow: 'ellipsis',
  },
  remove: {
    alignSelf: 'stretch',
    paddingInline: space.large,
  },
})
