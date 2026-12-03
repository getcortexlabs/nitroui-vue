# Your first screen

The profile screen owns the name. Its child receives it as a prop and emits a clear event back to the form. Type into the native input to see the greeting change.

<<< ../../example/src/screens/Greeting.vue

## Follow one edit

1. The native control sends the complete text to its change listener.
2. `TextInput` emits `update:modelValue`. The `v-model` binding assigns that string to `name`.
3. Vue reevaluates the text slot and the renderer sets the native label's text.
4. NitroUI measures the updated content and applies its layout.

Try initializing `name` with your own name. Both the label and the field will use it on the first render. Clearing the field brings back the fallback greeting.

## Register the screen

The example imports the compiled component and registers it once. NitroUI calls its root factory when a window scene opens.

<<< ../../example/src/main.ts

## On iOS and Android

Both captures show the 0.1.0 example after typing **Rafa** into the native text field. The iOS app ran in Release on an iPhone 17 simulator. The Android app ran in Debug on a Pixel 7 emulator with API 36.

<div class="native-captures">
  <figure><img class="native-screen" src="/example-ios.png" width="200" alt="iPhone showing Hello, Rafa! above the active field containing Rafa." /><figcaption>iOS 26.2</figcaption></figure>
  <figure><img class="native-screen" src="/example-android.png" width="196" alt="Pixel showing Hello, Rafa! and the Android keyboard below the field." /><figcaption>Android API 36</figcaption></figure>
</div>

[Try the binding in the browser](/#playground) or [look up component props](/reference/components).
