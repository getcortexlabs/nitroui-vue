# Gestures and native animations

Attach an array of recognizers with `gestureRecognizers` on `View`, `Text`, `TextInput`, `Image`, `ScrollView`, `ListView` or `Pressable`. Replacing the array detaches removed recognizers. A `Pressable` also keeps its own tap recognizer for `@press`. Set `isUserInteractionEnabled` on the view to control interaction, or set `gesture.isEnabled` on an individual recognizer.

`useGesture(kind, options)` creates a recognizer owned by the current Vue scope. It is disposed with that scope. `createGesture(kind, options)` gives the caller ownership. A view borrows it while mounted. Detach it before reattaching it to another view and call `dispose()` when finished. Keep recognizers created in setup in a plain variable or shallow ref. Callback arguments are the recognizer and its attached native view.

| Kind | Configuration and callback |
| --- | --- |
| `tap` | `numberOfTapsRequired`, `numberOfTouchesRequired`, `onTap` |
| `longPress` | `minimumPressDuration` in seconds, `allowableMovement`, touch and tap counts, `onLongPress` |
| `pan` | Minimum and maximum touch counts, `onPan`, `translation(view)`, `velocity(view)` |

All three accept a synchronous `gestureRecognizerShouldBegin(gesture, view)` predicate. For a draggable card inside a vertical scroll view, accept the pan when its initial horizontal translation exceeds its vertical translation. Use the same parent coordinate space throughout the drag.

```vue
<script setup lang="ts">
import { useTemplateRef } from '@vue/runtime-core'
import { View, Text, AnimationCurve, GestureRecognizerState as State,
  useGesture, useViewAnimation, type ViewHandle } from '@getcortexlabs/nitroui-vue'

const card = useTemplateRef<ViewHandle>('card')
const motion = useViewAnimation(card)
const hold = useGesture('longPress', {
  minimumPressDuration: 0.12,
  onLongPress({ state }) {
    if (state === State.Began) {
      motion.timing(0.14, AnimationCurve.EaseOut, view => view.setScale(0.88, 0.88, 1))
    } else if (state === State.Ended || state === State.Cancelled) {
      motion.spring(0.45, 0.76, view => view.setScale(1, 1, 1))
    }
  },
})
</script>

<template><View ref="card" :gestureRecognizers="[hold]"><Text>Hold to preview</Text></View></template>
```

`timing(duration, curve, changes, delay?)` and `spring(duration, dampingRatio, changes, delay?)` start a native animator. Times are in seconds. The timing curves are `Linear`, `EaseIn`, `EaseOut` and `EaseInOut`. The controller provides `pause()`, `resume()` and `stop()`. Starting another run cancels the previous one, including a pending delay. Clearing the template ref or disposing its Vue scope stops the animator.

An imperative transform changes the drawn view and leaves its layout space intact. Vue writes a style property when its bound value changes. An unrelated render with the same style leaves the transform alone. To hand control back to Vue, stop the animator and change the bound value. **Gestures and motion** demonstrates this with **Apply style**.
