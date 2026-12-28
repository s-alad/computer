import * as stylex from '@stylexjs/stylex'
import { Close, Title } from '@salad/ui/drawer'
import { NumberInput } from '@salad/ui/number'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { branded } from './client'
import { cents, money, symbol } from './money'
import { settings } from './settings'
import { shared, styles } from './shared'

export function Heading({ title, back }: { title: string; back?: () => void }) {
  return (
    <div {...stylex.props(styles.heading)}>
      {back && (
        <button type="button" aria-label="Back" onClick={back} {...stylex.props(shared.plain)}>
          <Icon path="M11 5l-7 7 7 7M4 12h16" />
        </button>
      )}
      <Title {...stylex.props(styles.title)}>{title}</Title>
      <Close aria-label="Close" {...stylex.props(shared.plain)}>
        <Icon path="M5 5l14 14M19 5L5 19" />
      </Close>
    </div>
  )
}

export const Icon = ({ path, small }: { path: string; small?: boolean }) => (
  <svg viewBox="0 0 24 24" {...stylex.props(styles.icon, small && styles.small)} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square">
    <path d={path} />
  </svg>
)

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
  const [text, setText] = useState('')
  const query = text.trim()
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
      <label {...stylex.props(styles.box)}>
        <Icon path="M17 10.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 0 1 13 0M15.5 15.5L21 21" />
        <input
          autoFocus
          autoComplete="off"
          aria-label={hint}
          placeholder={hint}
          value={text}
          onChange={(event) => setText(event.target.value)}
          {...stylex.props(styles.input, styles.words)}
        />
      </label>
      <div {...stylex.props(styles.results)}>
        {query ? found.data?.map(children) : empty}
        {query && !found.isFetching && (found.isError || found.data?.length === 0) && (
          <p {...stylex.props(shared.label, styles.note)}>{found.isError ? settings.notes.lookup : settings.notes.empty}</p>
        )}
      </div>
    </>
  )
}

export const Result = ({ site, name, label, pick }: { site?: string; name: string; label?: string; pick: () => void }) => (
  <button onClick={pick} {...stylex.props(shared.plain, styles.result, styles.words)}>
    {site && <img src={branded(site)} alt="" {...stylex.props(styles.tile)} />}
    <span {...stylex.props(styles.found, styles.clip)}>{name}</span>
    <span {...stylex.props(shared.label, styles.clip)}>{label}</span>
  </button>
)

export const Choice = ({ name, hint, pick }: { name: string; hint: string; pick: () => void }) => (
  <button onClick={pick} {...stylex.props(shared.plain, styles.choice, styles.words)}>
    {name}
    <span {...stylex.props(shared.label)}>{hint}</span>
  </button>
)

export const Form = ({ title, back, save, children }: { title: string; back?: () => void; save: () => void; children: ReactNode }) => (
  <form
    onSubmit={(event) => {
      event.preventDefault()
      save()
    }}
  >
    <Heading title={title} {...(back && { back })} />
    <div {...stylex.props(styles.fields)}>{children}</div>
  </form>
)

export const Field = ({ label, tall, children }: { label: string; tall?: boolean; children: ReactNode }) => (
  <label {...stylex.props(styles.field)}>
    <span {...stylex.props(shared.label)}>{label}</span>
    <span {...stylex.props(styles.box, tall && styles.tall)}>{children}</span>
  </label>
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
    <span {...stylex.props(styles.figures, styles.quiet)}>{symbol}</span>
    <NumberInput required min={0} step="any" format={cents} value={amount} onValueChange={change} style={[styles.input, styles.figures]} />
    {children}
  </Field>
)

export const Options = ({
  name,
  options,
  value,
  change,
  children,
}: {
  name: string
  options: { key: string; label: string }[]
  value: string
  change: (key: string) => void
  children?: ReactNode
}) => (
  <div {...stylex.props(styles.options)}>
    {options.map(({ key, label }) => (
      <label key={key} {...stylex.props(shared.label, styles.option, key === value && styles.chosen)}>
        <input type="radio" name={name} checked={key === value} onChange={() => change(key)} {...stylex.props(styles.radio)} />
        {label}
      </label>
    ))}
    {children}
  </div>
)

export const Total = ({ label = 'Value', amount }: { label?: string; amount: number }) => (
  <p {...stylex.props(styles.total)}>
    <span {...stylex.props(shared.label)}>{label}</span>
    <span {...stylex.props(styles.figures)}>{money(amount)}</span>
  </p>
)

export const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <p {...stylex.props(styles.fact)}>
    <span {...stylex.props(shared.label)}>{label}</span>
    <span {...stylex.props(shared.label, styles.soft, styles.clip)}>{children}</span>
  </p>
)

export const Save = ({ label, pending, note }: { label: string; pending: boolean; note: string | false | null | undefined }) => (
  <>
    {note && (
      <p role="alert" {...stylex.props(shared.label, styles.note)}>
        {note}
      </p>
    )}
    <button disabled={pending} {...stylex.props(shared.action)}>
      {label}
    </button>
  </>
)

export const Remove = ({ remove, label = 'Remove' }: { remove: { mutate: () => void; isPending: boolean }; label?: string }) => (
  <button type="button" onClick={() => remove.mutate()} disabled={remove.isPending} {...stylex.props(shared.label, shared.plain, styles.remove)}>
    {label}
  </button>
)
