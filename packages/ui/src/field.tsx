import { NumberField } from '@base-ui/react/number-field'
import * as stylex from '@stylexjs/stylex'
import { useState, type ComponentProps, type FocusEvent, type KeyboardEvent, type ReactNode } from 'react'
import { Icon } from './icon'
import { text, tones } from './styles'
import { colors, heights, icons, lights, space } from './tokens.stylex'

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
    <Icon name="down" small style={[tones.quiet, styles.arrow]} />
  </>
)

export const NumberInput = (props: Omit<NumberField.Root.Props, 'style' | 'className'>) => (
  <NumberField.Root {...props} {...stylex.props(styles.contents)}>
    <NumberField.Input onKeyDown={(event) => ['ArrowUp', 'ArrowDown', 'Home'].includes(event.key) && event.preventBaseUIHandler()} {...stylex.props(text.figure, tones.ink, styles.input)} />
  </NumberField.Root>
)

export function TextEdit({
  value,
  save,
  tall,
  optional,
  ...props
}: { value: string; save: (value: string) => void; tall?: boolean; optional?: boolean } & Pick<Plain<'input'>, 'aria-label' | 'placeholder' | 'maxLength' | 'style'>) {
  const edit = {
    ...props,
    defaultValue: value,
    onKeyDown: (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        event.currentTarget.value = value
      }
      if (event.key === 'Escape' || (event.key === 'Enter' && !tall)) event.currentTarget.blur()
    },
    onBlur: ({ target }: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const next = target.value.trim()
      if (next === value || (!next && !optional)) target.value = value
      else save(next)
    },
  }
  return tall ? <Area key={value} {...edit} /> : <Input key={value} {...edit} />
}

export function NumberEdit({ value, save, ...props }: Omit<ComponentProps<typeof NumberInput>, 'value'> & { value: number; save: (value: number) => void }) {
  const [turn, setTurn] = useState(0)
  const reset = () => setTurn(turn + 1)

  return (
    <NumberInput
      key={`${value} ${turn}`}
      {...props}
      defaultValue={value}
      onValueCommitted={(next) => (next === null ? reset() : next !== value && save(next))}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          reset()
        }
        if (event.key === 'Enter') (event.target as HTMLElement).blur()
      }}
    />
  )
}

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
    marginInlineStart: `calc(-1 * ${space.large})`,
    marginInlineEnd: `calc(-1 * (${space.small} + ${icons.small} + ${space.large}))`,
    paddingInlineStart: space.large,
    paddingInlineEnd: `calc(${space.small} + ${icons.small} + ${space.large})`,
  },
  arrow: { pointerEvents: 'none' },
  contents: { display: 'contents' },
  note: { margin: 0 },
})
