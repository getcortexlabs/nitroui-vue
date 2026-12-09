# Pressable

Wrap content in a `Pressable` and listen for `press`. A completed tap emits once. Dragging to scroll cancels the tap.

```vue
<Pressable accessibilityLabel="Save note" :disabled="saving" @press="save">
  <Text>Save</Text>
</Pressable>
```

Set `accessibilityLabel` to present the control as a native button with a single accessible name. Choose a label that describes the action. Touch, assistive activation and keyboard activation call the same `press` listener. The `disabled` prop makes the labelled button unavailable and suppresses activation. Unlabelled controls retain their touch behavior.

NitroUI 0.4.0 exposes tap recognizers and interaction enablement on a view. A native button name, role, disabled state and assistive action require an additional binding. The native semantics adapter is included with the renderer in this checkout. After adding the package to the app’s direct dependencies or upgrading from a build without the adapter, run `nitro-ui prepare` and rebuild the iOS and Android apps. Open **Masks and buttons** in the example to try a labelled button next to a disabled one.
