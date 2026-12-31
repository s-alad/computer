import { Button } from '@salad/ui/button'
import { Foot, Heading } from '@salad/ui/drawer'
import { Fact } from '@salad/ui/fact'
import { Box, Field, Input, Note, NumberEdit, NumberInput } from '@salad/ui/field'
import { Icon } from '@salad/ui/icon'
import { looks, text, tones } from '@salad/ui/styles'
import { heights, lights, space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { keepPreviousData, useQuery } from '@salad/state/query'
import { useState, type ReactNode } from 'react'
import { Money } from './list'
import { cents, symbol } from './money'
import { settings } from './settings'

export function Search<Found>({
  title,
  scope,
  hint,
  find,
  back,
  empty,
  children,
}: {
  title: string
  scope?: string
  hint: string
  find: (text: string) => Promise<Found[]>
  back: () => void
  empty?: ReactNode
  children: (found: Found) => ReactNode
}) {
  const [typed, setTyped] = useState('')
  const query = typed.trim()
  const found = useQuery({
    queryKey: [title, scope, query],
    queryFn: async ({ signal }) => {
      await new Promise((resolve) => setTimeout(resolve, settings.pause))
      signal.throwIfAborted()
      return find(query)
    },
    enabled: query.length > 0,
    placeholderData: keepPreviousData,
  })

  return (
    <>
      <Heading title={title} back={back} />
      <Box>
        <Icon name="search" style={tones.quiet} />
        <Input autoFocus aria-label={hint} placeholder={hint} value={typed} onChange={(event) => setTyped(event.target.value)} />
      </Box>
      <div {...stylex.props(styles.results)}>
        {query ? found.data?.map(children) : empty}
        <Note>{query && !found.isFetching && (found.isError || found.data?.length === 0) && (found.isError ? settings.notes.lookup : settings.notes.empty)}</Note>
      </div>
    </>
  )
}

const Logo = ({ picture }: { picture: string | null | undefined }) => picture && <img loading="lazy" src={picture} alt="" {...stylex.props(styles.logo)} />

export const Result = ({ picture, name, label, on, pick }: { on?: boolean; picture?: string | undefined; name: string; label?: ReactNode; pick: () => void }) => (
  <button onClick={pick} {...stylex.props(text.name, tones.ink, looks.plain, looks.inline, styles.result, on && looks.chosen)}>
    <Logo picture={picture} />
    <span {...stylex.props(looks.clip, styles.grow)}>{name}</span>
    <span {...stylex.props(text.label, tones.quiet, looks.clip)}>{label}</span>
  </button>
)

export const Picked = ({ label, picture, name, open }: { label: string; picture?: string | null | undefined; name: string | null | undefined; open: () => void }) => (
  <Field label={label}>
    <button type="button" onClick={open} {...stylex.props(text.name, tones.ink, looks.plain, looks.inline, styles.picked)}>
      <Logo picture={picture} />
      <span {...stylex.props(looks.clip, styles.grow)}>{name}</span>
      <Icon name="down" small style={tones.quiet} />
    </button>
  </Field>
)

export const Stack = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.stack)}>{children}</div>

export const Form = ({ title, back, save, children }: { title: string; back?: () => void; save: () => void; children: ReactNode }) => (
  <form action={save}>
    <Heading title={title} back={back} />
    <Stack>{children}</Stack>
  </form>
)

export type Counted = { amount: number | null; change: (amount: number | null) => void } | { amount: number; save: (amount: number) => void }

export function Count({ format, ...props }: Counted & { format: Intl.NumberFormatOptions }) {
  const rules = { required: true, min: 0, step: 'any', format } as const
  return 'save' in props ? <NumberEdit {...rules} value={props.amount} save={props.save} /> : <NumberInput {...rules} value={props.amount} onValueChange={props.change} />
}

export const Value = ({ label = 'Value', children, ...props }: Counted & { label?: string; children?: ReactNode }) => (
  <Field label={label}>
    <span {...stylex.props(text.figure, tones.quiet)}>{symbol}</span>
    <Count format={cents} {...props} />
    {children}
  </Field>
)

export const Total = ({ label = 'Value', amount }: { label?: string; amount: number }) => (
  <Fact label={label}>
    <Money amount={amount} />
  </Fact>
)

export const Boxes = ({ words, children }: { words: string[]; children: ReactNode }) => (
  <div {...stylex.props(styles.boxes, words.every(({ length }) => length <= settings.name.short) && styles.pair)}>{children}</div>
)

export const Remove = ({ pick, busy, label = 'Remove' }: { pick: () => void; busy?: boolean; label?: string }) => (
  <Foot>
    <Button look="line" disabled={busy} onClick={pick} style={tones.warm}>
      {label}
    </Button>
  </Foot>
)

const styles = stylex.create({
  results: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    marginTop: space.medium,
  },
  result: {
    justifyContent: 'space-between',
    gap: space.medium,
    height: heights.large,
    marginInline: `calc(-1 * ${space.large})`,
    paddingInline: space.large,
    backgroundImage: { default: 'none', ':hover': lights.glass },
    boxShadow: { default: 'none', ':hover': lights.gleam },
  },
  logo: {
    flexShrink: 0,
    width: heights.small,
    height: heights.small,
    objectFit: 'contain',
  },
  grow: {
    flexGrow: 1,
    flexBasis: 0,
    textAlign: 'start',
  },
  picked: {
    flexGrow: 1,
    gap: space.small,
    minWidth: 0,
    minHeight: heights.large,
    outlineStyle: 'none',
  },
  boxes: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    columnGap: space.medium,
    rowGap: space.wide,
  },
  pair: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
  stack: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: space.wide,
  },
})
