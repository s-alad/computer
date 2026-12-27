import { NumberField } from '@base-ui/react/number-field'
import * as stylex from '@stylexjs/stylex'

export function NumberInput({ style, ...props }: Omit<NumberField.Root.Props, 'style' | 'className'> & { style?: stylex.StyleXStyles }) {
  return (
    <NumberField.Root {...props} {...stylex.props(styles.root)}>
      <NumberField.Input {...stylex.props(style)} />
    </NumberField.Root>
  )
}

const styles = stylex.create({
  root: { display: 'contents' },
})
