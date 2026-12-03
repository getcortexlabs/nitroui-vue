import { defineComponent, h, inject, onBeforeUnmount, onMounted, provide, shallowRef, type Component, type InjectionKey } from '@vue/runtime-core'
import { NitroModules } from 'nitro-core'
import type { View, ViewController } from 'nitro-ui-renderer/hybrids'
import { controllerKey } from './renderer'

interface NativeStack extends View {
  attachTo(controller: ViewController): void
  removeFromParent(): void
  addOnPopListener(callback: (count: number) => void): { remove(): void }
}

interface NativeScreen extends View {
  viewController: ViewController
  presentation: 'card' | 'modal'
  headerShown: boolean
}

interface Navigation {
  present(component: Component, props?: Record<string, unknown>): void
  dismiss(): void
}
const navigationKey: InjectionKey<Navigation> = Symbol('Navigation')

export function useNavigation(): Navigation {
  const navigation = inject(navigationKey)
  if (!navigation) throw new Error('useNavigation() requires a NavigationStack ancestor.')
  return navigation
}

const Screen = defineComponent({
  props: { modal: Boolean },
  setup(props, { slots }) {
    const ScreenClass = NitroModules.getHybridClass<new () => NativeScreen>('navigation.NavigationScreen')
    const view = new ScreenClass()
    view.headerShown = false
    view.presentation = props.modal ? 'modal' : 'card'
    provide(controllerKey, view.viewController)
    const frame = shallowRef(view.viewController.view.getFrame())
    const size = view.viewController.addOnSizeChangedListener(value => {
      frame.value = { ...frame.value, ...value }
    })
    const node = nitroLayout.NLNodeFromHandle(view.layoutNodePtr)
    nitroLayout.NLSetPositionType(node, nitroLayout.NLAbsolute)
    nitroLayout.NLSetInset(node, nitroLayout.NLLeft, 0, nitroLayout.NLPoint)
    nitroLayout.NLSetInset(node, nitroLayout.NLTop, 0, nitroLayout.NLPoint)
    onBeforeUnmount(() => size.remove())
    return () => h('nitro-native', { view, layout: { width: frame.value.width, height: frame.value.height } }, slots.default?.())
  },
})

export const NavigationStack = defineComponent({
  name: 'NavigationStack',
  setup(_, { slots }) {
    const controller = inject(controllerKey)
    if (!controller) throw new Error('A NavigationStack must be mounted in a NitroUI controller.')
    const Stack = NitroModules.getHybridClass<new () => NativeStack>('navigation.NavigationStack')
    const view = new Stack()
    let nextId = 0
    const screens = shallowRef<{ id: number; component: Component; props?: Record<string, unknown> }[]>([])
    function pop(count: number) {
      if (count > 0) screens.value = screens.value.slice(0, Math.max(0, screens.value.length - count))
    }
    provide(navigationKey, {
      present(component, props) { screens.value = [...screens.value, { id: ++nextId, component, props }] },
      dismiss() { pop(1) },
    })
    const back = view.addOnPopListener(pop)
    onMounted(() => view.attachTo(controller))
    onBeforeUnmount(() => { back.remove(); view.removeFromParent() })
    return () => h('nitro-native', { view, layout: { flexGrow: 1 } }, [
      h(Screen, { key: 'root' }, slots),
      ...screens.value.map(screen => h(Screen, { key: screen.id, modal: true }, () => h(screen.component, screen.props))),
    ])
  },
})
