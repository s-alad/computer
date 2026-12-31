import { Button } from '@salad/ui/button'
import { Choice } from '@salad/ui/choice'
import { Find } from '@salad/ui/find'
import { Icon } from '@salad/ui/icon'
import { looks, text, tones } from '@salad/ui/styles'
import { space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import type { ReactNode } from 'react'
import { saved } from './client'
import { short, weekday } from './dates'
import { cut, facets, useFilters, type Facts, type Groups, type Named, type Part } from './filters'
import { label } from './flows'
import { Bar, Money, Swatch } from './list'
import { useGo } from './route'
import { settings } from './settings'
import { Pinned } from './view'

const views = Object.entries(settings.views).map(([label, key]) => ({ key, label }))

export type View = (typeof views)[number]['key']

export const Views = ({ view }: { view: View }) => {
  const go = useGo()
  return <Choice label="Group by" options={views} value={view} change={(view) => go({ view: view === settings.views.Category ? undefined : view })} />
}

export function Filter({ lead, groups, known = [], bar, day, hint, children }: { lead: ReactNode; groups: Groups; known?: Facts[]; bar: Part[]; day?: string | false | undefined; hint: string; children: ReactNode }) {
  const { on, flip } = useFilters()
  const go = useGo()
  const { card, store } = facets(known)
  const all = [...groups.flatMap(({ parts }) => parts), ...card, ...store]
  const chips = [
    ...(day ? [{ value: day, label: `${weekday(day)} ${short(day)}`, clear: () => go({ day: undefined }) }] : []),
    ...on.map((value) => ({ ...(all.find((part) => part.value === value) ?? { value, label: worded(value) }), clear: () => flip(value) })),
  ]
  const sized = bar.filter(({ amount }) => amount > 0)

  return (
    <Pinned>
      <div {...stylex.props(styles.filter)}>
        {lead}
        <Find on={on} flip={flip} hint={hint} find={(typed) => search(groups, typed)}>
          {children}
        </Find>
        {sized.length > (chips.length ? 0 : 1) && <Bar parts={sized} on={on} flip={flip} />}
        {chips.length > 0 && (
          <div {...stylex.props(styles.chips)}>
            {chips.map(({ clear, ...part }) => (
              <Button key={part.value} look="bare" onClick={clear} style={[looks.tab, looks.chosen, styles.chip]}>
                <Face {...part} />
                {part.label}
                <Icon name="close" small style={tones.quiet} />
              </Button>
            ))}
            {chips.length > 1 && (
              <Button look="bare" onClick={() => go({ day: undefined, on: undefined })} style={[looks.tab, styles.chip]}>
                Clear
              </Button>
            )}
          </div>
        )}
      </div>
    </Pinned>
  )
}

const Face = ({ fill, tone, image }: Named) => (image ? <img src={saved(image)} alt="" {...stylex.props(styles.face)} /> : fill !== undefined && <Swatch fill={fill} tone={tone} />)

const worded = (value: string) => {
  const { by, key } = cut(value)
  if (by === 'text') return `“${key}”`
  return by === 'over' || by === 'under' ? `${by} ${key}` : label(key.split('/').at(-1)!)
}

function search(groups: Groups, typed: string) {
  const [, word = '', size] = /^(over|under)?\s*\$?(\d+\.?\d*)$/i.exec(typed) ?? []
  const near = groups.map((group) => ({
    ...group,
    parts: typed ? group.parts.filter(({ label, mask }) => `${label} ${mask}`.toLowerCase().includes(typed.toLowerCase())).slice(0, settings.found) : group.late ? [] : group.parts,
  }))
  const sizes = ['over', 'under'].filter((by) => size && by.startsWith(word.toLowerCase())).map((by) => `${by}:${size}`)
  return [...near, ...[{ label: 'Amount', values: sizes }, { label: 'Text', values: typed ? [`text:${typed}`] : [] }].map(({ label, values }) => ({ label, parts: values.map((value): Named => ({ value, label: worded(value) })) }))]
    .filter(({ parts }) => parts.length)
    .map(({ label, parts }) => ({
      label,
      items: parts.map((part) => ({
        value: part.value,
        label: part.label,
        lead: <Face {...part} />,
        side: (
          <>
            {part.mask && <span {...stylex.props(text.note, tones.quiet)}>{part.mask}</span>}
            {part.amount !== undefined && (
              <span {...stylex.props(text.figure, tones.soft)}>
                <Money amount={part.amount} />
              </span>
            )}
          </>
        ),
      })),
    }))
}

const styles = stylex.create({
  filter: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: space.small,
  },
  chips: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: space.small,
    marginTop: space.tiny,
  },
  chip: {
    gap: space.medium,
    marginInlineEnd: 0,
    paddingInline: space.medium,
  },
  face: {
    maxWidth: space.wide,
    maxHeight: space.large,
  },
})
