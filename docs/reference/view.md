# View

`View` creates a native container. Its default slot accepts child components. Use a [layout object](/reference/layout) to set spacing and dimensions.

```vue
<View :layout="{ padding: 20, gap: 8 }">
  <Text>Account</Text>
  <TextInput v-model="name" placeholder="Your name" />
</View>
```
