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
  ScrollView: NativeView,
  ScrollViewContent: NativeView,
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

test('identical styles skip native work while pending layout cancels on unmount', async () => {
  const value = ref({ width: 20 })
  const frames: number[][] = []
  const oldSolve = nitroLayout.NLSolve
  let resize = () => {}
  let removed = false
  const controller = { view: new NativeView(), addOnSizeChangedListener(fn: () => void) {
    resize = fn
    return { remove() { removed = true } }
  } }
  nitroLayout.NLSolve = (_, w, h) => { frames.push([w, h]) }
  try {
    const app = mount(defineComponent(() => () => h(View, { layout: value.value })), controller as any)
    await nextTick()
    expect(frames).toEqual([[320, 640]])
    value.value = { width: 20 }
    await nextTick()
    expect(frames).toHaveLength(1)
    controller.view.getFrame = () => ({ width: 640, height: 320 })
    resize(); resize()
    await Promise.resolve()
    expect(frames.at(-1)).toEqual([640, 320])
    resize()
    app.unmount()
    await Promise.resolve()
    expect(frames).toHaveLength(2)
    expect(removed).toBe(true)
  } finally { nitroLayout.NLSolve = oldSolve }
})

test('reactive row, alignment and four margins reset on the existing native view', async () => {
  const calls: unknown[][] = []
  Object.assign(nitroLayout, {
    NLRow: 2, NLColumn: 1, NLAlignCenter: 3, NLAlignStretch: 4, NLPoint: 0,
    NLLeft: 1, NLRight: 2, NLTop: 3, NLBottom: 4,
    NLSetFlexDirection: (_: unknown, value: number) => calls.push(['direction', value]),
    NLSetAlignItems: (_: unknown, value: number) => calls.push(['align', value]),
    NLSetMargin: (_: unknown, edge: number, value: number) => calls.push(['margin', edge, value]),
  })
  const style = reactive<import('../src/layout').Layout>({})
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(View, { layout: style })), controller as any)
  const view = controller.view.children[0]
  Object.assign(style, { flexDirection: 'row', alignItems: 'center', margin: 7 })
  await nextTick()
  expect(calls).toContainEqual(['direction', 2])
  expect(calls).toContainEqual(['align', 3])
  for (const edge of [1, 2, 3, 4]) expect(calls).toContainEqual(['margin', edge, 7])
  delete style.flexDirection; delete style.alignItems; delete style.margin
  await nextTick()
  expect(calls).toContainEqual(['direction', 1])
  expect(calls).toContainEqual(['align', 4])
  for (const edge of [1, 2, 3, 4]) expect(calls).toContainEqual(['margin', edge, 0])
  expect(controller.view.children[0]).toBe(view)
  app.unmount()
})

test('reordered keyed inputs keep their native instance and edit the correct record', async () => {
  const keys = ref(['one', 'two', 'three'])
  const changes: string[] = []
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(Fragment, null, keys.value.map(key =>
    h(Fragment, { key }, [h(TextInput, { 'onUpdate:modelValue': (text: string) => changes.push(key + '=' + text) })])))), controller as any)
  const original = controller.view.children.slice()
  keys.value.reverse()
  await nextTick()
  expect(controller.view.children).toEqual([...original].reverse())
  expect(controller.view.layoutNodePtr.children).toEqual([...original].reverse().map(v => v.layoutNodePtr))
  ;(controller.view.children[0] as Input).onEdit!({ text: 'new' })
  expect(changes).toEqual(['three=new'])
  app.unmount()
})
