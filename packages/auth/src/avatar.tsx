import type { CSSProperties } from 'react'
import { authClient } from './client'
import icon from './user-icon.png'

const box: CSSProperties = {
  position: 'fixed',
  top: '28px',
  right: '28px',
  width: 'clamp(26px, 3vw, 40px)',
  height: 'clamp(26px, 3vw, 40px)',
  borderRadius: '2px',
  borderWidth: '1px',
  borderStyle: 'solid',
  objectFit: 'cover',
  cursor: 'pointer',
}

const guest: CSSProperties = {
  borderColor: 'rgba(255, 255, 255, 0.85)',
  boxShadow: '0 0 10px rgba(255, 255, 255, 0.5), 0 0 3px rgba(255, 255, 255, 0.65)',
}

const authed: CSSProperties = {
  borderColor: 'rgba(74, 158, 255, 0.95)',
  boxShadow: '0 0 12px rgba(74, 158, 255, 0.6), 0 0 3px rgba(140, 190, 255, 0.7)',
}

export function Avatar() {
  const { data: session } = authClient.useSession()

  async function onClick() {
    if (session) {
      await authClient.signOut()
      return
    }
    const res = await authClient.signIn.passkey()
    if (res?.error) await authClient.passkey.addPasskey({ createSession: true })
  }

  return (
    <img
      src={icon}
      alt="user"
      title={session?.user.name ?? ''}
      onClick={onClick}
      style={{ ...box, ...(session ? authed : guest) }}
    />
  )
}
