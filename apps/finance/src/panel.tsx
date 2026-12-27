import * as stylex from '@stylexjs/stylex'
import { fonts } from '@salad/fonts/fonts.stylex'
import { Close, Drawer, Title } from '@salad/ui/drawer'
import { NumberInput } from '@salad/ui/number'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { parseResponse } from 'hono/client'
import { useState, type ReactNode } from 'react'
import { api } from './client'
import { cents, symbol } from './money'
import { settings } from './settings'
import { shared } from './shared'
import { chosen, colors, glass, heights, sizes, space, text } from './theme.stylex'

const kinds = Object.entries(settings.kinds).filter(
  ([, { label }], index, all) => all.findIndex(([, other]) => other.label === label) === index,
)

export type Asset = { id: string; name: string; amount: number }

export function Panel({ open, asset, bank, close }: { open: boolean; asset: Asset | undefined; bank: () => void; close: () => void }) {
  return (
    <Drawer open={open} close={close} style={styles.panel}>
      {asset ? <Edit asset={asset} close={close} /> : <Add bank={bank} close={close} />}
    </Drawer>
  )
}

function Add({ bank, close }: { bank: () => void; close: () => void }) {
  const [manual, setManual] = useState(false)
  if (manual) return <Manual back={() => setManual(false)} close={close} />

  return (
    <>
      <Heading title="Add account" />
      <Choice name="Bank or brokerage" hint="Plaid" pick={bank} />
      <Choice name="Manual" hint="Cash, anything else" pick={() => setManual(true)} />
    </>
  )
}

function Manual({ back, close }: { back: () => void; close: () => void }) {
  const [name, setName] = useState('')
  const [type, setType] = useState(kinds[0]![0])
  const [amount, setAmount] = useState<number | null>(null)
  const add = useSave(() => parseResponse(api.assets.$post({ json: { name, type, amount } })), close)

  return (
    <Form title="Manual" back={back} save={() => add.mutate()}>
      <Field label="Name">
        <input required pattern=".*\S.*" autoComplete="off" value={name} onChange={(event) => setName(event.target.value)} {...stylex.props(styles.input, styles.words)} />
      </Field>
      <fieldset {...stylex.props(styles.field)}>
        <legend {...stylex.props(shared.label, styles.legend)}>Kind</legend>
        <div {...stylex.props(styles.kinds)}>
          {kinds.map(([kind, { label }]) => (
            <label key={kind} {...stylex.props(shared.label, styles.kind, kind === type && styles.chosen)}>
              <input type="radio" name="kind" checked={kind === type} onChange={() => setType(kind)} {...stylex.props(styles.radio)} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <Value amount={amount} change={setAmount} />
      <Save label="Add" pending={add.isPending} failed={add.isError} />
    </Form>
  )
}

function Edit({ asset, close }: { asset: Asset; close: () => void }) {
  const [amount, setAmount] = useState<number | null>(Math.abs(asset.amount))
  const param = { id: asset.id }
  const save = useSave(() => parseResponse(api.assets[':id'].$put({ param, json: { amount } })), close)
  const remove = useSave(() => parseResponse(api.assets[':id'].$delete({ param })), close)

  return (
    <Form title={asset.name} save={() => save.mutate()}>
      <Value amount={amount} change={setAmount} />
      <div {...stylex.props(styles.actions)}>
        <Save label="Save" pending={save.isPending || remove.isPending} failed={save.isError || remove.isError} />
        <button type="button" onClick={() => remove.mutate()} disabled={remove.isPending} {...stylex.props(shared.label, shared.plain, styles.remove)}>
          Remove
        </button>
      </div>
    </Form>
  )
}

function useSave(mutationFn: () => Promise<unknown>, close: () => void) {
  const queries = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await queries.invalidateQueries({ queryKey: ['accounts'] })
      close()
    },
  })
}

function Heading({ title, back }: { title: string; back?: () => void }) {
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

const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square">
    <path d={path} />
  </svg>
)

const Choice = ({ name, hint, pick }: { name: string; hint: string; pick: () => void }) => (
  <button onClick={pick} {...stylex.props(shared.plain, styles.choice, styles.words)}>
    {name}
    <span {...stylex.props(shared.label)}>{hint}</span>
  </button>
)

const Form = ({ title, back, save, children }: { title: string; back?: () => void; save: () => void; children: ReactNode }) => (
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

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label {...stylex.props(styles.field)}>
    <span {...stylex.props(shared.label)}>{label}</span>
    <span {...stylex.props(styles.box)}>{children}</span>
  </label>
)

const Value = ({ amount, change }: { amount: number | null; change: (amount: number | null) => void }) => (
  <Field label="Value">
    <span {...stylex.props(styles.figures, styles.quiet)}>{symbol}</span>
    <NumberInput required min={0} step="any" format={cents} value={amount} onValueChange={change} style={[styles.input, styles.figures]} />
  </Field>
)

const Save = ({ label, pending, failed }: { label: string; pending: boolean; failed: boolean }) => (
  <>
    {failed && (
      <p role="alert" {...stylex.props(shared.label, styles.failed)}>
        Not saved, try again
      </p>
    )}
    <button disabled={pending} {...stylex.props(shared.action)}>
      {label}
    </button>
  </>
)

const styles = stylex.create({
  panel: {
    backgroundColor: colors.ground,
    color: colors.ink,
    fontFamily: fonts.display,
  },
  heading: {
    display: 'flex',
    alignItems: 'center',
    gap: space.heading,
    height: heights.heading,
    marginBottom: space.title,
  },
  title: {
    flexGrow: 1,
    minWidth: 0,
    marginTop: 0,
    marginBottom: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    fontWeight: 400,
    fontSize: text.title,
    lineHeight: 1.1,
    letterSpacing: '-0.01em',
  },
  choice: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.choice,
    width: '100%',
    height: heights.choice,
    borderTopWidth: sizes.line,
    borderTopStyle: 'solid',
    borderTopColor: { default: colors.faint, ':first-of-type': colors.strong },
    color: colors.ink,
  },
  words: {
    fontFamily: fonts.display,
    fontSize: text.name,
    lineHeight: 1,
    letterSpacing: '0.01em',
  },
  figures: {
    fontFamily: fonts.mono,
    fontSize: text.figure,
    letterSpacing: '0.02em',
  },
  quiet: { color: colors.quiet },
  fields: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: space.form,
  },
  field: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: space.label,
    margin: 0,
    padding: 0,
    borderWidth: 0,
    lineHeight: 1,
  },
  legend: {
    marginBottom: space.label,
    padding: 0,
  },
  box: {
    display: 'flex',
    alignItems: 'center',
    gap: space.label,
    boxSizing: 'border-box',
    height: heights.field,
    paddingInline: space.field,
    backgroundImage: glass.fill,
    boxShadow: {
      default: glass.glow,
      ':focus-within': chosen.glow,
    },
  },
  input: {
    flexGrow: 1,
    minWidth: 0,
    width: 0,
    height: '100%',
    padding: 0,
    borderWidth: 0,
    outlineStyle: 'none',
    backgroundColor: 'transparent',
    color: colors.ink,
  },
  kinds: {
    display: 'flex',
    gap: space.pills,
  },
  kind: {
    display: 'inline-flex',
    alignItems: 'center',
    height: heights.pill,
    paddingInline: space.pill,
    fontWeight: 700,
    cursor: 'pointer',
    outline: { default: 'none', ':has(:focus-visible)': `${sizes.line} solid ${colors.strong}` },
  },
  chosen: {
    color: colors.ink,
    backgroundImage: chosen.fill,
    boxShadow: chosen.glow,
  },
  radio: {
    position: 'absolute',
    opacity: 0,
    pointerEvents: 'none',
  },
  actions: {
    display: 'grid',
    gap: space.button,
  },
  remove: {
    alignItems: 'center',
    justifySelf: 'center',
    height: heights.button,
    paddingInline: space.field,
    color: colors.warm,
    fontWeight: 700,
  },
  failed: {
    marginTop: 0,
    marginBottom: 0,
    color: colors.warm,
  },
})
