import { Tooltip } from '@base-ui/react/tooltip'
import * as stylex from '@stylexjs/stylex'
import { useEffect, useRef, useState, type PointerEvent, type ReactNode, type RefObject } from 'react'
import { settings } from './settings'
import { colors, heights, lights, lines, panel, space } from './tokens.stylex'

export const Tip = Tooltip.Trigger<ReactNode>

const under = ({ clientX, clientY }: PointerEvent) => document.elementFromPoint(clientX, clientY)?.closest('button')?.id

export function Tips({ area, over, style, children }: { area: RefObject<HTMLDivElement | null>; over: (id?: string) => void; style: stylex.StyleXStyles; children: ReactNode }) {
  const [handle] = useState(() => Tooltip.createHandle<ReactNode>())
  const hold = useRef<{ timer?: number; on: boolean }>({ on: false })
  useEffect(() => {
    const node = area.current!
    const still = (event: TouchEvent) => hold.current.on && event.preventDefault()
    node.addEventListener('touchmove', still, { passive: false })
    return () => node.removeEventListener('touchmove', still)
  }, [area])
  const show = (id?: string) => {
    if (id) handle.open(id)
    else handle.close()
    over(id)
  }
  const end = () => {
    clearTimeout(hold.current.timer)
    if (hold.current.on) show()
  }

  return (
    <div
      ref={area}
      onPointerDown={(event) => {
        clearTimeout(hold.current.timer)
        hold.current = {
          on: false,
          ...(event.pointerType === 'touch' && {
            timer: window.setTimeout(() => {
              hold.current.on = true
              show(under(event))
            }, settings.hold),
          }),
        }
      }}
      onPointerMove={(event) => {
        const id = under(event)
        if (event.pointerType === 'mouse' && id !== undefined) over(id)
        if (hold.current.on && id) show(id)
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerLeave={({ pointerType }) => pointerType === 'mouse' && over()}
      onClickCapture={(event) => hold.current.on && event.stopPropagation()}
      onContextMenu={(event) => hold.current.on && event.preventDefault()}
      {...stylex.props(styles.area, style)}
    >
      <Tooltip.Provider delay={0} closeDelay={0}>
        <Tooltip.Root handle={handle} trackCursorAxis="both" disableHoverablePopup>
          {({ payload }) => (
            <>
              {children}
              <Tooltip.Portal>
                <Tooltip.Positioner side="top" align="start" sideOffset={12} {...stylex.props(styles.place)}>
                  <Tooltip.Popup {...stylex.props(styles.card)}>{payload}</Tooltip.Popup>
                </Tooltip.Positioner>
              </Tooltip.Portal>
            </>
          )}
        </Tooltip.Root>
      </Tooltip.Provider>
    </div>
  )
}

const styles = stylex.create({
  area: { userSelect: 'none' },
  place: { zIndex: 3 },
  card: {
    display: 'grid',
    gap: space.tiny,
    minWidth: `calc(4 * ${heights.medium})`,
    maxWidth: panel.menu,
    padding: space.medium,
    backgroundColor: colors.ground,
    outlineWidth: lines.thin,
    outlineStyle: 'solid',
    outlineColor: colors.faint,
    boxShadow: lights.gleam,
  },
})
