import { computed, markRaw, shallowRef, type Component } from '@vue/runtime-core'

import type { Image, ImageLoader } from 'nitro-ui-renderer/hybrids'
import type { AndroidBackTransition } from './android-back'
import type { SplitOptions } from './split-view'

type Params = Record<string, unknown>
type Names<P> = Extract<keyof P, string>
type RouteArgs<P, K extends Names<P>> = undefined extends P[K] ? [params?: P[K], target?: string] : [params: P[K], target?: string]
export interface PopToOptions { merge?: boolean; target?: string }
type PopToArgs<P, K extends Names<P>> = undefined extends P[K]
  ? [params?: P[K], options?: PopToOptions] : [params: P[K], options?: PopToOptions]
export interface RouteState { key: string; name: string; params?: Params; state?: NavigationState }
export interface NavigationState { key: string; index: number; routes: RouteState[] }
export interface NavigationTheme { background: string; text: string; primary: string }
export interface RouteOptions<P = Params | undefined> {
  androidBackTransition?: AndroidBackTransition
  onAndroidBackPress?: () => void
  sharedElementId?: string | ((params: P) => string | undefined)
  title?: string
  headerShown?: boolean
  headerTintColor?: string | number
  presentation?: 'card' | 'modal'
  sheetAllowedDetents?: readonly number[]
  sheetInitialDetentIndex?: number | 'last'
  sheetGrabberVisible?: boolean
  sheetCornerRadius?: number
  tabBarImage?: Image | ImageLoader
  tabBarSFSymbol?: string
  tabBarBadge?: string | number
  lazy?: boolean
  inspector?: Component
  inspectorTitle?: string
  focus?: (route: RouteState) => void
  blur?: (route: RouteState) => void
  beforeRemove?: (route: RouteState) => boolean | void
}
type Screen<P, K extends Names<P>> = RouteOptions<P[K]> & { group?: string; initialParams?: P[K] } & (
  { component: Component; navigator?: never } | { navigator: RouteTree<P>; component?: never }
)
export interface RouteTree<P> {
  type: 'stack' | 'tabs' | 'split'
  initialRoute: Names<P>
  screens: { [K in Names<P>]?: Screen<P, K> }
  split?: SplitOptions
  defaults?: RouteOptions
  groups?: Record<string, RouteOptions>
}
export type NavigationEvent =
  | { type: 'ready' } | { type: 'state'; state: NavigationState }
  | { type: 'focus' | 'blur'; route: RouteState }
  | { type: 'unhandled'; action: string }

const defaultTheme: NavigationTheme = { background: '#ffffff', text: '#171717', primary: '#995024' }
type Tree = RouteTree<any>
function definition(tree: Tree, name: string) {
  if (!Object.hasOwn(tree.screens, name)) throw new Error('Unknown route: ' + name)
  const screen = tree.screens[name]!
  if (screen.group && !Object.hasOwn(tree.groups ?? {}, screen.group)) throw new Error('Unknown route group: ' + screen.group)
  return screen
}
export function optionsFor(tree: Tree, name: string) {
  const screen = definition(tree, name)
  return [tree.defaults, screen.group ? tree.groups?.[screen.group] : undefined, screen]
}
function copy<T>(value: T): T { return JSON.parse(JSON.stringify(value)) as T }
// State is built from JSON values. Shared branches are already frozen on subsequent commits.
function freeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child)
    Object.freeze(value)
  }
  return value
}
function params(defaults?: Params, values?: Params) {
  return defaults || values ? copy({ ...defaults, ...values }) : undefined
}
interface Branch { node: NavigationState; tree: Tree }
function branches(node: NavigationState, tree: Tree, focused = false): Branch[] {
  const result = [{ node, tree }]
  for (const route of focused ? [node.routes[node.index]] : node.routes) {
    if (route.state) result.push(...branches(route.state, definition(tree, route.name).navigator!, focused))
  }
  return result
}
function replaceNode(root: NavigationState, key: string, next: NavigationState): NavigationState {
  if (root.key === key) return next
  const routes = root.routes.map(route => {
    if (!route.state) return route
    const state = replaceNode(route.state, key, next)
    return state === route.state ? route : { ...route, state }
  })
  return routes.every((route, i) => route === root.routes[i]) ? root : { ...root, routes }
}

/** A route tree and its serializable navigation state, independently owned by the app. */
export function createRouteNavigation<P extends { [K in keyof P]: object | undefined }>(
  tree: RouteTree<P>, options: { initialState?: NavigationState; theme?: NavigationTheme } = {},
) {
  let sequence = 0
  const mounted = shallowRef(false)
  const listeners = new Set<(event: NavigationEvent) => void>()
  const theme = shallowRef(freeze({ ...(options.theme ?? defaultTheme) }))
  function emit(event: NavigationEvent) { for (const fn of [...listeners]) fn(event) }
  function makeRoute(config: Tree, name: string, values?: Params): RouteState {
    const def = definition(config, name)
    return { key: 'r' + ++sequence, name, params: params(def.initialParams, values),
      state: def.navigator && initial(def.navigator) }
  }
  function initial(config: Tree): NavigationState {
    definition(config, config.initialRoute)
    const names = config.type === 'tabs' ? Object.keys(config.screens) : [config.initialRoute]
    return { key: 'n' + ++sequence, index: names.indexOf(config.initialRoute), routes: names.map(name => makeRoute(config, name)) }
  }
  function restored(input: NavigationState): NavigationState {
    const root = copy(input), keys = new Set<string>()
    let highest = sequence
    function take(key: string) {
      if (typeof key !== 'string' || !key || keys.has(key)) throw new TypeError('Route and navigator keys must be unique.')
      keys.add(key)
      if (/^[nr]\d+$/.test(key)) {
        const id = Number(key.slice(1))
        if (!Number.isSafeInteger(id) || id >= Number.MAX_SAFE_INTEGER) throw new RangeError('Invalid route key.')
        highest = Math.max(highest, id)
      }
    }
    function validate(node: NavigationState, config: Tree) {
      take(node.key)
      if (!Array.isArray(node.routes) || !Number.isInteger(node.index) || node.index < 0 || node.index >= node.routes.length) throw new Error('Invalid navigation index.')
      if (config.type === 'tabs') {
        const names = Object.keys(config.screens)
        if (names.length !== node.routes.length || names.some((n, i) => n !== node.routes[i].name)) throw new Error('Restored tabs must match the configured order.')
      } else if (node.index !== node.routes.length - 1 || (config.type === 'split' && node.routes[0].name !== config.initialRoute)) throw new Error('Invalid restored stack.')
      for (const route of node.routes) {
        take(route.key)
        const def = definition(config, route.name)
        if (route.params !== undefined && (!route.params || typeof route.params !== 'object' || Array.isArray(route.params))) throw new TypeError('Expected route parameters to be an object.')
        if (!!def.navigator !== !!route.state) throw new Error('Restored route does not match the configured navigator.')
        if (def.navigator) validate(route.state!, def.navigator)
      }
    }
    validate(root, tree)
    sequence = highest
    return root
  }
  const state = shallowRef(freeze(options.initialState ? restored(options.initialState) : initial(tree)))
  const focusedKeys = computed(() => new Set(branches(state.value, tree, true).map(({ node }) => node.routes[node.index].key)))
  function notifyFocus(type: 'focus' | 'blur', branch: Branch) {
    const route = copy(branch.node.routes[branch.node.index])
    for (const options of optionsFor(branch.tree, route.name)) options?.[type]?.(route)
    emit({ type, route })
  }
  function commit(next: NavigationState) {
    const old = state.value
    const kept = new Set(branches(next, tree).flatMap(b => b.node.routes.map(r => r.key)))
    for (const { node, tree: config } of branches(old, tree).reverse()) {
      for (const route of [...node.routes].reverse()) {
        if (!kept.has(route.key) && optionsFor(config, route.name).some(o => o?.beforeRemove?.(copy(route)) === false)) return false
      }
    }
    const before = branches(old, tree, true), after = branches(next, tree, true)
    const selected = (b: Branch) => b.node.routes[b.node.index].key
    state.value = freeze(next)
    if (mounted.value) {
      for (const b of before.reverse()) if (!after.some(a => selected(a) === selected(b))) notifyFocus('blur', b)
      for (const b of after) if (!before.some(a => selected(a) === selected(b))) notifyFocus('focus', b)
    }
    emit({ type: 'state', state: copy(next) })
    return true
  }
  function unhandled(action: string) { emit({ type: 'unhandled', action }); return false }
  function locate(target?: string) {
    const all = branches(state.value, tree, !target)
    return target ? all.filter(b => b.node.key === target) : all.reverse()
  }
  function go(name: string, values: Params | undefined, target?: string) {
    const b = locate(target).find(b => Object.hasOwn(b.tree.screens, name))
    if (!b) return unhandled('navigate')
    const node = b.node, routes = node.routes.slice()
    let index = b.tree.type === 'tabs' ? routes.findIndex(r => r.name === name) : node.index
    if (routes[index].name !== name) {
      routes.push(makeRoute(b.tree, name, values))
      index = routes.length - 1
    } else if (values) routes[index] = { ...routes[index], params: params(routes[index].params, values) }
    else if (node.index === index) return true
    return commit(replaceNode(state.value, node.key, { ...node, routes, index }))
  }
  function openScreen(action: 'push' | 'showDetail', name: string, values?: Params, target?: string) {
    const branch = locate(target).find(({ tree }) => (action === 'showDetail' ? tree.type === 'split' : tree.type !== 'tabs')
      && Object.hasOwn(tree.screens, name))
    if (!branch) return unhandled(action)
    const { node, tree: config } = branch
    if (config.type === 'split' && name === config.initialRoute) return unhandled(action)
    const kept = action === 'showDetail' ? node.routes.slice(0, 1) : node.routes
    const routes = [...kept, makeRoute(config, name, values)]
    return commit(replaceNode(state.value, node.key, { ...node, routes, index: routes.length - 1 }))
  }
  function pop(target?: string, count = 1) {
    const b = locate(target).find(b => b.tree.type !== 'tabs' && b.node.index > 0)
    if (!b || !Number.isInteger(count) || count < 1) return unhandled('back')
    const routes = b.node.routes.slice(0, Math.max(1, b.node.routes.length - count))
    return commit(replaceNode(state.value, b.node.key, { ...b.node, routes, index: routes.length - 1 }))
  }
  function findStack(name: string, target?: string) {
    return locate(target).find(b => b.tree.type === 'stack' && Object.hasOwn(b.tree.screens, name))
  }
  function replaceTop({ node, tree: config }: Branch, name: string, values?: Params) {
    const routes = [...node.routes.slice(0, -1), makeRoute(config, name, values)]
    return commit(replaceNode(state.value, node.key, { ...node, routes }))
  }
  return markRaw({
    tree,
    get state() { return state.value as Readonly<NavigationState> },
    get theme() { return theme.value as Readonly<NavigationTheme> },
    get isReady() { return mounted.value },
    getState: () => copy(state.value),
    isFocused: (routeKey: string) => focusedKeys.value.has(routeKey),
    setTheme(value: NavigationTheme) { theme.value = freeze({ ...value }) },
    restore(input: NavigationState) { return commit(restored(input)) },
    navigate<K extends Names<P>>(name: K, ...args: RouteArgs<P, K>) {
      return go(name, args[0] as Params | undefined, args[1])
    },
    push<K extends Names<P>>(name: K, ...args: RouteArgs<P, K>) {
      return openScreen('push', name, args[0] as Params | undefined, args[1])
    },
    replace<K extends Names<P>>(name: K, ...args: RouteArgs<P, K>) {
      const branch = findStack(name, args[1])
      if (!branch) return unhandled('replace')
      return replaceTop(branch, name, args[0] as Params | undefined)
    },
    popTo<K extends Names<P>>(name: K, ...args: PopToArgs<P, K>) {
      const [values, options] = args
      const branch = findStack(name, options?.target)
      if (!branch) return unhandled('popTo')
      const { node, tree: config } = branch
      const index = node.routes.map(route => route.name).lastIndexOf(name)
      if (index < 0) return replaceTop(branch, name, values as Params | undefined)
      const route = node.routes[index]
      const defaults = definition(config, name).initialParams
      const nextParams = options?.merge && !defaults && !values ? route.params
        : params(defaults, options?.merge ? { ...route.params, ...values } : values as Params | undefined)
      const routes = node.routes.slice(0, index + 1)
      routes[index] = { ...route, params: nextParams }
      return commit(replaceNode(state.value, node.key, { ...node, routes, index }))
    },
    popToTop(target?: string) {
      const branch = locate(target).find(b => b.tree.type === 'stack' && b.node.index > 0)
      if (!branch) return unhandled('popToTop')
      return pop(branch.node.key, branch.node.index)
    },
    showDetail<K extends Names<P>>(name: K, ...args: RouteArgs<P, K>) {
      return openScreen('showDetail', name, args[0] as Params | undefined, args[1])
    },
    setParams<K extends Names<P>>(name: K, values: Partial<NonNullable<P[K]>>, routeKey?: string) {
      for (const { node } of branches(state.value, tree, !routeKey).reverse()) {
        const i = routeKey ? node.routes.findIndex(r => r.key === routeKey) : node.index
        if (i < 0 || node.routes[i].name !== name) continue
        const routes = node.routes.slice()
        routes[i] = { ...routes[i], params: params(routes[i].params, values) }
        return commit(replaceNode(state.value, node.key, { ...node, routes }))
      }
      return unhandled('setParams')
    },
    back: pop,
    subscribe(listener: (event: NavigationEvent) => void) { listeners.add(listener); return () => listeners.delete(listener) },
    /** @internal */
    selectTab(target: string, name: string) { return go(name, undefined, target) },
    /** @internal */
    attach() {
      if (mounted.value) throw new Error('Navigation is already mounted.')
      mounted.value = true
      emit({ type: 'ready' })
      for (const b of branches(state.value, tree, true)) notifyFocus('focus', b)
    },
    /** @internal */
    detach() {
      mounted.value = false
      for (const b of branches(state.value, tree, true).reverse()) notifyFocus('blur', b)
    },
  })
}
export type RouteNavigation<P extends { [K in keyof P]: object | undefined } = any> = ReturnType<typeof createRouteNavigation<P>>
