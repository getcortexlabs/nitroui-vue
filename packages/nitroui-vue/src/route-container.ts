import { computed, defineComponent, h, inject, onBeforeUnmount, onMounted, provide, ref, watch, watchEffect,
  type Component, type ComputedRef, type InjectionKey, type PropType, type VNodeChild, type VNode } from '@vue/runtime-core'
import { NitroModules } from 'nitro-core'
import type { View, ViewController } from 'nitro-ui-renderer/hybrids'
import { tabFocusKey, useViewController } from './controller'
import { defaultBackTransition } from './android-back'
import { RouteScreen } from './navigation'
import { color } from './style'
import { provideSplitView, type NativeSplit } from './split-view'
import { optionsFor, type NavigationState, type RouteDescriptor, type RouteNavigation, type RouteState, type RouteOptions, type RouteTree } from './routes'

interface Host extends View { attachTo(parent: ViewController): void; removeFromParent(): void }
interface BackHost extends Host { addOnPopListener(fn: (count: number) => void): { remove(): void } }
const tabColors = ['tabBarActiveTintColor', 'tabBarInactiveTintColor', 'tabBarBackgroundColor', 'tabBarActiveIndicatorColor'] as const
interface Tabs extends Host, Record<typeof tabColors[number], number | undefined> {
  selectedIndex: number
  addOnTabSelectedListener(fn: (index: number) => void): { remove(): void }
}
const navigationKey: InjectionKey<RouteNavigation> = Symbol('route navigation')
const routeKey: InjectionKey<ComputedRef<RouteState>> = Symbol('current route')
export interface NavigationContainerHandle<P extends { [K in keyof P]: object | undefined } = any> {
  readonly navigation: RouteNavigation<P>
}
export function useRouteNavigation<P extends { [K in keyof P]: object | undefined } = any>() {
  const navigation = inject(navigationKey)
  if (!navigation) throw new Error('useRouteNavigation requires a NavigationContainer.')
  return navigation as RouteNavigation<P>
}
export function useCurrentRoute() {
  const route = inject(routeKey)
  if (!route) throw new Error('useCurrentRoute requires a named screen.')
  return route
}
const RouteContent = defineComponent({
  props: { panel: [Object, Function] as PropType<Component>, route: { type: Object as PropType<RouteState>, required: true },
    tree: { type: Object as PropType<RouteTree<any>>, required: true } },
  setup(props): () => VNodeChild {
    provide(routeKey, computed(() => props.route))
    const router = useRouteNavigation()
    const screen = computed(() => props.tree.screens[props.route.name]!)
    const component = computed(() => screen.value.component ?? screen.value.getComponent?.())
    if (props.tree.type === 'tabs') {
      provide(tabFocusKey, computed(() => router.isFocused(props.route.key)))
    }
    return () => {
      if (props.panel) return h(props.panel, props.route.params)
      const def = screen.value
      const context = { route: props.route, theme: router.theme, navigation: router }
      const children = def.navigator ? h(Navigator, { tree: def.navigator, node: props.route.state! })
        : def.render ? def.render(context) : h(component.value!, props.route.params)
      const group = def.group ? props.tree.groups?.[def.group] : undefined
      const layout = def.layout ?? (typeof group === 'object' && group.screenLayout || props.tree.screenLayout)
      return layout ? layout({ ...context, children }) : children
    }
  },
})
const names = { stack: 'navigation.NavigationStack', tabs: 'navigation.NavigationTabs', split: 'navigation.NavigationSplit' }
const Navigator: Component = defineComponent({
  props: { node: { type: Object as PropType<NavigationState>, required: true },
    tree: { type: Object as PropType<RouteTree<any>>, required: true } },
  setup(props) {
    const parent = useViewController(), router = useRouteNavigation()
    const kind = props.tree.type
    const Native = NitroModules.getHybridClass<new () => Host>(names[kind])
    const view = new Native()
    let active = true
    const stackScreens = new Map<number, View>()
    const visited = new Set<string>()
    const selected = computed(() => props.node.routes[props.node.index])
    const options = (route: RouteState): RouteOptions => Object.assign({}, ...optionsFor(props.tree, route, router.theme, router))
    if (kind === 'split') provideSplitView(view as Host & NativeSplit, () => props.tree.split, () => !!options(selected.value).inspector)
    const subscription = kind === 'tabs'
      ? (view as Tabs).addOnTabSelectedListener(i => {
        const route = props.node.routes[i]
        if (active && route) router.selectTab(props.node.key, route.name)
      })
      : (view as BackHost).addOnPopListener(count => {
        if (!active || count < 1) return
        if (!router.back(props.node.key, count)) {
          // Native Back has already removed these screens. Reattach their existing controllers.
          if (kind === 'split') (view as Host & NativeSplit).restoreScreens()
          else {
            const end = props.node.routes.length
            queueMicrotask(() => {
              if (!active) return
              for (let index = Math.max(0, end - count); index < end; index++) {
                const screen = stackScreens.get(index)
                if (screen) view.appendChild(screen)
              }
            })
          }
        }
      })
    if (kind === 'tabs') {
      const tabs = view as Tabs
      watch(() => props.node.index, index => { tabs.selectedIndex = index }, { immediate: true })
      const applied: Partial<Record<typeof tabColors[number], number>> = {}
      watchEffect(() => {
        const current = options(selected.value)
        const changed = tabColors.filter(key => color(current[key]) !== applied[key])
        for (const key of changed) tabs[key] = applied[key] = color(current[key])
        if (changed.length) tabs.afterUpdate()
      })
    }
    onMounted(() => view.attachTo(parent))
    onBeforeUnmount(() => { active = false; subscription.remove(); view.removeFromParent() })
    return () => {
      const children: VNode[] = []
      const layout = props.tree.layout
      const descriptors: Record<string, RouteDescriptor> | undefined = layout && Object.create(null)
      if (kind === 'split') {
        const sidebar = props.node.routes[0], focused = selected.value
        const sidebarOptions = options(sidebar), focusedOptions = options(focused)
        const panel = (component: Component | undefined, route: RouteState) => component
          ? h(RouteContent, { key: route.key, route, tree: props.tree, panel: component }) : null
        children.push(
          h(RouteScreen, { key: 'split-placeholder', title: '', headerShown: sidebarOptions.headerShown ?? true,
            options: { headerTintColor: sidebarOptions.headerTintColor } }, () => panel(props.tree.split?.placeholder, sidebar)),
          h(RouteScreen, { key: 'split-inspector', modal: true, headerShown: true, title: focusedOptions.inspectorTitle ?? '',
            options: { headerTintColor: focusedOptions.headerTintColor } }, () => panel(focusedOptions.inspector, focused)),
        )
      }
      if (kind === 'tabs') {
        for (const key of visited) if (!props.node.routes.some(route => route.key === key)) visited.delete(key)
      }
      for (const [index, route] of props.node.routes.entries()) {
        const screenOptions = options(route)
        const loaded = kind !== 'tabs' || route.key === selected.value.key || screenOptions.lazy === false || visited.has(route.key)
        if (kind === 'tabs' && loaded) visited.add(route.key)
        const render = () => h(RouteContent, { key: route.key, route, tree: props.tree })
        if (descriptors) descriptors[route.key] = { route, navigation: router, options: screenOptions, render }
        const marker = screenOptions.sharedElementId
        // Replacing a card at the same depth must not briefly pop its UIKit controller.
        // The keyed content below still unmounts the replaced Vue route.
        const hostKey = kind === 'stack' ? `${index}/${screenOptions.presentation ?? 'card'}` : route.key
        children.push(h(RouteScreen, { key: hostKey,
          sharedElementId: kind === 'stack' ? (typeof marker === 'function' ? marker(route.params) : marker) : undefined,
          androidBackTransition: kind === 'stack' ? screenOptions.androidBackTransition ?? defaultBackTransition : undefined,
          onAndroidBackPress: kind !== 'tabs' && router.isFocused(route.key) ? screenOptions.onAndroidBackPress : undefined,
          ref: kind !== 'stack' ? undefined : instance => {
            const screen = (instance as { native: View } | null)?.native
            if (screen) stackScreens.set(index, screen)
            else stackScreens.delete(index)
          },
          options: screenOptions, title: screenOptions.title ?? route.name,
          headerShown: screenOptions.headerShown ?? true, modal: screenOptions.presentation === 'modal' },
        () => loaded ? render() : null))
      }
      const host = h('nitro-native', { view, layout: { flex: 1 } }, children)
      return layout && descriptors ? layout({ state: props.node, navigation: router, descriptors, children: host }) : host
    }
  },
})
const instanceProps = { navigation: { type: Object as PropType<RouteNavigation>, required: true as const } }
const Root = defineComponent({
  props: instanceProps,
  setup(props) {
    const router = props.navigation
    provide(navigationKey, router)
    onMounted(() => router.attach())
    onBeforeUnmount(() => router.detach())
    return () => h(Navigator, { key: router.state.key, tree: router.tree, node: router.state })
  },
})
export const NavigationContainer = defineComponent({
  name: 'NavigationContainer', props: instanceProps,
  setup(props, { expose }) {
    const generation = ref(0)
    watch(() => props.navigation, () => { generation.value++ })
    expose({ get navigation() { return props.navigation } })
    return () => h(Root, { key: generation.value, navigation: props.navigation })
  },
})
