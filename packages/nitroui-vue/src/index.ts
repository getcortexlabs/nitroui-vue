import 'nitro-ui-runtime'
import type { Component } from '@vue/runtime-core'
import { Application, ViewController, Window } from 'nitro-ui-renderer/hybrids'
import { mount } from './renderer'

export { Pressable } from './pressable'
export { NavigationStack, useNavigation } from './navigation'
export { ListView } from './list'
export { ScrollView, Text, TextInput, View } from './components'
export type { Style, SharedStyle } from './style'
export type { Layout, LayoutLength } from './layout'
export { mount }

export function registerApp(component: Component) {
  Application.registerRoot(scene => {
    const controller = new ViewController()
    controller.view.setBackgroundColor(0xffffffff)
    mount(component, controller)
    return new Window(scene, controller)
  })
}
