import type { NLNodeRef } from 'nitro-ui-layout'

export interface Layout {
  width?: number
  height?: number
  padding?: number
  gap?: number
  flexGrow?: number
  justifyContent?: 'flex-start' | 'center' | 'flex-end'
}

export function updateLayout(node: NLNodeRef, next: Layout = {}, previous: Layout = {}) {
  const api = nitroLayout
  if (next.width !== previous.width) api.NLSetWidth(node, next.width ?? NaN, api.NLPoint)
  if (next.height !== previous.height) api.NLSetHeight(node, next.height ?? NaN, api.NLPoint)
  if (next.flexGrow !== previous.flexGrow) api.NLSetFlexGrow(node, next.flexGrow ?? 0)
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
