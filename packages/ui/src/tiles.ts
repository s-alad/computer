import { hierarchy, treemap, type HierarchyRectangularNode } from 'd3-hierarchy'

type Node = { items?: Node[]; amount: number }

export type Spot = { left: number; top: number; wide: number; high: number }

const spot = ({ x0, y0, x1, y1 }: HierarchyRectangularNode<Node>): Spot => ({ left: x0, top: y0, wide: x1 - x0, high: y1 - y0 })

const room = 2

const named = ({ depth, y0, y1 }: HierarchyRectangularNode<Node>, head: number) => depth === 1 && head > 0 && y1 - y0 > head + room

export function tiles<Group extends { items: { amount: number }[]; amount: number }>(groups: Group[], [wide, high]: [number, number], head: number) {
  const { children = [] } = treemap<Node>()
    .size([wide, high])
    .round(true)
    .paddingInner(({ depth }) => (depth ? 0 : 1))
    .paddingTop((node) => (named(node, head) ? head : 0))(
    hierarchy<Node>({ items: groups, amount: 0 }, ({ items }) => items)
      .sum(({ items, amount }) => (items ? 0 : amount))
      .sort((a, b) => b.value! - a.value!),
  )
  return children.map((group) => ({
    ...spot(group),
    named: named(group, head),
    group: group.data as Group,
    items: (group.children ?? []).map((item) => ({ ...spot(item), item: item.data as Group['items'][number] })).filter(({ wide, high }) => wide > 0 && high > 0),
  }))
}
