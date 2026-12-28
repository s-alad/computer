import { Button } from '@salad/ui/button'
import { Heading } from '@salad/ui/drawer'
import { Fact } from '@salad/ui/fact'
import { Box, Field, Input, Note, NumberInput } from '@salad/ui/field'
import { Icon } from '@salad/ui/icon'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, heights, lights, lines, space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { branded } from './client'
import { cents, money, symbol } from './money'
import { settings } from './settings'

export function Search<Found>({
  title,
  hint,
  find,
  back,
  empty,
  children,
}: {
  title: string
  hint: string
  find: (text: string) => Promise<Found[]>
  back: () => void
  empty?: ReactNode
  children: (found: Found) => ReactNode
}) {
  const [typed, setTyped] = useState('')
  const query = typed.trim()
  const found = useQuery({
    queryKey: [title, query],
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
        <Icon name="search" />
        <Input autoFocus aria-label={hint} placeholder={hint} value={typed} onChange={(event) => setTyped(event.target.value)} />
      </Box>
      <div {...stylex.props(styles.results)}>
        {query ? found.data?.map(children) : empty}
        <Note>{query && !found.isFetching && (found.isError || found.data?.length === 0) && (found.isError ? settings.notes.lookup : settings.notes.empty)}</Note>
      </div>
    </>
  )
}

const Logo = ({ picture }: { picture: string | null | undefined }) => picture && <img src={picture} alt="" {...stylex.props(styles.logo)} />

export const Result = ({ site, name, label, pick }: { site?: string; name: string; label?: string; pick: () => void }) => (
  <button onClick={pick} {...stylex.props(text.name, tones.ink, looks.plain, looks.inline, styles.result)}>
    <Logo picture={site && branded(site)} />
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

export const Stack = ({ tight, children }: { tight?: boolean; children: ReactNode }) => <div {...stylex.props(styles.stack, tight && styles.tight)}>{children}</div>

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

export const Value = ({
  label = 'Value',
  amount,
  change,
  children,
}: {
  label?: string
  amount: number | null
  change: (amount: number | null) => void
  children?: ReactNode
}) => (
  <Field label={label}>
    <span {...stylex.props(text.figure, tones.quiet)}>{symbol}</span>
    <NumberInput required min={0} step="any" format={cents} value={amount} onValueChange={change} />
    {children}
  </Field>
)

export const Total = ({ label = 'Value', amount }: { label?: string; amount: number }) => <Fact label={label}>{money(amount)}</Fact>

export const Save = ({ label, pending, note }: { label: string; pending: boolean; note: string | false | null | undefined }) => (
  <>
    <Note>{note}</Note>
    <Button type="submit" disabled={pending}>
      {label}
    </Button>
  </>
)

export const Remove = ({ remove, label = 'Remove' }: { remove: { mutate: () => void; isPending: boolean }; label?: string }) => (
  <Button look="warm" disabled={remove.isPending} onClick={() => remove.mutate()}>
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
  },
  stack: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: space.wide,
  },
  tight: { gap: space.small },
})
