import { authClient, github } from '@salad/auth/client'
import { fonts } from '@salad/fonts/fonts.stylex'
import * as stylex from '@stylexjs/stylex'
import { useState } from 'react'
import { Close, Drawer, Title } from './drawer'
import { account } from './tokens.stylex'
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
const day = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })

export function Account() {
  const { data: session } = authClient.useSession()
  const [open, setOpen] = useState(Boolean(failed))
  const close = () => setOpen(false)

  return (
    <>
      <button aria-label={session ? 'Your account' : 'Sign in'} onClick={() => setOpen(true)} {...stylex.props(styles.avatar, session && styles.member)}>
        <img src={icon} alt="" {...stylex.props(styles.icon)} />
      </button>
      <Drawer open={open} close={close} style={styles.panel}>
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
        <Note text={note} />
        <button onClick={enter} {...stylex.props(styles.label, styles.button, styles.primary)}>
          Use a passkey
        </button>
        <button onClick={github} {...stylex.props(styles.label, styles.button, styles.second)}>
          Continue with GitHub
        </button>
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
      <p {...stylex.props(styles.label, styles.line)}>
        Email
        <span {...stylex.props(styles.email)}>{email}</span>
      </p>
      <p {...stylex.props(styles.label, styles.line)}>Passkeys</p>
      {passkeys?.length === 0 && <p {...stylex.props(styles.none)}>None yet</p>}
      {passkeys
        ?.toSorted((a, b) => Number(a.createdAt) - Number(b.createdAt))
        .map(({ id, name, createdAt }) => (
          <div key={id} {...stylex.props(styles.passkey)}>
            <label {...stylex.props(styles.label, styles.words)}>
              <input
                aria-label="Name"
                defaultValue={name ?? ''}
                placeholder="Passkey"
                onKeyDown={({ key, currentTarget }) => key === 'Enter' && currentTarget.blur()}
                onBlur={({ target }) => {
                  const next = target.value.trim()
                  if (next && next !== name) authClient.passkey.updatePasskey({ id, name: next })
                  else target.value = name ?? ''
                }}
                {...stylex.props(styles.name)}
              />
              Added {day.format(createdAt)}
            </label>
            <button aria-label="Remove" onClick={() => authClient.passkey.deletePasskey({ id })} {...stylex.props(styles.plain, styles.remove)}>
              <Cross />
            </button>
          </div>
        ))}
      <div {...stylex.props(styles.actions, styles.below)}>
        <Note text={notes[code]} />
        <button onClick={stale ? github : add} {...stylex.props(styles.label, styles.button, styles.primary)}>
          {stale ? 'Continue with GitHub' : 'Add a passkey'}
        </button>
        <button onClick={leave} {...stylex.props(styles.label, styles.button, styles.leave)}>
          Sign out
        </button>
      </div>
    </>
  )
}

const Heading = ({ title }: { title: string }) => (
  <div {...stylex.props(styles.heading)}>
    <Title {...stylex.props(styles.title)}>{title}</Title>
    <Close aria-label="Close" {...stylex.props(styles.plain)}>
      <Cross />
    </Close>
  </div>
)

const Note = ({ text }: { text: string | null | undefined }) =>
  text && (
    <p role="alert" {...stylex.props(styles.label, styles.note)}>
      {text}
    </p>
  )

const Cross = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" {...stylex.props(styles.cross)}>
    <path d="M5 5l14 14M19 5L5 19" />
  </svg>
)

const styles = stylex.create({
  avatar: {
    position: 'fixed',
    top: account.edge,
    right: account.edge,
    boxSizing: 'border-box',
    width: account.avatar,
    height: account.avatar,
    padding: 0,
    borderWidth: account.line,
    borderStyle: 'solid',
    borderColor: account.guest,
    borderRadius: account.corner,
    backgroundColor: 'transparent',
    boxShadow: account.guestglow,
    cursor: 'pointer',
  },
  member: {
    borderColor: account.member,
    boxShadow: account.memberglow,
  },
  icon: {
    display: 'block',
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  panel: {
    backgroundColor: account.ground,
    color: account.ink,
    fontFamily: fonts.display,
  },
  heading: {
    display: 'flex',
    alignItems: 'center',
    height: account.heading,
    marginBottom: account.under,
  },
  title: {
    flexGrow: 1,
    margin: 0,
    fontWeight: 400,
    fontSize: account.title,
    lineHeight: 1.1,
    letterSpacing: account.tight,
  },
  label: {
    color: account.quiet,
    fontFamily: fonts.mono,
    fontSize: account.label,
    lineHeight: 1,
    letterSpacing: account.track,
    textTransform: 'uppercase',
  },
  note: {
    margin: 0,
    color: account.warm,
    lineHeight: 1.5,
  },
  actions: {
    display: 'grid',
    gap: account.gap,
  },
  below: { marginTop: account.over },
  button: {
    height: account.button,
    padding: 0,
    borderWidth: 0,
    fontWeight: 700,
    cursor: 'pointer',
  },
  primary: {
    backgroundColor: account.accent,
    color: account.ground,
  },
  second: {
    borderWidth: account.line,
    borderStyle: 'solid',
    borderColor: account.strong,
    backgroundColor: 'transparent',
    color: account.ink,
  },
  leave: {
    justifySelf: 'center',
    paddingInline: account.inset,
    backgroundColor: 'transparent',
    color: account.warm,
  },
  line: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: account.over,
    height: account.button,
    margin: 0,
    borderTopWidth: account.line,
    borderTopStyle: 'solid',
    borderTopColor: account.strong,
  },
  email: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    color: account.soft,
    fontSize: account.email,
    lineHeight: 1.4,
    letterSpacing: 'normal',
    textTransform: 'none',
  },
  none: {
    display: 'flex',
    alignItems: 'center',
    height: account.button,
    margin: 0,
    color: account.quiet,
    fontSize: account.name,
    lineHeight: 1,
  },
  passkey: {
    display: 'flex',
    alignItems: 'center',
    height: account.row,
    marginInline: `calc(-1 * ${account.inset})`,
    paddingInlineStart: account.inset,
    backgroundImage: { default: 'none', ':focus-within': account.fill },
    boxShadow: { default: 'none', ':focus-within': account.glow },
  },
  words: {
    display: 'grid',
    flexGrow: 1,
    gap: account.near,
    minWidth: 0,
  },
  name: {
    width: '100%',
    padding: 0,
    borderWidth: 0,
    outlineStyle: 'none',
    backgroundColor: 'transparent',
    color: { default: account.ink, '::placeholder': account.ink },
    fontFamily: fonts.display,
    fontSize: account.name,
    lineHeight: 1.3,
    letterSpacing: account.loose,
    textOverflow: 'ellipsis',
  },
  plain: {
    display: 'inline-flex',
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    color: account.quiet,
    cursor: 'pointer',
  },
  remove: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingInline: account.inset,
  },
  cross: {
    width: account.cross,
    height: account.cross,
  },
})
