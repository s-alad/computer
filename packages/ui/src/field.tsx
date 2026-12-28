import { NumberField } from '@base-ui/react/number-field'
import * as stylex from '@stylexjs/stylex'
import type { ComponentProps, ReactNode } from 'react'
import { Icon } from './icon'
import { text, tones } from './styles'
import { colors, heights, lights, space } from './tokens.stylex'

type Plain<Tag extends 'input' | 'textarea' | 'select'> = Omit<ComponentProps<Tag>, 'style' | 'className'> & { style?: stylex.StyleXStyles }

export const Box = ({ small, children }: { small?: boolean; children: ReactNode }) => <label {...stylex.props(styles.box, small && styles.small)}>{children}</label>

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label {...stylex.props(styles.field)}>
    <span {...stylex.props(text.label, tones.quiet)}>{label}</span>
    <span {...stylex.props(styles.box)}>{children}</span>
  </label>
)

export const Fields = ({ label, children }: { label: string; children: ReactNode }) => (
  <fieldset {...stylex.props(styles.field)}>
    <legend {...stylex.props(text.label, tones.quiet, styles.legend)}>{label}</legend>
    {children}
  </fieldset>
)

export const Input = ({ style, ...props }: Plain<'input'>) => <input autoComplete="off" {...props} {...stylex.props(text.name, tones.ink, styles.input, style)} />

export const Area = ({ style, ...props }: Plain<'textarea'>) => <textarea {...props} {...stylex.props(text.name, tones.ink, styles.input, styles.area, style)} />

export const Select = ({ style, ...props }: Plain<'select'>) => (
  <>
    <select {...props} {...stylex.props(text.name, tones.ink, styles.input, styles.select, style)} />
    <Icon name="down" small style={tones.quiet} />
  </>
)

export const NumberInput = (props: Omit<NumberField.Root.Props, 'style' | 'className'>) => (
  <NumberField.Root {...props} {...stylex.props(styles.contents)}>
    <NumberField.Input {...stylex.props(text.figure, tones.ink, styles.input)} />
  </NumberField.Root>
)

export const Note = ({ children }: { children: ReactNode }) =>
  children && (
    <p role="alert" {...stylex.props(text.label, tones.warm, styles.note)}>
      {children}
    </p>
  )

const styles = stylex.create({
  field: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: space.small,
    margin: 0,
    padding: 0,
    borderWidth: 0,
  },
  legend: {
    marginBottom: space.small,
    padding: 0,
  },
  box: {
    display: 'flex',
    alignItems: 'center',
    gap: space.small,
    boxSizing: 'border-box',
    minHeight: heights.large,
    paddingInline: space.large,
    backgroundImage: lights.glass,
    boxShadow: { default: lights.gleam, ':focus-within': lights.glow },
  },
  small: {
    minHeight: heights.medium,
    paddingInline: space.medium,
  },
  input: {
    flexGrow: 1,
    alignSelf: 'stretch',
    minWidth: 0,
    width: 0,
    padding: 0,
    borderWidth: 0,
    outlineStyle: 'none',
    backgroundColor: 'transparent',
    '::placeholder': { color: colors.quiet },
  },
  area: {
    minHeight: '2lh',
    marginBlock: space.large,
    fieldSizing: 'content',
    resize: 'none',
  },
  select: {
    appearance: 'none',
    colorScheme: 'dark',
    cursor: 'pointer',
  },
  contents: { display: 'contents' },
  note: { margin: 0 },
})
