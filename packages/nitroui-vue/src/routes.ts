import { computed, markRaw, shallowRef, watch, type VNodeChild, type Component } from '@vue/runtime-core'

import type { Image, ImageLoader } from 'nitro-ui-renderer/hybrids'
import type { AndroidBackTransition } from './android-back'
import type { MaterialSymbolSource, SFSymbolSource } from 'nitro-ui-renderer/symbols'
import type { SplitOptions } from './split-view'

type Params = Record<string, unknown>
type Names<P> = Extract<keyof P, string>
type RouteArgs<P, K extends Names<P>> = undefined extends P[K] ? [params?: P[K], target?: string] : [params: P[K], target?: string]
export interface PopToOptions { merge?: boolean; target?: string }
type PopToArgs<P, K extends Names<P>> = undefined extends P[K]
  ? [params?: P[K], options?: PopToOptions] : [params: P[K], options?: PopToOptions]
export interface RouteState { key: string; name: string; params?: Params; state?: NavigationState }
interface TabVisit { key: string; params?: Params }
export type TabBackBehavior = 'firstRoute' | 'initialRoute' | 'order' | 'history' | 'fullHistory' | 'none'
export interface NavigationState { key: string; index: number; routes: RouteState[]; history?: readonly TabVisit[] }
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
  tabBarIcon?: Image | ImageLoader | Pick<SFSymbolSource, 'sfSymbol'> | MaterialSymbolSource
  tabBarImage?: Image | ImageLoader
  tabBarSFSymbol?: string
  tabBarBadge?: string | number
  tabBarActiveTintColor?: string | number
  tabBarInactiveTintColor?: string | number
  /** iOS 26 and later keep the system glass background. */
  tabBarBackgroundColor?: string | number
  /** Android only. */
  tabBarActiveIndicatorColor?: string | number
  lazy?: boolean
  inspector?: Component
  inspectorTitle?: string
  focus?: (route: RouteState) => void
  blur?: (route: RouteState) => void
  /** The user pressed this tab in the native bar, including the selected one. */
  tabPress?: (route: RouteState) => void
  beforeRemove?: (route: RouteState) => boolean | void
}
export interface NavigationActions {
  getState(): NavigationState
  navigate(name: string, params?: Params, target?: string): boolean
  back(target?: string, count?: number): boolean
  isFocused(key: string): boolean
}
export interface RouteContext { route: RouteState; theme: Readonly<NavigationTheme>; navigation: NavigationActions }
export interface RouteDescriptor {
  route: RouteState
  navigation: NavigationActions
  options: RouteOptions
  render(): VNodeChild
}
type OptionContext = RouteContext
type ScreenLayout = (context: RouteContext & { children: VNodeChild }) => VNodeChild
type Listeners = Pick<RouteOptions, 'focus' | 'blur' | 'tabPress' | 'beforeRemove'> & { state?: (state: NavigationState) => void }
type ScreenListeners = Listeners | ((context: RouteContext) => Listeners)
type GroupOptions = (RouteOptions & { navigationKey?: string; screenLayout?: ScreenLayout }) | OptionsFactory
type OptionsFactory = (context: OptionContext) => RouteOptions
type Screen<P, K extends Names<P>> = RouteOptions<P[K]> & {
  group?: string
  initialParams?: P[K]
  getId?: (context: { params: P[K] | undefined }) => string | undefined
  navigationKey?: string
  layout?: ScreenLayout
  listeners?: ScreenListeners
  options?: RouteOptions<P[K]> | OptionsFactory
} & (
  { component: Component; navigator?: never; getComponent?: never; render?: never } |
  { render: (context: RouteContext) => VNodeChild; component?: never; navigator?: never; getComponent?: never } |
  { getComponent: () => Component; navigator?: never; component?: never; render?: never } |
  { navigator: RouteTree<P>; component?: never; getComponent?: never; render?: never }
)
export interface RouteTree<P> {
  type: 'stack' | 'tabs' | 'split'
  initialRoute: Names<P>
  screens: { [K in Names<P>]?: Screen<P, K> }
  split?: SplitOptions
  backBehavior?: TabBackBehavior
  defaults?: RouteOptions | OptionsFactory
  screenLayout?: ScreenLayout
  layout?: (context: { state: NavigationState; navigation: NavigationActions; descriptors: Readonly<Record<string, RouteDescriptor>>; children: VNodeChild }) => VNodeChild
  screenListeners?: ScreenListeners
  groups?: Record<string, GroupOptions>
}
export type NavigationEvent =
  | { type: 'ready' } | { type: 'state'; state: NavigationState }
  | { type: 'focus' | 'blur' | 'tabPress'; route: RouteState }
  | { type: 'unhandled'; action: string }

const defaultTheme: NavigationTheme = { background: '#ffffff', text: '#171717', primary: '#995024' }
type Tree = RouteTree<any>
function definition(tree: Tree, name: string) {
  if (!Object.hasOwn(tree.screens, name)) throw new Error('Unknown route: ' + name)
  const screen = tree.screens[name]!
  if (screen.group && !Object.hasOwn(tree.groups ?? {}, screen.group)) throw new Error('Unknown route group: ' + screen.group)
  return screen
}
export function optionsFor(tree: Tree, route: RouteState, theme: Readonly<NavigationTheme>, navigation: NavigationActions) {
  const screen = definition(tree, route.name)
  const sources = [tree.defaults, screen.group ? tree.groups?.[screen.group] : undefined, screen, screen.options]
  return sources.map(option => typeof option === 'function' ? option({ route, theme, navigation }) : option)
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
  tree: RouteTree<P>, options: { initialState?: NavigationState; theme?: NavigationTheme; navigationInChildEnabled?: boolean } = {},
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
    const declared = Object.keys(config.screens)
    let names = [config.initialRoute]
    if (config.type === 'tabs') names = declared
    else if (config.type === 'split' && declared[0] !== config.initialRoute) names.unshift(declared[0])
    return { key: 'n' + ++sequence, index: names.indexOf(config.initialRoute), routes: names.map(name => makeRoute(config, name)) }
  }
  function restored(input: NavigationState): NavigationState {
    const root = copy(input), keys = new Set<string>()
    const missingSidebars: Branch[] = []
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
        if (node.history !== undefined && (!Array.isArray(node.history) || !node.history.length ||
            node.history.at(-1)?.key !== node.routes[node.index].key || node.history.some(visit =>
              !visit || !node.routes.some(route => route.key === visit.key) ||
              (visit.params !== undefined && (!visit.params || typeof visit.params !== 'object' || Array.isArray(visit.params)))))) {
          throw new Error('Invalid restored tab history.')
        }
        if (names.length !== node.routes.length || names.some((n, i) => n !== node.routes[i].name)) throw new Error('Restored tabs must match the configured order.')
      } else if (node.index !== node.routes.length - 1) throw new Error('Invalid restored stack.')
      if (config.type === 'split' && node.routes[0].name !== Object.keys(config.screens)[0]) missingSidebars.push({ node, tree: config })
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
    // Older snapshots could start on the detail. Keep existing keys and allocate
    // any missing sidebar only after all persisted route keys have been reserved.
    for (const { node, tree: config } of missingSidebars) {
      const name = Object.keys(config.screens)[0]
      const index = node.routes.findIndex(route => route.name === name)
      const sidebar = index < 0 ? makeRoute(config, name) : node.routes.splice(index, 1)[0]
      node.routes.unshift(sidebar)
      node.index = node.routes.length - 1
    }
    return root
  }
  const state = shallowRef(freeze(options.initialState ? restored(options.initialState) : initial(tree)))
  const focusedKeys = computed(() => new Set(branches(state.value, tree, true).map(({ node }) => node.routes[node.index].key)))
  const actions: NavigationActions = { getState: () => copy(state.value), navigate: go, back: pop, isFocused: key => focusedKeys.value.has(key) }
  function listenersFor(config: Tree, route: RouteState) {
    const sources = [config.screenListeners, definition(config, route.name).listeners]
    return sources.map(listener => typeof listener === 'function' ? listener({ route, theme: theme.value, navigation: actions }) : listener)
  }
  function notify(type: 'focus' | 'blur' | 'tabPress', config: Tree, target: RouteState) {
    const route = copy(target)
    for (const options of [...optionsFor(config, route, theme.value, actions), ...listenersFor(config, route)]) options?.[type]?.(route)
    emit({ type, route })
  }
  function notifyFocus(type: 'focus' | 'blur', { node, tree: config }: Branch) { notify(type, config, node.routes[node.index]) }
  function commit(next: NavigationState) {
    const old = state.value
    const kept = new Set(branches(next, tree).flatMap(b => b.node.routes.map(r => r.key)))
    for (const { node, tree: config } of branches(old, tree).reverse()) {
      for (const route of [...node.routes].reverse()) {
        if (!kept.has(route.key) && [...optionsFor(config, route, theme.value, actions), ...listenersFor(config, route)].some(o => o?.beforeRemove?.(copy(route)) === false)) return false
      }
    }
    const before = branches(old, tree, true), after = branches(next, tree, true)
    const selected = (b: Branch) => b.node.routes[b.node.index].key
    state.value = freeze(next)
    if (mounted.value) {
      for (const b of before.reverse()) if (!after.some(a => selected(a) === selected(b))) notifyFocus('blur', b)
      for (const b of after) if (!before.some(a => selected(a) === selected(b))) notifyFocus('focus', b)
    }
    if (mounted.value) {
      for (const { node, tree: config } of branches(next, tree)) {
        for (const route of node.routes) {
          const local = definition(config, route.name).listeners
          if (!config.screenListeners && !local) continue
          for (const listener of listenersFor(config, route)) listener?.state?.(copy(next))
        }
      }
    }
    if (listeners.size) emit({ type: 'state', state: copy(next) })
    return true
  }
  function unhandled(action: string) { emit({ type: 'unhandled', action }); return false }
  function locate(target?: string) {
    const all = branches(state.value, tree, !target)
    return target ? all.filter(b => b.node.key === target) : all.reverse()
  }
  function tabVisit(route: RouteState, full: boolean): TabVisit {
    return full ? { key: route.key, params: route.params } : { key: route.key }
  }
  function tabSelection(branch: Branch, routes: RouteState[], index: number): NavigationState {
    const { node, tree: config } = branch
    const selected = routes[index]
    const behavior = config.backBehavior
    if (behavior !== 'history' && behavior !== 'fullHistory') return { ...node, routes, index }
    const full = behavior === 'fullHistory'
    const current = node.routes[node.index]
    const history = [...node.history ?? [tabVisit(current, full)]]
    if (full && history.at(-1)?.key === current.key) history[history.length - 1] = tabVisit(current, true)
    if (node.routes[index].key !== selected.key) {
      const stale = node.routes[index].key
      for (let i = history.length - 1; i >= 0; i--) if (history[i].key === stale) history.splice(i, 1)
    }
    const visit = tabVisit(selected, full)
    if (!full) return { ...node, routes, index, history: [...history.filter(v => v.key !== visit.key), visit] }
    if (history.at(-1)?.key === selected.key) history[history.length - 1] = visit
    else history.push(visit)
    return { ...node, routes, index, history }
  }
  function tabBack({ node, tree: config }: Branch): NavigationState | undefined {
    const mode = config.backBehavior ?? 'firstRoute'
    if (mode === 'none') return
    if (mode === 'history' || mode === 'fullHistory') {
      const history = node.history?.slice(0, -1)
      const visit = history?.at(-1)
      if (!visit) return
      const index = node.routes.findIndex(r => r.key === visit.key)
      if (index < 0) return
      const routes = node.routes.slice()
      if (mode === 'fullHistory') routes[index] = { ...routes[index], params: visit.params }
      return { ...node, routes, index, history }
    }
    const index = mode === 'order' ? node.index - 1 : mode === 'initialRoute'
      ? node.routes.findIndex(route => route.name === config.initialRoute) : 0
    if (index >= 0 && index !== node.index) return { ...node, index }
  }
  function go(name: string, values: Params | undefined, target?: string) {
    const candidates = locate(target)
    if (!target && options.navigationInChildEnabled) candidates.push(...branches(state.value, tree))
    const b = candidates.find(b => Object.hasOwn(b.tree.screens, name))
    if (!b) return unhandled('navigate')
    const node = b.node, routes = node.routes.slice()
    let index = b.tree.type === 'tabs' ? routes.findIndex(r => r.name === name) : node.index
    const getId = definition(b.tree, name).getId
    const id = getId?.({ params: values })
    if (getId && b.tree.type !== 'tabs' && id !== undefined) {
      const previous = routes.findIndex(route => route.name === name && getId({ params: route.params }) === id)
      if (previous >= 0) {
        const [route] = routes.splice(previous, 1)
        if (b.tree.type === 'split' && previous === 0) routes.length = 0
        routes.push({ ...route, params: params(definition(b.tree, name).initialParams, values) })
        return commit(replaceNode(state.value, node.key, { ...node, routes, index: routes.length - 1 }))
      }
    }
    if (routes[index].name !== name || (b.tree.type !== 'tabs' && getId && getId({ params: routes[index].params }) !== id)) {
      routes.push(makeRoute(b.tree, name, values))
      index = routes.length - 1
    } else if (b.tree.type === 'tabs' && getId && getId({ params: routes[index].params }) !== id) {
      routes[index] = makeRoute(b.tree, name, values)
    } else if (values) routes[index] = { ...routes[index], params: params(routes[index].params, values) }
    else if (node.index === index) return true
    const next = b.tree.type === 'tabs' ? tabSelection(b, routes, index) : { ...node, routes, index }
    return commit(replaceNode(state.value, node.key, next))
  }
  function openScreen(action: 'push' | 'showDetail', name: string, values?: Params, target?: string) {
    const branch = locate(target).find(({ tree }) => (action === 'showDetail' ? tree.type === 'split' : tree.type !== 'tabs')
      && Object.hasOwn(tree.screens, name))
    if (!branch) return unhandled(action)
    const { node, tree: config } = branch
    const screen = definition(config, name)
    const id = screen.getId?.({ params: values })
    if (action === 'push' && id !== undefined) {
      return go(name, values, node.key)
    }
    const kept = action === 'showDetail' ? node.routes.slice(0, 1) : node.routes
    const existing = id === undefined ? undefined : node.routes.find((route, index) =>
      index > 0 && route.name === name && screen.getId!({ params: route.params }) === id)
    const sidebar = kept[0]
    if (action === 'showDetail' && !existing && id !== undefined && sidebar.name === name && screen.getId!({ params: sidebar.params }) === id) {
      const route = { ...sidebar, params: params(screen.initialParams, values) }
      return commit(replaceNode(state.value, node.key, { ...node, routes: [route], index: 0 }))
    }
    const detail = existing ? { ...existing, params: params(screen.initialParams, values) } : makeRoute(config, name, values)
    const routes = [...kept, detail]
    return commit(replaceNode(state.value, node.key, { ...node, routes, index: routes.length - 1 }))
  }
  function pop(target?: string, count = 1) {
    if (!Number.isInteger(count) || count < 1) return unhandled('back')
    for (const branch of locate(target)) {
      const { node, tree: config } = branch
      if (config.type === 'tabs') {
        const next = tabBack(branch)
        if (next) return commit(replaceNode(state.value, node.key, next))
      } else if (node.index > 0) {
        const routes = node.routes.slice(0, Math.max(1, node.routes.length - count))
        return commit(replaceNode(state.value, node.key, { ...node, routes, index: routes.length - 1 }))
      }
    }
    return unhandled('back')
  }
  function findStack(name: string, target?: string) {
    return locate(target).find(b => b.tree.type !== 'tabs' && Object.hasOwn(b.tree.screens, name))
  }
  function replaceTop({ node, tree: config }: Branch, name: string, values?: Params) {
    const routes = [...node.routes.slice(0, -1), makeRoute(config, name, values)]
    if (config.type === 'split' && routes[0].name !== Object.keys(config.screens)[0]) routes.unshift(node.routes[0])
    return commit(replaceNode(state.value, node.key, { ...node, routes, index: routes.length - 1 }))
  }
  let stopWatchingKeys: (() => void) | undefined
  function watchNavigationKeys() {
    // Track declared keys, including screens which are currently outside the stack.
    const specs: { tree: Tree; name: string }[] = []
    function collect(config: Tree) {
      for (const [name, def] of Object.entries(config.screens)) {
        if (!def) continue
        specs.push({ tree: config, name })
        if (def.navigator) collect(def.navigator)
      }
    }
    collect(tree)
    return watch(() => specs.map(({ tree: config, name }) => {
      const screen = definition(config, name)
      const group = screen.group ? config.groups?.[screen.group] : undefined
      return JSON.stringify([typeof group === 'object' ? group.navigationKey : undefined, screen.navigationKey])
    }), (next, old) => {
      const changed = specs.filter((_, i) => old[i] !== next[i])
      if (!changed.length) return
      function reset(node: NavigationState, config: Tree): NavigationState {
        const affected = (name: string) => changed.some(spec => spec.tree === config && spec.name === name)
        const routes = node.routes.flatMap(route => {
          if (affected(route.name)) return config.type === 'tabs' || (config.type === 'split' && route.key === node.routes[0].key)
            ? [makeRoute(config, route.name)] : []
          if (!route.state) return [route]
          const state = reset(route.state, definition(config, route.name).navigator!)
          return [state === route.state ? route : { ...route, state }]
        })
        if (routes.every((r, i) => r === node.routes[i]) && routes.length === node.routes.length) return node
        if (!routes.length) routes.push(makeRoute(config, config.initialRoute))
        const index = config.type === 'tabs' ? node.index : routes.length - 1
        const history = node.history?.filter(visit => routes.some(route => route.key === visit.key))
        if (history && history.at(-1)?.key !== routes[index].key) history.push(tabVisit(routes[index], config.backBehavior === 'fullHistory'))
        return { ...node, routes, index, history }
      }
      const nextState = reset(state.value, tree)
      if (nextState !== state.value) commit(nextState)
    })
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
      const getId = definition(config, name).getId
      const id = getId?.({ params: values })
      let index = node.routes.length - 1
      while (index >= 0) {
        const candidate = node.routes[index]
        if (candidate.name === name && (id === undefined || getId!({ params: candidate.params }) === id)) break
        index--
      }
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
      const branch = locate(target).find(b => b.tree.type !== 'tabs' && b.node.index > 0)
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
    selectTab(target: string, name: string) {
      const find = () => {
        const branch = locate(target).find(b => b.tree.type === 'tabs')
        const route = branch?.node.routes.find(r => r.name === name)
        return branch && route && { branch, route }
      }
      const pressed = find()
      if (!pressed) return false
      notify('tabPress', pressed.branch.tree, pressed.route)
      // A listener can change this tab's params or remove its navigator.
      const current = find()
      return current ? go(name, current.route.params, target) : false
    },
    /** @internal */
    attach() {
      if (mounted.value) throw new Error('Navigation is already mounted.')
      stopWatchingKeys = watchNavigationKeys()
      mounted.value = true
      emit({ type: 'ready' })
      for (const b of branches(state.value, tree, true)) notifyFocus('focus', b)
    },
    /** @internal */
    detach() {
      stopWatchingKeys?.()
      mounted.value = false
      for (const b of branches(state.value, tree, true).reverse()) notifyFocus('blur', b)
    },
  })
}
export type RouteNavigation<P extends { [K in keyof P]: object | undefined } = any> = ReturnType<typeof createRouteNavigation<P>>
