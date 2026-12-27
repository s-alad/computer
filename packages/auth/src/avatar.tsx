import { useRef } from 'react'
import type { CSSProperties } from 'react'
import { authClient, enter } from './client'
import icon from './user-icon.png'

const hold = 500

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
  userSelect: 'none',
  WebkitTouchCallout: 'none',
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
  const pressed = useRef(0)

  return (
    <img
      src={icon}
      alt="user"
      title={session?.user.name ?? ''}
      draggable={false}
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        pressed.current = event.timeStamp
      }}
      onPointerUp={(event) =>
        session ? authClient.signOut() : enter(event.shiftKey || event.timeStamp - pressed.current > hold)
      }
      style={{ ...box, ...(session ? authed : guest) }}
    />
  )
}
