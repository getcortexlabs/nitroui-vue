import { createElement } from 'react'
import { defineComponent, h, onUnmounted, shallowRef } from '@vue/runtime-core'
import { Platform } from 'nitro-ui-core'
import { expect, it, render, waitFor } from 'nitro-ui-harness'
import { createStackNavigator, NavigationContainer } from 'nitro-ui-navigation'
import { Text, type TextHandle } from '@getcortexlabs/nitroui-vue'
import { asReactScreen, useReactScreenProps } from '@getcortexlabs/nitroui-vue/react'

it('runs Vue screens under the original stack router, including its experimental action override', async () => {
  type Routes = { Home: undefined; Detail: { title: string } }
  const Stack = createStackNavigator<Routes>()
  const homeLabel = shallowRef<TextHandle | null>(null)
  const label = shallowRef<TextHandle | null>(null)
  let openDetail: (() => void) | undefined
  let goBack: (() => void) | undefined
  let ready = false
  let removals = 0
  const actions: string[] = []
  const Home = asReactScreen(defineComponent(() => () => h(Text, { ref: homeLabel, text: 'Home' })),
    ({ navigation }: { navigation: { navigate(name: 'Detail', params: Routes['Detail']): void } }) => {
      openDetail = () => navigation.navigate('Detail', { title: 'Inbox' })
      return {}
    })
  const Detail = asReactScreen(defineComponent({
    props: { title: { type: String, required: true } },
    setup(props) {
      const original = useReactScreenProps<{ navigation: { goBack(): void } }>()
      goBack = () => original.value.navigation.goBack()
      onUnmounted(() => { removals++ })
      return () => h(Text, { ref: label, text: props.title })
    },
  }), ({ route }: { route: { params: Routes['Detail'] } }) => route.params)
  const tree = createElement(NavigationContainer, { onReady: () => { ready = true }, children: createElement(Stack.Navigator, {
    initialRouteName: 'Home', UNSTABLE_router: base => ({
      getStateForAction(state, action, options) {
        actions.push(action.type)
        return base.getStateForAction(state, action, options)
      },
    }),
    children: [createElement(Stack.Screen, { key: 'home', name: 'Home', component: Home }),
      createElement(Stack.Screen, { key: 'detail', name: 'Detail', component: Detail })],
  }) })
  const screen = await render(tree)
  await waitFor(() => expect(ready && typeof openDetail === 'function').toBe(true))
  await waitFor(() => expect((homeLabel.value?.native?.getFrame().width ?? 0) > 0).toBe(true), { timeout: 4000 })
  // A harness mounts this stack into an already-visible window. UIKit animates
  // that first card too; a second push during the initial transition is ignored.
  if (Platform.OS === 'ios') await new Promise(resolve => setTimeout(resolve, 650))
  openDetail!()
  await waitFor(() => expect(label.value?.native?.text).toBe('Inbox'), { timeout: 4000 })
  expect(actions.includes('NAVIGATE')).toBe(true)
  goBack!()
  await waitFor(() => expect(removals).toBe(1))
  await screen.unmount()
})
