# NavigationStack

Put the first screen inside `<NavigationStack>`. A descendant calls `useNavigation()` during setup. Call `navigation.present(Detail, { name })` to open a component with props or `navigation.dismiss()` to close the top screen.

```vue
<NavigationStack><Profile /></NavigationStack>
```

The stack uses the native navigation module included with the NitroUI 0.3.0 CLI host. The previous screen stays mounted while a modal is visible. A completed iOS sheet dismissal or Android system Back removes the dismissed Vue subtree. A cancelled gesture keeps it mounted. The example includes a form and a detail screen so you can type a value, dismiss the sheet and read the same value again.
