import type { NLNodeRef } from 'nitro-ui-layout'
import type { View } from 'nitro-ui-renderer/hybrids'

export type LayoutLength = number | `${number}%`
type Alignment = 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'baseline'
type Spacing = '' | 'Left' | 'Right' | 'Top' | 'Bottom' | 'Horizontal' | 'Vertical'

export type Layout = Partial<Record<`padding${Spacing}`, LayoutLength>
  & Record<`margin${Spacing}`, LayoutLength | 'auto'>
  & Record<'width' | 'height' | 'minWidth' | 'maxWidth' | 'minHeight' | 'maxHeight'
    | 'left' | 'right' | 'top' | 'bottom' | 'gap' | 'rowGap' | 'columnGap', LayoutLength>> & {
  flex?: number
  flexGrow?: number
  flexShrink?: number
  flexDirection?: 'column' | 'column-reverse' | 'row' | 'row-reverse'
  flexWrap?: 'nowrap' | 'wrap' | 'wrap-reverse'
  alignItems?: Alignment
  alignSelf?: Alignment | 'auto'
  justifyContent?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly'
  position?: 'static' | 'relative' | 'absolute'
  overflow?: 'visible' | 'hidden' | 'scroll'
  aspectRatio?: number
  borderWidth?: number
}

const sizes = {
  width: 'NLSetWidth', height: 'NLSetHeight', minWidth: 'NLSetMinWidth', maxWidth: 'NLSetMaxWidth',
  minHeight: 'NLSetMinHeight', maxHeight: 'NLSetMaxHeight',
} as const

const edges = [
  ['Left', 'left', 'Horizontal', 'NLLeft'], ['Right', 'right', 'Horizontal', 'NLRight'],
  ['Top', 'top', 'Vertical', 'NLTop'], ['Bottom', 'bottom', 'Vertical', 'NLBottom'],
] as const

function length(value: LayoutLength | 'auto' | undefined): [number, typeof nitroLayout.NLPoint | typeof nitroLayout.NLPercent] {
  if (typeof value !== 'string' || value === 'auto') return [typeof value === 'number' ? value : NaN, nitroLayout.NLPoint]
  const numeric = value.slice(0, -1)
  if (!value.endsWith('%') || !numeric.trim() || !Number.isFinite(Number(numeric))) throw new TypeError('Invalid layout percentage ' + value)
  return [Number(numeric), nitroLayout.NLPercent]
}

export function sameLayout(a: Layout = {}, b: Layout = {}) {
  for (const key in a) if (!Object.is(a[key as keyof Layout], b[key as keyof Layout])) return false
  for (const key in b) if (!Object.is(a[key as keyof Layout], b[key as keyof Layout])) return false
  return true
}

function patchEdges(node: NLNodeRef, next: Layout, prev: Layout) {
  for (const [suffix, inset, axis, nativeEdge] of edges) {
    const offset = next.position === 'static' ? undefined : next[inset]
    const oldOffset = prev.position === 'static' ? undefined : prev[inset]
    if (offset !== oldOffset) nitroLayout.NLSetInset(node, nitroLayout[nativeEdge], ...length(offset))
    const padding = next[`padding${suffix}`] ?? next[`padding${axis}`] ?? next.padding ?? 0
    const oldPadding = prev[`padding${suffix}`] ?? prev[`padding${axis}`] ?? prev.padding ?? 0
    if (padding !== oldPadding) nitroLayout.NLSetPadding(node, nitroLayout[nativeEdge], ...length(padding))
    const margin = next[`margin${suffix}`] ?? next[`margin${axis}`] ?? next.margin ?? 0
    const oldMargin = prev[`margin${suffix}`] ?? prev[`margin${axis}`] ?? prev.margin ?? 0
    if (margin !== oldMargin) nitroLayout.NLSetMargin(node, nitroLayout[nativeEdge], ...length(margin))
    if (next.borderWidth !== prev.borderWidth) nitroLayout.NLSetBorder(node, nitroLayout[nativeEdge], next.borderWidth ?? 0)
  }
}

function alignment(value: Layout['alignSelf']) {
  const a = nitroLayout
  return { auto: a.NLAlignAuto, 'flex-start': a.NLAlignStart, center: a.NLAlignCenter, 'flex-end': a.NLAlignEnd,
    stretch: a.NLAlignStretch, baseline: a.NLAlignBaseline }[value ?? 'auto']
}

export function getViewLayoutNode(view: View): NLNodeRef {
  return nitroLayout.NLNodeFromHandle(view.layoutNodePtr)
}

export function updateLayout(view: View, next: Layout = {}, prev: Layout = {}, node = getViewLayoutNode(view)) {
  const a = nitroLayout
  for (const key of Object.keys(sizes) as (keyof typeof sizes)[]) {
    if (next[key] !== prev[key]) a[sizes[key]](node, ...length(next[key]))
  }
  if (next.aspectRatio !== prev.aspectRatio) a.NLSetAspectRatio(node, next.aspectRatio ?? NaN)
  const flex = next.flex ?? 0, oldFlex = prev.flex ?? 0
  const grow = next.flexGrow ?? Math.max(0, flex), shrink = next.flexShrink ?? Math.max(0, -flex)
  if (grow !== (prev.flexGrow ?? Math.max(0, oldFlex))) a.NLSetFlexGrow(node, grow)
  if (shrink !== (prev.flexShrink ?? Math.max(0, -oldFlex))) a.NLSetFlexShrink(node, shrink)
  if ((flex > 0) !== (oldFlex > 0)) a.NLSetFlexBasis(node, flex > 0 ? 0 : NaN)
  if (next.flexDirection !== prev.flexDirection) {
    const dirs = { row: a.NLRow, 'row-reverse': a.NLRowReverse, column: a.NLColumn, 'column-reverse': a.NLColumnReverse }
    a.NLSetFlexDirection(node, dirs[next.flexDirection ?? 'column'])
  }
  if (next.flexWrap !== prev.flexWrap) {
    const wraps = { nowrap: a.NLNoWrap, wrap: a.NLWrap, 'wrap-reverse': a.NLWrapReverse }
    a.NLSetFlexWrap(node, wraps[next.flexWrap ?? 'nowrap'])
  }
  if (next.justifyContent !== prev.justifyContent) {
    const modes = { 'flex-start': a.NLJustifyStart, center: a.NLJustifyCenter, 'flex-end': a.NLJustifyEnd,
      'space-between': a.NLJustifySpaceBetween, 'space-around': a.NLJustifySpaceAround, 'space-evenly': a.NLJustifySpaceEvenly }
    a.NLSetJustifyContent(node, modes[next.justifyContent ?? 'flex-start'])
  }
  if (next.alignItems !== prev.alignItems) a.NLSetAlignItems(node, alignment(next.alignItems ?? 'stretch'))
  if (next.alignSelf !== prev.alignSelf) a.NLSetAlignSelf(node, alignment(next.alignSelf))
  const row = next.rowGap ?? next.gap ?? 0, column = next.columnGap ?? next.gap ?? 0
  if (row !== (prev.rowGap ?? prev.gap ?? 0)) a.NLSetRowGap(node, ...length(row))
  if (column !== (prev.columnGap ?? prev.gap ?? 0)) a.NLSetColumnGap(node, ...length(column))
  if (next.position !== prev.position) {
    const modes = { relative: a.NLRelative, absolute: a.NLAbsolute, static: a.NLStatic }
    a.NLSetPositionType(node, modes[next.position ?? 'relative'])
  }
  if (next.overflow !== prev.overflow) {
    const modes = { visible: a.NLOverflowVisible, hidden: a.NLOverflowHidden, scroll: a.NLOverflowScroll }
    a.NLSetOverflow(node, modes[next.overflow ?? 'visible'])
    view.clipsToBounds = (next.overflow ?? 'visible') !== 'visible'
  }
  patchEdges(node, next, prev)
  if (next.borderWidth !== prev.borderWidth) view.borderWidth = next.borderWidth
}
