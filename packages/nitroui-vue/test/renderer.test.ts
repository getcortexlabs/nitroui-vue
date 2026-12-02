import { expect, mock, test } from 'bun:test'
import { Fragment, defineComponent, h, nextTick, reactive, ref } from '@vue/runtime-core'
import { Text, TextInput, View } from '../src/components'

class NativeView {
  children: NativeView[] = []
  // The test uses the layout object itself as the opaque native handle.
  layoutNodePtr = { children: [] as NativeView['layoutNodePtr'][] }
  appendChild(child: NativeView) { this.children.push(child) }
  insertBefore(child: NativeView, anchor: NativeView) {
    this.children.splice(this.children.indexOf(anchor), 0, child)
  }
  removeChild(child: NativeView) {
    expect(this.children).toContain(child)
    this.children.splice(this.children.indexOf(child), 1)
  }
  afterUpdate() {}
  getFrame() { return { width: 320, height: 640 } }
}

class Label extends NativeView {
  text = ''
}

class Input extends NativeView {
  text = ''
  onEdit?: (change: { text: string }) => void
  setText(text: string) { this.text = text }
  addOnLayoutInvalidatedListener() { return { remove() {} } }
  addOnTextChangedListener(handler: Input['onEdit']) {
    this.onEdit = handler
    return { remove: () => { this.onEdit = undefined } }
  }
}

mock.module('nitro-ui-renderer/hybrids', () => ({
  Application: { createView: () => new NativeView(), createTextInput: () => new Input() },
  Label,
}))

type Node = NativeView['layoutNodePtr']
const widths = new WeakMap<Node, number>()
Object.assign(globalThis, {
  nitroLayout: {
    NLNodeFromHandle: (node: Node) => node,
    NLSetWidth: (node: Node, width: number) => widths.set(node, width),
    NLAppendChild: (parent: Node, child: Node) => parent.children.push(child),
    NLInsertBefore: (parent: Node, child: Node, anchor: Node) =>
      parent.children.splice(parent.children.indexOf(anchor), 0, child),
    NLRemoveChild(parent: Node, child: Node) {
      expect(parent.children).toContain(child)
      parent.children.splice(parent.children.indexOf(child), 1)
    },
    NLSolve() {},
    NLApplyLayout() {},
  },
})

const { mount } = await import('../src/renderer')

function makeController() {
  return { view: new NativeView(), addOnSizeChangedListener: () => ({ remove() {} }) }
}

test('native edits update Vue text and unmount releases the input listener', async () => {
  const name = ref('Ada')
  const controller = makeController()
  const component = defineComponent(() => () => h(View, null, () => [
    h(Text, null, () => ['Hello, ', name.value]),
    h(TextInput, { modelValue: name.value, 'onUpdate:modelValue': (text: string) => { name.value = text } }),
  ]))
  const app = mount(component, controller as unknown as Parameters<typeof mount>[1])
  const [label, input] = controller.view.children[0].children as [Label, Input]
  expect(input.text).toBe('Ada')
  input.onEdit!({ text: 'Lin' })
  await nextTick()
  expect(label.text).toBe('Hello, Lin')
  expect(input.text).toBe('Lin')
  app.unmount()
  expect(input.onEdit).toBeUndefined()
  expect(controller.view.children).toEqual([])
})

test('keyed fragments move the same views in both native and layout order', async () => {
  const items = ref(['a', 'b', 'c'])
  const controller = makeController()
  const app = mount(defineComponent(() => () =>
    h(Fragment, null, items.value.map(id => h(Text, { key: id }, () => id))),
  ), controller as unknown as Parameters<typeof mount>[1])
  const root = controller.view
  const [a, , c] = root.children
  items.value = ['c', 'a']
  await nextTick()
  expect(root.children).toHaveLength(2)
  expect(root.children[0]).toBe(c)
  expect(root.children[1]).toBe(a)
  expect(root.layoutNodePtr.children).toHaveLength(2)
  expect(root.layoutNodePtr.children[0]).toBe(c.layoutNodePtr)
  expect(root.layoutNodePtr.children[1]).toBe(a.layoutNodePtr)
  app.unmount()
})

test('mutating and removing a reactive width updates the existing layout node', async () => {
  const layout = reactive<{ width?: number }>({ width: 80 })
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(View, { layout })),
    controller as unknown as Parameters<typeof mount>[1])
  const node = controller.view.children[0].layoutNodePtr
  expect(widths.get(node)).toBe(80)
  layout.width = 120
  await nextTick()
  expect(widths.get(node)).toBe(120)
  delete layout.width
  await nextTick()
  expect(widths.get(node)).toBeNaN()
  app.unmount()
})
