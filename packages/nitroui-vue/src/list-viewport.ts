import { onBeforeUnmount, watch, watchEffect, type ExtractPropTypes, type PropType } from '@vue/runtime-core'
import type { ScrollView, View } from 'nitro-ui-renderer/hybrids'
import { listItemId } from './list-data'
import { color } from './style'
import { useScrollListener, type ScrollHandler } from './scroll'

export interface ListAnchor { key: string; type?: string; alignment?: number }
export interface RefreshControl {
  refreshing: boolean
  onRefresh(): void
  tintColor?: number | string
  progressViewOffset?: number
}
type Insets = View['safeAreaInsets']
export interface ListViewport extends Pick<ScrollView, 'setOnScroll'> {
  setHorizontal(horizontal: boolean): void
  setEstimatedItemSize(size?: number): void
  setRefreshControl(callback: () => void, refreshing: boolean, offset: number, tint?: number): void
  clearRefreshControl(): void
  setAnchorItemId(id?: string, alignment?: number): void
  setContentPadding(insets: Insets): void
  showsVerticalScrollIndicator: boolean
  showsHorizontalScrollIndicator: boolean
}
export const viewportProps = {
  onScroll: Function as PropType<ScrollHandler>,
  horizontal: Boolean, estimatedItemSize: Number,
  anchorItem: Object as PropType<ListAnchor>,
  contentPadding: Object as PropType<Partial<Insets>>,
  refreshControl: Object as PropType<RefreshControl>,
  showsVerticalScrollIndicator: { type: Boolean, default: true },
  showsHorizontalScrollIndicator: { type: Boolean, default: true },
}

export function configureViewport(view: ListViewport, props: Readonly<ExtractPropTypes<typeof viewportProps>> & {
  itemHeight?: number; itemWidth?: number; dataSource?: unknown
}) {
  view.setHorizontal(props.horizontal)
  useScrollListener(() => view, () => props.onScroll)
  watchEffect(() => {
    const estimate = props.estimatedItemSize
    if (estimate !== undefined && (!Number.isFinite(estimate) || estimate <= 0)) throw new RangeError('estimatedItemSize must be positive and finite.')
    view.setEstimatedItemSize(estimate ?? (props.horizontal ? props.itemWidth : props.itemHeight))
  })
  watchEffect(() => { view.showsVerticalScrollIndicator = props.showsVerticalScrollIndicator })
  watchEffect(() => { view.showsHorizontalScrollIndicator = props.showsHorizontalScrollIndicator })
  watch([() => props.contentPadding?.top ?? 0, () => props.contentPadding?.right ?? 0,
    () => props.contentPadding?.bottom ?? 0, () => props.contentPadding?.left ?? 0], ([top, right, bottom, left], old) => {
    const edges = [top, right, bottom, left]
    if (edges.some(edge => !Number.isFinite(edge) || edge < 0)) throw new RangeError('Content padding must be finite and non-negative.')
    if (!old.length && edges.every(edge => edge === 0)) return
    view.setContentPadding({ top, right, bottom, left })
  }, { immediate: true })
  watch([() => props.anchorItem?.key, () => props.anchorItem?.type, () => props.anchorItem?.alignment ?? 0],
    ([key, type, alignment], old) => {
      if (key === undefined && !old.length) return
      if (!Number.isFinite(alignment) || alignment < 0 || alignment > 1) throw new RangeError('Anchor alignment must be between 0 and 1.')
      if (key !== undefined && props.dataSource && !type) throw new TypeError('A data source anchor requires its row type.')
      view.setAnchorItemId(key !== undefined && props.dataSource ? listItemId(type!, key) : key, alignment)
    }, { immediate: true })
  let attached = false
  function detachRefresh() {
    if (attached) view.clearRefreshControl()
    attached = false
  }
  // Ignore a callback queued by a control that was removed or replaced.
  watch([() => props.refreshControl?.onRefresh, () => props.refreshControl?.refreshing,
    () => props.refreshControl?.progressViewOffset ?? 0, () => props.refreshControl?.tintColor],
    ([callback, refreshing, offset, tint], _, onCleanup) => {
      if (!callback || props.horizontal) { detachRefresh(); return }
      if (!Number.isFinite(offset)) throw new RangeError('Refresh offset must be finite.')
      let active = true
      onCleanup(() => { active = false })
      attached = true
      view.setRefreshControl(() => { if (active) callback() }, !!refreshing, offset, color(tint))
    }, { immediate: true })
  onBeforeUnmount(detachRefresh)
}
