import { computed, inject, onScopeDispose, provide, ref, watch, type Component, type InjectionKey } from '@vue/runtime-core'
import { observeNative } from './controller'

export type SplitDisplayMode = 'automatic' | 'detailOnly' | 'sidebarBesideDetail' | 'sidebarOverDetail'
export interface SplitOptions {
  placeholder?: Component
  collapsed?: boolean
  onDisplayModeChange?: (mode: Exclude<SplitDisplayMode, 'automatic'>) => void
  displayMode?: SplitDisplayMode
  splitBehavior?: 'automatic' | 'tile' | 'overlay' | 'displace'
  showsSidebarToggle?: boolean
  sidebarWidth?: number
  minimumSidebarWidth?: number
  maximumSidebarWidth?: number
  inspectorWidth?: number
  minimumDetailWidth?: number
}
interface SplitPreferences {
  prefersCollapsed: boolean
  preferredDisplayMode: SplitDisplayMode
  preferredSplitBehavior: NonNullable<SplitOptions['splitBehavior']>
  showsSidebarToggle: boolean
  preferredSidebarWidth?: number
  minimumSidebarWidth?: number
  maximumSidebarWidth?: number
  preferredInspectorWidth?: number
  minimumDetailWidth?: number
}
export interface NativeSplit extends SplitPreferences {
  isCollapsed: boolean
  displayMode: SplitDisplayMode
  inspectorVisible: boolean
  showSidebar(): void
  hideSidebar(): void
  restoreScreens(): void
  addOnCollapsedChangedListener(listener: (collapsed: boolean) => void): { remove(): void }
  addOnDisplayModeChangedListener(listener: (mode: SplitDisplayMode) => void): { remove(): void }
  addOnInspectorHiddenListener(listener: () => void): { remove(): void }
}
export interface SplitView {
  readonly isCollapsed: boolean
  readonly displayMode: Exclude<SplitDisplayMode, 'automatic'>
  readonly isInspectorVisible: boolean
  showSidebar(): void
  hideSidebar(): void
  showInspector(): void
  hideInspector(): void
}
const splitKey: InjectionKey<SplitView> = Symbol('split view')
export function useSplitView(): SplitView {
  const split = inject(splitKey)
  if (!split) throw new Error('useSplitView requires an enclosing split navigator.')
  return split
}
export function provideSplitView(native: NativeSplit, options: () => SplitOptions | undefined, hasInspector: () => boolean) {
  const collapsed = observeNative(() => native.isCollapsed, fn => native.addOnCollapsedChangedListener(fn))
  const mode = observeNative(() => native.displayMode, fn => native.addOnDisplayModeChangedListener(fn))
  const shownMode = computed(() => mode.value === 'automatic' ? 'sidebarBesideDetail' : mode.value)
  watch(shownMode, next => options()?.onDisplayModeChange?.(next), { flush: 'sync' })
  const requested = ref(false)
  const visible = computed(() => requested.value && hasInspector())
  let active = true
  const hidden = native.addOnInspectorHiddenListener(() => { if (active) requested.value = false })
  onScopeDispose(() => { active = false; hidden.remove() })
  const preferences: SplitPreferences = native
  function preference<K extends keyof SplitPreferences>(key: K, read: () => SplitPreferences[K]) {
    watch(read, value => { preferences[key] = value }, { immediate: true })
  }
  preference('prefersCollapsed', () => options()?.collapsed ?? false)
  preference('preferredDisplayMode', () => options()?.displayMode ?? 'automatic')
  preference('preferredSplitBehavior', () => options()?.splitBehavior ?? 'automatic')
  preference('showsSidebarToggle', () => options()?.showsSidebarToggle ?? true)
  preference('preferredSidebarWidth', () => options()?.sidebarWidth)
  preference('minimumSidebarWidth', () => options()?.minimumSidebarWidth)
  preference('maximumSidebarWidth', () => options()?.maximumSidebarWidth)
  preference('preferredInspectorWidth', () => options()?.inspectorWidth)
  preference('minimumDetailWidth', () => options()?.minimumDetailWidth)
  watch(visible, value => { native.inspectorVisible = value }, { flush: 'post', immediate: true })
  provide(splitKey, {
    get isCollapsed() { return !!options()?.collapsed || collapsed.value },
    get displayMode() { return shownMode.value },
    get isInspectorVisible() { return visible.value },
    showSidebar() { if (active) native.showSidebar() },
    hideSidebar() { if (active) native.hideSidebar() },
    showInspector() { if (active && hasInspector()) requested.value = true },
    hideInspector() { if (active) requested.value = false },
  })
}
