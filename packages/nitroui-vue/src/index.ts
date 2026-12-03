import 'nitro-ui-runtime'
import type { Component } from '@vue/runtime-core'
import { Application, ViewController, Window } from 'nitro-ui-renderer/hybrids'
import { mount } from './renderer'

export { Image, type ImageHandle, type ImageStyle, type ImageDecodeSize, type ResizeMode } from './image'
export { createGesture, useGesture, GestureRecognizerState, type GestureRecognizer, type TapGesture, type PanGesture, type LongPressGesture } from './gestures'
export { AnimationCurve, useViewAnimation, type Animator } from './animation'
export { MaskedView, NativeMaskedView, type MaskedViewHandle } from './mask'
export { Pressable } from './pressable'
export { createRouteNavigation, type RouteTree, type RouteNavigation, type RouteState, type NavigationState, type NavigationEvent, type NavigationTheme, type RouteOptions, type PopToOptions } from './routes'
export { useSplitView, type SplitView, type SplitOptions, type SplitDisplayMode } from './split-view'
export { NavigationContainer, useRouteNavigation, useCurrentRoute, type NavigationContainerHandle } from './route-container'
export { defineNativeView } from './native-view'
export { SharedElement } from './shared-element'
export { defaultBackTransition, zoomBackTransition, AndroidBackSwipeEdge, type AndroidBackTransition, type AndroidBackTransitionInput, type AndroidBackTransitionFrame, type AndroidBackTransitionStyle } from './android-back'
export { NavigationStack, useNavigation } from './navigation'
export { createListDataSource, ListDataSource, type ListItem, type ListRenderers } from './list-data'
export type { RefreshControl, ListAnchor } from './list-viewport'
export { ListView } from './list'
export { ScrollView, Text, TextInput, View } from './components'
export type { BeforeTextChange, TextInputChange, TextInputEdit } from './components'
export type { Style, SharedStyle } from './style'
export type { Layout, LayoutLength } from './layout'
export type { NativeHandle, ViewHandle, TextHandle, TextInputHandle, PressableHandle, ScrollViewHandle, ListViewHandle, NavigationStackHandle } from './handles'
export { provideViewController, useViewController, useSafeAreaInsets, useViewControllerSize, useKeyboardInset } from './controller'
export { dismissKeyboard, setColorScheme, useColorScheme, type ColorScheme, type ColorSchemeOverride, type KeyboardDismissOptions } from './environment'
export { mount }

export function registerApp(component: Component) {
  Application.registerRoot(scene => {
    const controller = new ViewController()
    controller.view.setBackgroundColor(0xffffffff)
    const window = new Window(scene, controller)
    mount(component, controller)
    return window
  })
}
