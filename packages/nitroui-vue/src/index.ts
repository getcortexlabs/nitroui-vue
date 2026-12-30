import 'nitro-ui-runtime'
import type { Component } from '@vue/runtime-core'
import { Application, ViewController, Window } from 'nitro-ui-renderer/hybrids'
import { mount } from './renderer'

export { Image, type ImageSource, type ImageHandle, type ImageStyle, type ImageDecodeSize, type ResizeMode } from './image'
export { createGesture, useGesture, GestureRecognizerState, type GestureRecognizer, type TapGesture, type PanGesture, type LongPressGesture, type GestureRelation } from './gestures'
export { AnimationCurve, useViewAnimation, type Animator } from './animation'
export { MaskedView, NativeMaskedView, type MaskedViewHandle } from './mask'
export { Pressable } from './pressable'
export { createRouteNavigation, type RouteTree, type RouteNavigation, type RouteContext, type RouteDescriptor, type NavigationActions, type RouteState, type TabBackBehavior, type NavigationState, type NavigationEvent, type NavigationTheme, type RouteOptions, type PopToOptions } from './routes'
export { useSplitView, type SplitView, type SplitOptions, type SplitDisplayMode } from './split-view'
export { NavigationContainer, useRouteNavigation, useCurrentRoute, type NavigationContainerHandle } from './route-container'
export { viewPropsSetters, type ViewPropsExtension } from './view-props'
export { defineNativeView } from './native-view'
export { SharedElement } from './shared-element'
export { defaultBackTransition, zoomBackTransition, AndroidBackSwipeEdge, type AndroidBackTransition, type AndroidBackTransitionInput, type AndroidBackTransitionFrame, type AndroidBackTransitionStyle } from './android-back'
export { NavigationStack, useNavigation } from './navigation'
export { createListDataSource, ListDataSource, type ListItem, type ListRenderers, type ListDataSourceConfig, type ListSnapshot, type ReadableListSource } from './list-data'
export type { RefreshControl, ListAnchor } from './list-viewport'
export { ListView } from './list'
export { ScrollView, ScrollViewContent, Text, TextInput, View } from './components'
export type { BeforeTextChange, TextInputChange, TextInputEdit } from './components'
export type { ScrollEvent } from './scroll'
export type { IOSTextRenderer } from './components'
export type { Style, SharedStyle } from './style'
export { getViewLayoutNode, type Layout, type LayoutLength } from './layout'
export type ColorValue = string | number
declare const bundledFont: unique symbol
export type FontAsset = string & { readonly [bundledFont]: true }
export type Corner = NonNullable<import('nitro-ui-renderer/hybrids').View['maskedCorners']>[number]
export type CornerCurve = NonNullable<import('nitro-ui-renderer/hybrids').View['cornerCurve']>
export type Point3D = import('nitro-ui-renderer/hybrids').View['translation']
export { loadSymbolImage } from 'nitro-ui-renderer/symbols'
export type { SymbolSource, SFSymbolSource, MaterialSymbolSource, MaterialSymbolName, MaterialSymbolNames, MaterialSymbolStyle, MaterialSymbolWeight, SymbolScale, SymbolWeight } from 'nitro-ui-renderer/symbols'
export type EdgeInsets = import('nitro-ui-renderer/hybrids').View['safeAreaInsets']
export type FontWeight = NonNullable<import('nitro-ui-renderer/hybrids').Label['fontWeight']>
export type EllipsizeMode = NonNullable<import('nitro-ui-renderer/hybrids').Label['ellipsizeMode']>
export type TextRange = NonNullable<import('nitro-ui-renderer/hybrids').TextInput['selectedTextRange']>
export type ListenerSubscription = ReturnType<ViewController['addOnSizeChangedListener']>
export type GestureShouldBegin<T extends import('./gestures').GestureRecognizer> = (gesture: T, view: import('nitro-ui-renderer/hybrids').View) => boolean
export { processColor } from './style'
export { Application, ImageView, ViewController, Window, WindowScene } from 'nitro-ui-renderer/hybrids'
export type { NativeHandle, ViewHandle, TextHandle, TextInputHandle, PressableHandle, ScrollViewHandle, ListViewHandle, NavigationStackHandle } from './handles'
export { provideViewController, useViewController, useSafeAreaInsets, useViewControllerSize, useKeyboardInset } from './controller'
export { Appearance, Keyboard, dismissKeyboard, setColorScheme, useColorScheme, type ColorScheme, type ColorSchemeOverride, type KeyboardDismissOptions } from './environment'
export { useApplicationState, useSceneActivationState, useWindowScene, useOpenURL, useViewSize, type ApplicationState, type SceneActivationState, type Size } from './lifecycle'
export { mount }

export function registerApp(component: Component) {
  Application.registerRoot(scene => {
    const controller = new ViewController()
    controller.view.setBackgroundColor(0xffffffff)
    const window = new Window(scene, controller)
    const app = mount(component, controller, scene)
    // The runtime can outlive its window, and the next window mounts the app again.
    window.addOnClosedListener(() => app.unmount())
    return window
  })
}
