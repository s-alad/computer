import { Button } from '@salad/ui/button'
import { Heading } from '@salad/ui/drawer'
import { Fact } from '@salad/ui/fact'
import { Box, Field, Input, Note, NumberEdit, NumberInput } from '@salad/ui/field'
import { Icon } from '@salad/ui/icon'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, heights, lights, lines, space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { keepPreviousData, useQuery } from '@salad/state/query'
import { useState, type ReactNode } from 'react'
import { branded } from './client'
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

export const Result = ({ site, picture = site && branded(site), name, label, pick }: { site?: string; picture?: string | undefined; name: string; label?: ReactNode; pick: () => void }) => (
  <button onClick={pick} {...stylex.props(text.name, tones.ink, looks.plain, looks.inline, styles.result)}>
    <Logo picture={picture} />
    <span {...stylex.props(looks.clip, styles.grow)}>{name}</span>
    <span {...stylex.props(text.label, tones.quiet, looks.clip)}>{label}</span>
  </button>
)

export const Way = ({ name, hint, pick }: { name: string; hint: string; pick: () => void }) => (
  <button onClick={pick} {...stylex.props(text.name, tones.ink, looks.plain, looks.inline, styles.way)}>
    {name}
    <span {...stylex.props(text.label, tones.quiet)}>{hint}</span>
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
  <form
    onSubmit={(event) => {
      event.preventDefault()
      save()
    }}
  >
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

export const Remove = ({ pick, busy, label = 'Remove' }: { pick: () => void; busy?: boolean; label?: string }) => (
  <Button look="warm" disabled={busy} onClick={pick}>
    {label}
  </Button>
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
  way: {
    justifyContent: 'space-between',
    gap: space.medium,
    width: '100%',
    height: heights.large,
    borderTopWidth: lines.thin,
    borderTopStyle: 'solid',
    borderTopColor: { default: colors.faint, ':first-of-type': colors.strong },
  },
  picked: {
    flexGrow: 1,
    gap: space.small,
    minWidth: 0,
    minHeight: heights.large,
    outlineStyle: 'none',
  },
  stack: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: space.wide,
  },
})
