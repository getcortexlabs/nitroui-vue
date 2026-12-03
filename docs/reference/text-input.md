# TextInput

| Prop or event | Native behavior |
| --- | --- |
| `modelValue`, `update:modelValue` | Bind the entire current string through `v-model`. Native edits can include provisional IME text. Programmatic writes bypass the edit callback and emit no native edit. |
| `defaultValue` | Initial text for an uncontrolled field. A defined model value takes priority. Later default changes apply to the next field that mounts. |
| `multiline` | Creates a native multiline editor. Changing the mode recreates the native field. A controlled model survives the change. Focus, selection and uncontrolled edits belong to the old field. A new Vue key also starts a fresh field. |
| `onBeforeTextChange` | Synchronous function from `TextInputEdit` to string. Return `edit.proposedText` to accept, `edit.text` to reject or a replacement to transform. The SDK evaluates IME composition when it commits. |
| `@textChanged`, `@selectionChanged` | Receive a `TextInputChange` snapshot with `text`, optional `selectedTextRange` and optional `markedTextRange`. Offsets use UTF-16, with an exclusive end. Equal endpoints represent a caret. |
| `placeholder`, `layout`, `style` | Set the empty-field hint, editing area and surface. Give a multiline field room for several lines. |

```vue
<script setup lang="ts">
import { ref } from '@vue/runtime-core'
import { TextInput, type TextInputEdit } from '@getcortexlabs/nitroui-vue'

const code = ref('')
function acceptCode({ text, proposedText }: TextInputEdit) {
  return /^[0-9a-z]{0,6}$/i.test(proposedText) ? proposedText.toUpperCase() : text
}
</script>

<template>
  <TextInput v-model="code" :onBeforeTextChange="acceptCode" />
  <TextInput multiline defaultValue="Draft" :layout="{ height: 100 }" />
</template>
```

Pass the decision function as a prop so its return value reaches native code immediately. Read `text`, `selectedTextRange`, `markedTextRange` and `isFocused` through a [native template ref](/reference/native-refs). The same handle supports `focus()` and `blur()`.
