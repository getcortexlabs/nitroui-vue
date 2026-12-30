import { defineComponent, h, inject, onBeforeUnmount, onMounted, provide, shallowRef, toRaw, watchEffect, type Component, type InjectionKey, type PropType } from '@vue/runtime-core'
import { NitroModules } from 'nitro-core'
import type { View, ViewController } from 'nitro-ui-renderer/hybrids'
import { throwUnbundledMaterialSymbol } from 'nitro-ui-renderer/symbols'
import { provideViewController, useViewController, useViewControllerSize } from './controller'
import { exposeNative } from './handles'
import { color } from './style'
import type { RouteOptions } from './routes'

interface NativeStack extends View {
  attachTo(controller: ViewController): void
  removeFromParent(): void
  addOnPopListener(callback: (count: number) => void): { remove(): void }
}

interface ScreenProperties {
  sharedElementId: string | undefined
  androidBackTransition: RouteOptions['androidBackTransition']
  onAndroidBackPress: RouteOptions['onAndroidBackPress']
  presentation: 'card' | 'modal'
  headerShown: boolean
  title: string | undefined
  headerTintColor: number | undefined
  sheetAllowedDetents: number[] | undefined
  sheetInitialDetentIndex: number | undefined
  sheetGrabberVisible: boolean | undefined
  sheetCornerRadius: number | undefined
  tabBarImage: RouteOptions['tabBarImage']
  tabBarSFSymbol: string | undefined
  tabBarBadge: string | undefined
}
interface NativeScreen extends View, ScreenProperties { viewController: ViewController }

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

export const RouteScreen = defineComponent({
  props: { modal: Boolean, sharedElementId: String, androidBackTransition: Function as PropType<RouteOptions['androidBackTransition']>,
    onAndroidBackPress: Function as PropType<RouteOptions['onAndroidBackPress']>, title: String, headerShown: Boolean, options: Object as PropType<RouteOptions> },
  setup(props, { slots, expose }) {
    const ScreenClass = NitroModules.getHybridClass<new () => NativeScreen>('navigation.NavigationScreen')
    const view = new ScreenClass()
    expose({ native: view })
    const properties: ScreenProperties = view
    let previous: ScreenProperties | undefined
    watchEffect(() => {
      const options = props.options
      let detents = options?.sheetAllowedDetents?.slice()
      if (detents && previous?.sheetAllowedDetents?.length === detents.length &&
          detents.every((height, i) => height === previous!.sheetAllowedDetents![i])) detents = previous.sheetAllowedDetents
      const icon = options?.tabBarIcon
      if (icon && 'materialSymbol' in icon) throwUnbundledMaterialSymbol(icon)
      const next: ScreenProperties = {
        sharedElementId: props.sharedElementId, androidBackTransition: props.androidBackTransition, onAndroidBackPress: props.onAndroidBackPress,
        title: props.title, presentation: props.modal ? 'modal' : 'card', headerShown: props.headerShown,
        headerTintColor: color(options?.headerTintColor), sheetAllowedDetents: detents,
        sheetInitialDetentIndex: options?.sheetInitialDetentIndex === 'last' ? -1 : options?.sheetInitialDetentIndex,
        sheetCornerRadius: options?.sheetCornerRadius, sheetGrabberVisible: options?.sheetGrabberVisible,
        tabBarImage: toRaw(icon === undefined ? options?.tabBarImage : 'sfSymbol' in icon ? undefined : icon),
        tabBarSFSymbol: icon === undefined ? options?.tabBarSFSymbol : 'sfSymbol' in icon ? icon.sfSymbol : undefined,
        tabBarBadge: options?.tabBarBadge?.toString(),
      }
      // Native sheet and icon setters stage changes until afterUpdate. Keep the
      // current sheet detent when an unrelated route option changes.
      function apply<K extends keyof ScreenProperties>(key: K) {
        if (next[key] !== previous?.[key]) properties[key] = next[key]
      }
      for (const key of Object.keys(next) as (keyof ScreenProperties)[]) apply(key)
      previous = next
      view.afterUpdate()
    })
    onBeforeUnmount(() => {
      if (previous?.onAndroidBackPress) view.onAndroidBackPress = undefined
      if (previous?.androidBackTransition) view.androidBackTransition = undefined
    })
    provideViewController(view.viewController)
    const frame = useViewControllerSize(view.viewController)
    const node = nitroLayout.NLNodeFromHandle(view.layoutNodePtr)
    nitroLayout.NLSetPositionType(node, nitroLayout.NLAbsolute)
    nitroLayout.NLSetInset(node, nitroLayout.NLLeft, 0, nitroLayout.NLPoint)
    nitroLayout.NLSetInset(node, nitroLayout.NLTop, 0, nitroLayout.NLPoint)
    return () => h('nitro-native', { view, layout: { width: frame.value.width, height: frame.value.height } }, slots.default?.())
  },
})

export const NavigationStack = defineComponent({
  name: 'NavigationStack',
  setup(_, { slots, expose }) {
    const controller = useViewController()
    const hostRef = exposeNative(expose)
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
    return () => h('nitro-native', { view, ref: hostRef, layout: { flexGrow: 1 } }, [
      h(RouteScreen, { key: 'root' }, slots),
      ...screens.value.map(screen => h(RouteScreen, { key: screen.id, modal: true }, () => h(screen.component, screen.props))),
    ])
  },
})
