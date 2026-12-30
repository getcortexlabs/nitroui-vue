import { expect, test } from 'bun:test'
import { createRouteNavigation, type NavigationEvent, type RouteTree } from '../src/routes'

type Pages = { Library: undefined; Settings: undefined; Home: undefined; Note: { title: string } }

function setup() {
  let locked = false
  const calls: string[] = []
  const config: RouteTree<Pages> = {
    type: 'tabs', initialRoute: 'Library', screens: {
      Library: { navigator: { type: 'stack', initialRoute: 'Home',
        defaults: { focus: () => calls.push('default') },
        groups: { detail: { focus: () => calls.push('group'), beforeRemove: () => !locked } },
        screens: { Home: { component: {} }, Note: { component: {}, group: 'detail', focus: () => calls.push('screen') } },
      } },
      Settings: { component: {} },
    },
  }
  const nav = createRouteNavigation<Pages>(config)
  const events: NavigationEvent[] = []
  nav.subscribe(event => events.push(event))
  return { nav, events, calls, config, lock: (value: boolean) => { locked = value } }
}

test('a named screen retains its key on edits, blocked removals and a snapshot round trip', () => {
  const { nav, events, calls, config, lock } = setup()
  nav.attach()
  expect(nav.isReady).toBe(true)
  expect(events.map(e => e.type)).toEqual(['ready', 'focus', 'focus'])
  calls.length = 0
  nav.navigate('Note', { title: 'First' })
  expect(calls).toEqual(['default', 'group', 'screen'])
  const stack = nav.getState().routes[0].state!
  const note = stack.routes[1]
  nav.setParams('Note', { title: 'Edited' }, note.key)
  const saved = nav.getState()
  expect(saved.routes[0].state!.routes[1]).toMatchObject({ key: note.key, params: { title: 'Edited' } })
  lock(true)
  events.length = 0
  expect(nav.back(stack.key)).toBe(false)
  expect(events).toEqual([])
  lock(false)
  expect(nav.back(stack.key)).toBe(true)
  expect(events.map(e => e.type)).toEqual(['blur', 'focus', 'state'])
  expect(nav.restore(saved)).toBe(true)
  const again = createRouteNavigation<Pages>(config, { initialState: JSON.parse(JSON.stringify(saved)) })
  expect(again.getState()).toEqual(saved)
  again.navigate('Settings')
  again.navigate('Note', { title: 'Background' }, stack.key)
  expect(again.state.index).toBe(1)
  expect(again.getState().routes[0].state!.routes[1].params?.title).toBe('Background')
  expect(saved.routes[0].state!.routes[1].params?.title).toBe('Edited')
  nav.detach()
  expect(nav.isReady).toBe(false)
})

test('restore rejects duplicate identities or mismatched tabs and repeated native selection emits once', () => {
  const { nav, events } = setup()
  const start = nav.getState()
  expect(Object.isFrozen(nav.state.routes[0].state!.routes)).toBe(true)
  const invalid = nav.getState()
  invalid.routes[0].state!.key = invalid.key
  expect(() => nav.restore(invalid)).toThrow('unique')
  invalid.routes.reverse()
  expect(() => nav.restore(invalid)).toThrow('order')
  expect(nav.getState()).toEqual(start)
  nav.selectTab(start.key, 'Settings')
  nav.selectTab(start.key, 'Settings')
  expect(events.map(event => event.type)).toEqual(['tabPress', 'state', 'tabPress'])
  expect(nav.navigate('Note', { title: 'Unreachable' })).toBe(false)
  expect(events.at(-1)).toEqual({ type: 'unhandled', action: 'navigate' })
})

test('push gives repeated screens independent identities, and tab reselect preserves each stack', () => {
  const { nav, events } = setup()
  nav.push('Note', { title: 'One' })
  nav.push('Note', { title: 'Two' })
  const stack = nav.getState().routes[0].state!
  expect(stack.routes.map(r => r.name)).toEqual(['Home', 'Note', 'Note'])
  expect(stack.routes[1].key).not.toBe(stack.routes[2].key)
  nav.navigate('Settings')
  nav.selectTab(nav.state.key, 'Library')
  events.length = 0
  nav.selectTab(nav.state.key, 'Library')
  expect(events).toMatchObject([{ type: 'tabPress', route: { name: 'Library' } }])
  expect(nav.getState().routes[0].state).toEqual(stack)
  expect(nav.back()).toBe(true)
  expect(nav.getState().routes[0].state!.routes[1].params).toEqual({ title: 'One' })
})

test('showDetail replaces the complete detail history atomically and respects removal guards', () => {
  let locked = false
  const nav = createRouteNavigation<Pages>({
    type: 'split', initialRoute: 'Home', screens: {
      Home: { component: {} }, Note: { component: {}, beforeRemove: () => !locked },
    },
  })
  const sidebar = nav.state.routes[0].key
  nav.showDetail('Note', { title: 'One' })
  nav.push('Note', { title: 'Two' })
  const snapshot = nav.getState()
  locked = true
  expect(nav.showDetail('Note', { title: 'Three' })).toBe(false)
  expect(nav.getState()).toEqual(snapshot)
  locked = false
  expect(nav.showDetail('Note', { title: 'Three' })).toBe(true)
  expect(nav.state.routes).toHaveLength(2)
  expect(nav.state.routes[0].key).toBe(sidebar)
  expect(nav.state.routes[1].params).toEqual({ title: 'Three' })
  expect(nav.back()).toBe(true)
  expect(nav.showDetail('Home')).toBe(true)
  expect(nav.state.routes.map(r => r.name)).toEqual(['Home', 'Home'])
  expect(nav.popToTop()).toBe(true)
  expect(nav.replace('Note', { title: 'Detail from sidebar' })).toBe(true)
  expect(nav.state.routes.map(r => r.name)).toEqual(['Home', 'Note'])
  expect(nav.state.routes[0].key).toBe(sidebar)
  expect(nav.popTo('Home')).toBe(true)
  expect(nav.state.routes).toHaveLength(1)
})

test('replace can change the root, survives restore and respects removal guards', () => {
  const { nav, config, events, lock } = setup()
  nav.attach()
  const stack = nav.state.routes[0].state!
  events.length = 0
  expect(nav.replace('Note', { title: 'Welcome' }, stack.key)).toBe(true)
  const snapshot = nav.getState()
  const root = snapshot.routes[0].state!.routes[0]
  expect(root.key).not.toBe(stack.routes[0].key)
  expect(events.map(e => e.type)).toEqual(['blur', 'focus', 'state'])
  expect(createRouteNavigation(config, { initialState: snapshot }).getState()).toEqual(snapshot)
  lock(true)
  events.length = 0
  expect(nav.replace('Home')).toBe(false)
  expect(nav.getState()).toEqual(snapshot)
  expect(events).toEqual([])
  expect(nav.popToTop(stack.key)).toBe(false)
})

test('popTo finds the latest matching route, merges only on request, or replaces the top', () => {
  type Routes = { Start: undefined; Search: { term?: string; sort?: string } | undefined; End: undefined }
  const nav = createRouteNavigation<Routes>({ type: 'stack', initialRoute: 'Start', screens: {
    Start: { component: {} }, End: { component: {} }, Search: { component: {}, initialParams: { sort: 'name' } },
  } })
  nav.push('Search', { term: 'old' })
  nav.push('Search', { term: 'keep' })
  const latest = nav.state.routes[2].key
  nav.push('End')
  expect(nav.popTo('Search', { sort: 'date' }, { merge: true })).toBe(true)
  expect(nav.state.routes[2]).toMatchObject({ key: latest, params: { term: 'keep', sort: 'date' } })
  expect(nav.popTo('Search')).toBe(true)
  expect(nav.state.routes[2].params).toEqual({ sort: 'name' })
  expect(nav.popTo('End')).toBe(true)
  expect(nav.state.routes.map(r => r.name)).toEqual(['Start', 'Search', 'End'])
  expect(nav.popToTop()).toBe(true)
  expect(nav.state.routes.map(r => r.name)).toEqual(['Start'])
})

test('targeted background stack actions preserve active tab and multi-pop is guarded atomically', () => {
  const { nav, events, lock } = setup()
  const stack = nav.state.routes[0].state!.key
  nav.push('Note', { title: 'One' })
  nav.push('Note', { title: 'Two' })
  nav.navigate('Settings')
  lock(true)
  const saved = nav.getState()
  expect(nav.popTo('Home', undefined, { target: stack })).toBe(false)
  expect(nav.popToTop(stack)).toBe(false)
  expect(nav.getState()).toEqual(saved)
  lock(false)
  expect(nav.popToTop(stack)).toBe(true)
  expect(nav.state.index).toBe(1)
  expect(nav.replace('Settings', undefined, nav.state.key)).toBe(false)
  expect(events.at(-1)).toEqual({ type: 'unhandled', action: 'replace' })
})

test('tab back behaviors and full-history parameters survive a saved-state round trip', () => {
  type Tabs = { A: { value?: number } | undefined; B: undefined; C: undefined }
  const config: RouteTree<Tabs> = { type: 'tabs', initialRoute: 'B', screens: {
    A: { component: {} }, B: { component: {} }, C: { component: {} },
  } }
  const expected = { firstRoute: 'A', initialRoute: 'B', order: 'B', history: 'A', fullHistory: 'A', none: 'C' } as const
  for (const [behavior, after] of Object.entries(expected)) {
    const tree = { ...config, backBehavior: behavior as keyof typeof expected }
    const nav = createRouteNavigation<Tabs>(tree)
    nav.navigate('A', { value: 1 })
    nav.setParams('A', { value: 2 })
    nav.navigate('C')
    nav.navigate('A', { value: 3 })
    nav.navigate('C')
    const restored = createRouteNavigation<Tabs>(tree, { initialState: nav.getState() })
    expect(restored.back()).toBe(behavior !== 'none')
    expect(restored.state.routes[restored.state.index].name).toBe(after)
    if (behavior === 'fullHistory') {
      expect(restored.state.routes[0].params?.value).toBe(3)
      restored.back()
      restored.back()
      expect(restored.state.routes[0].params?.value).toBe(2)
    }
  }
})

test('derived route IDs select the right stack entry and discard superseded tab visits', () => {
  type Pages = { Start: undefined; Note: { id: string } }
  const screens: RouteTree<Pages>['screens'] = { Start: { component: {} },
    Note: { component: {}, getId: ({ params }) => params?.id } }
  const nav = createRouteNavigation<Pages>({ type: 'stack', initialRoute: 'Start', screens })
  nav.push('Note', { id: 'a' })
  const a = nav.state.routes[1].key
  nav.push('Note', { id: 'b' })
  nav.push('Note', { id: 'a' })
  expect(nav.state.routes.map(r => r.params?.id)).toEqual([undefined, 'b', 'a'])
  expect(nav.state.routes[2].key).toBe(a)
  nav.popTo('Note', { id: 'b' })
  expect(nav.state.routes.map(r => r.params?.id)).toEqual([undefined, 'b'])
  const tabs = createRouteNavigation<Pages>({ type: 'tabs', backBehavior: 'history', initialRoute: 'Start', screens })
  tabs.navigate('Note', { id: 'a' })
  const old = tabs.state.routes[1].key
  tabs.navigate('Start')
  tabs.navigate('Note', { id: 'b' })
  expect(tabs.state.history?.some(h => h.key === old)).toBe(false)
  const saved = tabs.getState()
  expect(() => tabs.restore({ ...saved, history: [{ key: old }] })).toThrow('history')
  expect(tabs.back()).toBe(true)
  expect(tabs.state.routes[tabs.state.index].name).toBe('Start')
})

test('changing a shared screen group key removes its old stack entries', async () => {
  const { nextTick, ref } = await import('@vue/runtime-core')
  const account = ref('alice')
  const nav = createRouteNavigation<{ Home: undefined; Detail: undefined }>({
    type: 'stack', initialRoute: 'Home', groups: { signedIn: { get navigationKey() { return account.value } } },
    screens: { Home: { component: {} }, Detail: { component: {}, group: 'signedIn' } },
  })
  nav.attach()
  nav.push('Detail')
  account.value = 'bob'
  await nextTick()
  expect(nav.state.routes.map(r => r.name)).toEqual(['Home'])
  nav.detach()
})

test('a split can start on a detail, preserve a matching route and repair legacy saved keys', () => {
  const tree: RouteTree<Pages> = {
    type: 'split', initialRoute: 'Note', screens: {
      Home: { component: {} },
      Note: { initialParams: { title: 'A' }, getId: ({ params }) => params?.title,
        navigator: { type: 'stack', initialRoute: 'Library', screens: { Library: { component: {} }, Settings: { component: {} } } } },
    },
  }
  const nav = createRouteNavigation(tree)
  expect(nav.state.routes.map(r => r.name)).toEqual(['Home', 'Note'])
  expect(nav.state.index).toBe(1)
  nav.navigate('Settings')
  const detail = nav.getState().routes[1]
  nav.push('Note', { title: 'B' })
  nav.showDetail('Note', { title: 'A' })
  expect(nav.state.routes[1]).toEqual(detail)
  expect(nav.state.routes).toHaveLength(2)
  const saved = nav.getState()
  const previous = { ...saved, routes: [detail], index: 0 }
  const restored = createRouteNavigation(tree, { initialState: previous })
  expect(restored.state.routes[0].name).toBe('Home')
  expect(restored.state.routes[1]).toEqual(detail)
  expect(restored.state.index).toBe(1)
  expect(new Set([restored.state.routes[0].key, detail.key, detail.state!.key]).size).toBe(3)
  expect(restored.back(detail.state!.key)).toBe(true)
  expect(restored.back()).toBe(true)
  expect(restored.state.routes.map(r => r.name)).toEqual(['Home'])
})
