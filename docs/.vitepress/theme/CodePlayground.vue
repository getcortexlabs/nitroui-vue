<script setup lang="ts">
import { ref } from 'vue'
import { acceptCode } from '../../../example/src/screens/codeRule'

const accepted = ref('')
const decision = ref('Waiting for an edit')
let composing = false

function apply(event: Event) {
  if (composing) return
  const input = event.target as HTMLInputElement
  const proposal = input.value
  const next = acceptCode({ text: accepted.value, proposedText: proposal })
  if (proposal === next) decision.value = 'Accepted'
  else if (proposal.toUpperCase() === next) decision.value = 'Uppercased'
  else decision.value = 'Rejected'
  accepted.value = next
  input.value = next
}
function commit(event: CompositionEvent) {
  composing = false
  apply(event)
}
</script>

<template>
  <div class="lab-panel">
    <div class="binding-preview">
      <span class="panel-heading">Browser preview</span>
      <div class="field-preview">
        <label for="demo-code">Six-character code</label>
        <input id="demo-code" autocomplete="off" spellcheck="false" placeholder="e.g. ab1234"
          @input="apply" @compositionstart="composing = true" @compositionend="commit" />
      </div>
    </div>
    <div class="inspector">
      <span class="panel-heading">Edit decision</span>
      <pre aria-live="polite"><code>{{ decision }}
modelValue = {{ JSON.stringify(accepted) }}</code></pre>
    </div>
  </div>
</template>
