import { computed, defineComponent, h, inject, onBeforeUnmount, onMounted, provide, ref, watch, watchEffect,
  type Component, type ComputedRef, type InjectionKey, type PropType, type VNode } from '@vue/runtime-core'
import { NitroModules } from 'nitro-core'
import type { View, ViewController } from 'nitro-ui-renderer/hybrids'
import { useViewController } from './controller'
import { RouteScreen } from './navigation'
import { optionsFor, type NavigationState, type RouteNavigation, type RouteState, type RouteTree } from './routes'

interface Host extends View { attachTo(parent: ViewController): void; removeFromParent(): void }
interface BackHost extends Host { addOnPopListener(fn: (count: number) => void): { remove(): void } }
interface Tabs extends Host { selectedIndex: number; addOnTabSelectedListener(fn: (index: number) => void): { remove(): void } }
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
  props: { route: { type: Object as PropType<RouteState>, required: true },
    tree: { type: Object as PropType<RouteTree<any>>, required: true } },
  setup(props): () => VNode {
    provide(routeKey, computed(() => props.route))
    return () => {
      const screen = props.tree.screens[props.route.name]!
      if (screen.navigator) return h(Navigator, { tree: screen.navigator, node: props.route.state! })
      return h(screen.component!, props.route.params)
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
    const screens = new Map<string, View>()
    const subscription = kind === 'tabs'
      ? (view as Tabs).addOnTabSelectedListener(i => {
        const route = props.node.routes[i]
        if (active && route) router.selectTab(props.node.key, route.name)
      })
      : (view as BackHost).addOnPopListener(count => {
        if (!active || count < 1) return
        if (!router.back(props.node.key, count)) {
          // Native Back has already removed these screens. Reattach their existing controllers.
          if (kind === 'split') (view as BackHost & { restoreScreens(): void }).restoreScreens()
          else {
            const removed = props.node.routes.slice(-count)
            queueMicrotask(() => {
              if (!active) return
              for (const route of removed) {
                const screen = screens.get(route.key)
                if (screen) view.appendChild(screen)
              }
            })
          }
        }
      })
    if (kind === 'tabs') watchEffect(() => { (view as Tabs).selectedIndex = props.node.index })
    onMounted(() => view.attachTo(parent))
    onBeforeUnmount(() => { active = false; subscription.remove(); view.removeFromParent() })
    return () => {
      const children: VNode[] = []
      if (kind === 'split') {
        children.push(h(RouteScreen, { key: 'split-placeholder' }), h(RouteScreen, { key: 'split-inspector' }))
      }
      for (const route of props.node.routes) {
        const options = Object.assign({}, ...optionsFor(props.tree, route.name))
        children.push(h(RouteScreen, { key: route.key,
          ref: instance => {
            const screen = (instance as { native: View } | null)?.native
            if (screen) screens.set(route.key, screen)
            else screens.delete(route.key)
          },
          title: options.title ?? route.name,
          headerShown: options.headerShown ?? true, modal: options.presentation === 'modal' },
        () => h(RouteContent, { route, tree: props.tree })))
      }
      return h('nitro-native', { view, layout: { flex: 1 } }, children)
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
