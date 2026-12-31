import { Combobox } from '@base-ui/react/combobox'
import * as stylex from '@stylexjs/stylex'
import { useRef, useState, type ReactNode } from 'react'
import { Icon } from './icon'
import { looks, text, tones } from './styles'
import { colors, heights, lights, lines, motion, screens, space } from './tokens.stylex'

type Item = { value: string; label: string; lead: ReactNode; side: ReactNode }

export type Found = { label: string; items: Item[] }[]

export function Find({ find, on, flip, hint, children }: { find: (typed: string) => Found; on: string[]; flip: (value: string) => void; hint: string; children: ReactNode }) {
  const [typed, setTyped] = useState('')
  const [open, setOpen] = useState(false)
  const line = useRef<HTMLDivElement>(null)

  return (
    <Combobox.Root
      multiple
      autoHighlight
      filter={null}
      items={find(typed.trim())}
      value={on}
      onValueChange={(next, { reason }) => reason === 'item-press' && flip(next.find((value) => !on.includes(value)) ?? on.find((value) => !next.includes(value))!)}
      open={open}
      onOpenChange={setOpen}
      inputValue={typed}
      onInputValueChange={setTyped}
    >
      <div ref={line} {...stylex.props(styles.line)}>
        {children}
        <Combobox.InputGroup {...stylex.props(looks.inline, styles.field, (open || typed !== '') && styles.open)}>
          <Icon name="search" style={tones.quiet} />
          <Combobox.Input aria-label={hint} placeholder={open ? hint : 'Find'} {...stylex.props(text.label, tones.ink, styles.input)} />
        </Combobox.InputGroup>
      </div>
      <Combobox.Portal>
        <Combobox.Positioner anchor={line} sideOffset={4} {...stylex.props(styles.over)}>
          <Combobox.Popup {...stylex.props(styles.popup)}>
            <Combobox.List>
              {({ label, items }: Found[number]) => (
                <Combobox.Group key={label} items={items}>
                  <Combobox.GroupLabel {...stylex.props(text.label, tones.quiet, styles.head)}>{label}</Combobox.GroupLabel>
                  <Combobox.Collection>
                    {({ value, label, lead, side }: Item) => (
                      <Combobox.Item key={value} value={value} {...stylex.props(styles.item, on.includes(value) && looks.chosen)}>
                        <span {...stylex.props(styles.lead)}>{lead}</span>
                        <span {...stylex.props(text.action, tones.ink, looks.clip, styles.name)}>{label}</span>
                        {side}
                      </Combobox.Item>
                    )}
                  </Combobox.Collection>
                </Combobox.Group>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  )
}

const styles = stylex.create({
  line: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    minHeight: heights.medium,
  },
  field: {
    position: 'absolute',
    insetInlineEnd: 0,
    gap: space.small,
    boxSizing: 'border-box',
    width: { default: `calc(${heights.medium} + ${space.wide})`, [screens.phone]: heights.medium },
    height: heights.medium,
    paddingInlineStart: space.medium,
    paddingInlineEnd: { default: 0, [screens.phone]: space.medium },
    backgroundColor: colors.ground,
    boxShadow: { default: 'none', ':focus-within': lights.glow },
    cursor: 'text',
    transitionProperty: 'width',
    transitionDuration: motion.speed,
    transitionTimingFunction: motion.ease,
  },
  open: {
    width: '100%',
    paddingInlineEnd: space.medium,
    backgroundImage: lights.glass,
  },
  input: {
    flexGrow: 1,
    width: 0,
    minWidth: 0,
    padding: 0,
    borderWidth: 0,
    outlineStyle: 'none',
    backgroundColor: 'transparent',
    '::placeholder': { color: colors.quiet },
  },
  over: { zIndex: 1 },
  popup: {
    boxSizing: 'border-box',
    width: 'var(--anchor-width)',
    maxHeight: 'var(--available-height)',
    overflowY: 'auto',
    overscrollBehavior: 'contain',
    outlineStyle: 'none',
    borderWidth: lines.thin,
    borderStyle: 'solid',
    borderColor: colors.strong,
    backgroundColor: colors.ground,
  },
  head: {
    display: 'flex',
    alignItems: 'center',
    height: heights.small,
    paddingInline: space.medium,
    backgroundColor: colors.band,
  },
  item: {
    display: 'flex',
    alignItems: 'center',
    gap: space.medium,
    height: heights.medium,
    paddingInline: space.medium,
    outlineStyle: 'none',
    cursor: 'pointer',
    backgroundImage: { default: 'none', ':is([data-highlighted])': lights.glass },
    boxShadow: { default: 'none', ':is([data-highlighted])': lights.gleam },
  },
  lead: {
    display: 'grid',
    placeItems: 'center',
    flexShrink: 0,
    width: space.wide,
  },
  name: { flexGrow: 1 },
})
