import * as stylex from '@stylexjs/stylex'
import { Close, Title } from '@salad/ui/drawer'
import { NumberInput } from '@salad/ui/number'
import { looks, text, tones } from '@salad/ui/styles'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { branded } from './client'
import { cents, money, symbol } from './money'
import { settings } from './settings'
import { styles } from './shared'

export function Heading({ title, back }: { title: string; back?: () => void }) {
  return (
    <div {...stylex.props(styles.heading)}>
      {back && (
        <button type="button" aria-label="Back" onClick={back} {...stylex.props(tones.quiet, looks.plain, looks.inline)}>
          <Icon path="M11 5l-7 7 7 7M4 12h16" />
        </button>
      )}
      <Title {...stylex.props(text.title, looks.clip, styles.title)}>{title}</Title>
      <Close aria-label="Close" {...stylex.props(tones.quiet, looks.plain, looks.inline)}>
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
      <label {...stylex.props(styles.box)}>
        <Icon path="M17 10.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 0 1 13 0M15.5 15.5L21 21" />
        <input
          autoFocus
          autoComplete="off"
          aria-label={hint}
          placeholder={hint}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          {...stylex.props(text.name, tones.ink, styles.input)}
        />
      </label>
      <div {...stylex.props(styles.results)}>
        {query ? found.data?.map(children) : empty}
        {query && !found.isFetching && (found.isError || found.data?.length === 0) && (
          <p {...stylex.props(text.label, tones.warm, styles.note)}>{found.isError ? settings.notes.lookup : settings.notes.empty}</p>
        )}
      </div>
    </>
  )
}

export const Result = ({ site, name, label, pick }: { site?: string; name: string; label?: string; pick: () => void }) => (
  <button onClick={pick} {...stylex.props(text.name, tones.ink, looks.plain, looks.inline, styles.result)}>
    {site && <img src={branded(site)} alt="" {...stylex.props(styles.tile)} />}
    <span {...stylex.props(looks.clip, styles.found)}>{name}</span>
    <span {...stylex.props(text.label, tones.quiet, looks.clip)}>{label}</span>
  </button>
)

export const Choice = ({ name, hint, pick }: { name: string; hint: string; pick: () => void }) => (
  <button onClick={pick} {...stylex.props(text.name, tones.ink, looks.plain, looks.inline, styles.choice)}>
    {name}
    <span {...stylex.props(text.label, tones.quiet)}>{hint}</span>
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
    <span {...stylex.props(text.label, tones.quiet)}>{label}</span>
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
    <span {...stylex.props(text.figure, tones.quiet)}>{symbol}</span>
    <NumberInput required min={0} step="any" format={cents} value={amount} onValueChange={change} style={[text.figure, tones.ink, styles.input]} />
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
      <label key={key} {...stylex.props(text.action, tones.quiet, styles.option, key === value && looks.chosen)}>
        <input type="radio" name={name} checked={key === value} onChange={() => change(key)} {...stylex.props(styles.radio)} />
        {label}
      </label>
    ))}
    {children}
  </div>
)

export const Total = ({ label = 'Value', amount }: { label?: string; amount: number }) => (
  <p {...stylex.props(looks.line, styles.total)}>
    <span {...stylex.props(text.label, tones.quiet)}>{label}</span>
    <span {...stylex.props(text.figure)}>{money(amount)}</span>
  </p>
)

export const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <p {...stylex.props(looks.rule, styles.total)}>
    <span {...stylex.props(text.label, tones.quiet)}>{label}</span>
    <span {...stylex.props(text.label, tones.soft, looks.clip)}>{children}</span>
  </p>
)

export const Save = ({ label, pending, note }: { label: string; pending: boolean; note: string | false | null | undefined }) => (
  <>
    {note && (
      <p role="alert" {...stylex.props(text.label, tones.warm, styles.note)}>
        {note}
      </p>
    )}
    <button disabled={pending} {...stylex.props(text.action, looks.plain, looks.inline, styles.action)}>
      {label}
    </button>
  </>
)

export const Remove = ({ remove, label = 'Remove' }: { remove: { mutate: () => void; isPending: boolean }; label?: string }) => (
  <button type="button" onClick={() => remove.mutate()} disabled={remove.isPending} {...stylex.props(text.action, tones.warm, looks.plain, styles.remove)}>
    {label}
  </button>
)
