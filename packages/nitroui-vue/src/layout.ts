import type { NLNodeRef } from 'nitro-ui-layout'

export interface Layout {
  width?: number
  height?: number
  padding?: number
  gap?: number
  flexGrow?: number
  flexDirection?: 'column' | 'column-reverse' | 'row' | 'row-reverse'
  alignItems?: 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'baseline'
  margin?: number
  justifyContent?: 'flex-start' | 'center' | 'flex-end'
}

const fields: (keyof Layout)[] = ['width', 'height', 'padding', 'gap', 'flexGrow', 'justifyContent', 'flexDirection', 'alignItems', 'margin']

export function sameLayout(next: Layout = {}, previous: Layout = {}) {
  return fields.every(field => Object.is(next[field], previous[field]))
}

export function updateLayout(node: NLNodeRef, next: Layout = {}, previous: Layout = {}) {
  const api = nitroLayout
  if (next.width !== previous.width) api.NLSetWidth(node, next.width ?? NaN, api.NLPoint)
  if (next.height !== previous.height) api.NLSetHeight(node, next.height ?? NaN, api.NLPoint)
  if (next.flexGrow !== previous.flexGrow) api.NLSetFlexGrow(node, next.flexGrow ?? 0)
  if (next.flexDirection !== previous.flexDirection) {
    const directions = { column: api.NLColumn, 'column-reverse': api.NLColumnReverse, row: api.NLRow, 'row-reverse': api.NLRowReverse }
    api.NLSetFlexDirection(node, directions[next.flexDirection ?? 'column'])
  }
  if (next.alignItems !== previous.alignItems) {
    const alignments = { 'flex-start': api.NLAlignStart, center: api.NLAlignCenter, 'flex-end': api.NLAlignEnd, stretch: api.NLAlignStretch, baseline: api.NLAlignBaseline }
    api.NLSetAlignItems(node, alignments[next.alignItems ?? 'stretch'])
  }
  if (next.margin !== previous.margin) {
    for (const edge of [api.NLLeft, api.NLTop, api.NLRight, api.NLBottom]) {
      api.NLSetMargin(node, edge, next.margin ?? 0, api.NLPoint)
    }
  }
  if (next.gap !== previous.gap) {
    api.NLSetColumnGap(node, next.gap ?? 0, api.NLPoint)
    api.NLSetRowGap(node, next.gap ?? 0, api.NLPoint)
  }
  if (next.padding !== previous.padding) {
    for (const edge of [api.NLLeft, api.NLTop, api.NLRight, api.NLBottom]) {
      api.NLSetPadding(node, edge, next.padding ?? 0, api.NLPoint)
    }
  }
  if (next.justifyContent !== previous.justifyContent) {
    const positions = {
      'flex-start': api.NLJustifyStart,
      'center': api.NLJustifyCenter,
      'flex-end': api.NLJustifyEnd,
    }
    api.NLSetJustifyContent(node, positions[next.justifyContent ?? 'flex-start'])
  }
}
