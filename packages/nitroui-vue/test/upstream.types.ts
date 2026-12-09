// A new public native prop in the pinned React SDK must have a Vue equivalent.
// Vue renders children, masks and content through slots and exposes refs as handles.
import type * as Original from 'nitro-ui-renderer'
import type * as Nav from 'nitro-ui-navigation'
import type * as Vue from '../src'

type Props<C extends abstract new (...args: any[]) => { $props: object }> = InstanceType<C>['$props']
type Missing<U, V> = Exclude<keyof U, keyof V | 'children' | 'ref' | 'key'>
type Covered<K extends never> = K

type NativeProps = Covered<
  Missing<Original.ViewProps, Props<typeof Vue.View>> |
  Missing<NonNullable<Original.ViewProps['layout']>, Vue.Layout> |
  Missing<Original.StyleProps, Vue.Style> |
  Missing<Original.TextProps, Props<typeof Vue.Text>> |
  Missing<Original.TextInputProps, Props<typeof Vue.TextInput>> |
  Missing<Original.ScrollViewProps, Props<typeof Vue.ScrollView>> |
  Missing<Original.ScrollViewContentProps, Props<typeof Vue.ScrollViewContent>> |
  Missing<Original.ImageProps, Props<typeof Vue.Image>> |
  Missing<Original.ImageStyleProps, Vue.ImageStyle> |
  Missing<Original.MaskedViewProps, Props<typeof Vue.MaskedView>> |
  Missing<Original.ListProps<{ item: string }>, Props<typeof Vue.ListView>> |
  Missing<Original.RefreshControl, Vue.RefreshControl> |
  Missing<Original.ListDataSource<{ item: string }>, Vue.ListDataSource<{ item: string }>>
>
type ScreenOptions = Covered<
  Missing<Nav.StackNavigationOptions, Vue.RouteOptions> |
  Missing<Nav.TabNavigationOptions, Vue.RouteOptions> |
  Missing<Nav.SplitNavigationOptions, Vue.RouteOptions> |
  Missing<Nav.SplitView, Vue.SplitView>
>

type TextProps = Props<typeof Vue.Text>
const compact: TextProps = { iosRenderer: 'core-text', numberOfLines: 1 }
// @ts-expect-error the Core Text implementation draws one line
const multiline: TextProps = { iosRenderer: 'core-text', numberOfLines: 2 }
// @ts-expect-error a Core Text label requires an explicit line limit
const unlimited: TextProps = { iosRenderer: 'core-text' }
declare const source: Original.ListDataSource<{ note: string }>
const compatibleSource: Props<typeof Vue.ListView>['dataSource'] = source
const onScroll: NonNullable<Props<typeof Vue.ScrollView>['onScroll']> = event => { const offset: number = event.contentOffset.y }
