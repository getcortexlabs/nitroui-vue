import type { TextInputEdit } from '@getcortexlabs/nitroui-vue'

export function acceptCode({ text, proposedText }: TextInputEdit): string {
  return /^[0-9a-z]{0,6}$/i.test(proposedText) ? proposedText.toUpperCase() : text
}
