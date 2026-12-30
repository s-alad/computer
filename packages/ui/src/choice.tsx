import { Toggle } from '@base-ui/react/toggle'
import { ToggleGroup } from '@base-ui/react/toggle-group'
import * as stylex from '@stylexjs/stylex'
import type { ReactNode } from 'react'
import { looks, text, tones } from './styles'
import { colors, heights, lines, space } from './tokens.stylex'

type Group<Key extends string> = {
  label: string
  options: { key: Key; label: ReactNode; name?: string }[]
  boxed?: boolean
  style?: stylex.StyleXStyles
}

type Many<Key extends string> = Group<Key> & { value: Key[]; change: (keys: Key[]) => void }

export const Choice = <Key extends string>({ value, change, ...props }: Group<Key> & { value: Key | undefined; change: (key: Key) => void }) => (
  <Pick {...props} value={value === undefined ? [] : [value]} change={([key]) => key !== undefined && change(key)} />
)

export const Choices = <Key extends string>(props: Many<Key>) => <Pick {...props} multiple />

const Pick = <Key extends string>({ label, options, value, change, multiple = false, boxed, style }: Many<Key> & { multiple?: boolean }) => (
  <ToggleGroup aria-label={label} multiple={multiple} value={value} onValueChange={change} {...stylex.props(styles.group, boxed && styles.boxes, style)}>
    {options.map(({ key, label, name }) => (
      <Toggle
        key={key}
        value={key}
        aria-label={name}
        {...stylex.props(text.action, tones.quiet, looks.plain, looks.tab, name !== undefined && styles.square, boxed && styles.box, value.includes(key) && looks.chosen, boxed && value.includes(key) && styles.lit)}
      >
        {label}
      </Toggle>
    ))}
  </ToggleGroup>
)

const styles = stylex.create({
  group: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: space.tiny,
  },
  boxes: {
    display: 'grid',
    gridAutoFlow: 'column',
    gridAutoColumns: 'minmax(0, 1fr)',
    gap: space.small,
  },
  box: {
    justifyContent: 'space-between',
    height: heights.medium,
    paddingInline: space.medium,
    borderWidth: lines.thin,
    borderStyle: 'solid',
    borderColor: colors.faint,
    outlineOffset: `calc(-1 * ${lines.mid})`,
  },
  lit: {
    borderColor: 'transparent',
    backgroundOrigin: 'border-box',
  },
  square: {
    justifyContent: 'center',
    width: heights.small,
    paddingInline: 0,
  },
})
