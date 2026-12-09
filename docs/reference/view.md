# View

`View` creates a native container. Its default slot accepts child components. Use a [layout object](/reference/layout) to set spacing and dimensions.

```vue
<View :layout="{ padding: 20, gap: 8 }">
  <Text>Account</Text>
  <TextInput v-model="name" placeholder="Your name" />
</View>
```

On iOS and Android API 31+, `style.boxShadow` takes an ordered array of shadows. To opt into Android’s RenderEffect path for outset shadows, set `androidBoxShadowRenderer: 'renderEffect'` in the same style object. Removing the option restores the default shadow renderer. It also applies to `Pressable`. [Upstream view styles](https://github.com/margelo/nitro-ui/blob/v0.4.0/packages/nitro-ui-renderer/src/StylePropSetters.ts)
