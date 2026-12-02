import { createRenderer, type Component } from '@vue/runtime-core'
import { Application, Label, type TextInput, type View, type ViewController } from 'nitro-ui-renderer/hybrids'
import { updateLayout } from './layout'

type Element = {
  parent: Element | null
  children: HostNode[]
} & (
  | { kind: 'view'; native: View }
  | { kind: 'label'; native: Label }
  | { kind: 'input'; native: TextInput; stopObserving: () => void; onEdit?: (text: string) => void }
)

type Marker = { kind: 'text' | 'comment'; value: string; parent: Element | null }
type HostNode = Element | Marker

function isElement(node: HostNode): node is Element {
  return 'native' in node
}

function layoutNode(element: Element) {
  return nitroLayout.NLNodeFromHandle(element.native.layoutNodePtr)
}

function syncLabel(parent: Element) {
  if (parent.kind === 'label') {
    parent.native.text = parent.children.map(child => child.kind === 'text' ? child.value : '').join('')
    parent.native.afterUpdate()
  }
}

function detach(child: HostNode) {
  const parent = child.parent
  if (!parent) return
  if (isElement(child)) {
    parent.native.removeChild(child.native)
    nitroLayout.NLRemoveChild(layoutNode(parent), layoutNode(child))
  }
  parent.children.splice(parent.children.indexOf(child), 1)
  child.parent = null
  syncLabel(parent)
}

function dispose(node: HostNode) {
  if (!isElement(node)) return
  if (node.kind === 'input') node.stopObserving()
  node.children.forEach(dispose)
}

/** Mount a Vue tree into an existing native controller. Call app.unmount() to detach it. */
export function mount(component: Component, controller: ViewController) {
  const root: Element = { kind: 'view', native: controller.view, parent: null, children: [] }
  let queued = false
  let active = true
  function requestLayout() {
    if (queued || !active) return
    queued = true
    queueMicrotask(() => {
      queued = false
      if (!active) return
      const { width, height } = root.native.getFrame()
      const node = layoutNode(root)
      nitroLayout.NLSolve(node, width, height)
      nitroLayout.NLApplyLayout(node)
    })
  }

  const renderer = createRenderer<HostNode, Element>({
    createElement(tag) {
      const base = { parent: null, children: [] }
      switch (tag) {
        case 'nitro-view': return { ...base, kind: 'view', native: Application.createView() }
        case 'nitro-text': return { ...base, kind: 'label', native: new Label() }
        case 'nitro-input': {
          const native = Application.createTextInput(false)
          const size = native.addOnLayoutInvalidatedListener(requestLayout)
          const element: Element & { kind: 'input' } = {
            ...base, kind: 'input', native,
            stopObserving() {
              size.remove()
              edits.remove()
              element.onEdit = undefined
            },
          }
          const edits = native.addOnTextChangedListener(change => element.onEdit?.(change.text))
          return element
        }
        default: throw new Error(`Unsupported NitroUI element: ${tag}`)
      }
    },
    createText: value => ({ kind: 'text', value, parent: null }),
    createComment: value => ({ kind: 'comment', value, parent: null }),
    parentNode: node => node.parent,
    nextSibling(node) {
      const siblings = node.parent?.children
      return siblings?.[siblings.indexOf(node) + 1] ?? null
    },
    insert(child, parent, anchor) {
      if (anchor === child) return
      if (isElement(child) && parent.kind !== 'view') {
        throw new Error('Only View can contain native elements.')
      }
      if (child.kind === 'text' && child.value.trim() && parent.kind !== 'label') {
        throw new Error('Wrap text in a Text component.')
      }
      detach(child)
      // Vue uses empty text nodes and comments as fragment and v-if anchors.
      const index = anchor ? parent.children.indexOf(anchor) : parent.children.length
      if (isElement(child)) {
        const next = parent.children.slice(index).find(isElement)
        if (next) {
          parent.native.insertBefore(child.native, next.native)
          nitroLayout.NLInsertBefore(layoutNode(parent), layoutNode(child), layoutNode(next))
        } else {
          parent.native.appendChild(child.native)
          nitroLayout.NLAppendChild(layoutNode(parent), layoutNode(child))
        }
      }
      parent.children.splice(index, 0, child)
      child.parent = parent
      syncLabel(parent)
      requestLayout()
    },
    remove(node) {
      detach(node)
      dispose(node)
      requestLayout()
    },
    setText(node, text) {
      if (isElement(node)) throw new Error('Expected a Vue text node.')
      node.value = text
      if (node.parent) syncLabel(node.parent)
      requestLayout()
    },
    setElementText(node, text) {
      for (const child of [...node.children]) {
        detach(child)
        dispose(child)
      }
      if (node.kind === 'label') {
        node.children.push({ kind: 'text', value: text, parent: node })
        syncLabel(node)
      } else if (text.trim()) {
        throw new Error('Wrap text in a Text component.')
      }
      requestLayout()
    },
    patchProp(node, key, previous, next) {
      if (key === 'layout') updateLayout(layoutNode(node), next ?? {}, previous ?? {})
      else if (key === 'fontSize' && node.kind === 'label') node.native.fontSize = next ?? 17
      else if (key === 'modelValue' && node.kind === 'input') node.native.setText(next ?? '')
      else if (key === 'placeholder' && node.kind === 'input') node.native.placeholder = next ?? undefined
      else if (key === 'onEdit' && node.kind === 'input') {
        node.onEdit = next ?? undefined
        return
      } else return
      node.native.afterUpdate()
      requestLayout()
    },
  })

  const app = renderer.createApp(component)
  const size = controller.addOnSizeChangedListener(requestLayout)
  app.onUnmount(() => {
    active = false
    size.remove()
  })
  app.mount(root)
  return app
}
