import { createRenderer, queuePostFlushCb, type Component } from '@vue/runtime-core'
import { Application, Label, ScrollView, ScrollViewContent, type TextInput, type View, type ViewController, type WindowScene } from 'nitro-ui-renderer/hybrids'
import type { TextInputChange } from './components'
import { color, updateStyle } from './style'
import { getViewLayoutNode, sameLayout, updateLayout } from './layout'

import { extendedSetter } from './view-props'
import { controllerKey } from './controller'
import { sceneKey } from './lifecycle'

type Element = {
  layoutNode?: ReturnType<typeof getViewLayoutNode>
  invalidateRoot?: () => void
  needsCommit?: boolean
  gestures?: readonly import('./gestures').GestureRecognizer[]
  interactive?: boolean
  appliedInteraction?: boolean
  parent: Element | null
  children: HostNode[]
  paintContainer?: ReturnType<typeof Application.createView>
} & (
  | { kind: 'view'; native: View; scroll?: ScrollView }
  | { kind: 'label'; native: Label; text: string }
  | { kind: 'input'; native: TextInput; stopObserving: () => void; onEdit?: (change: TextInputChange) => void; selection?: { remove(): void } }
)

type Marker = { kind: 'text' | 'comment'; value: string; parent: Element | null }
type HostNode = Element | Marker

function isElement(node: HostNode): node is Element {
  return 'native' in node
}

function layoutNode(element: Element) {
  return element.layoutNode ??= getViewLayoutNode(element.native)
}

// A Vue update may change several properties of the same native control.
// Commit once before layout, including when a recycled cell is measured synchronously.
const pendingCommits = new Set<Element>()
function flushCommits() {
  for (const element of pendingCommits) {
    pendingCommits.delete(element)
    if (element.parent && element.needsCommit) {
      element.needsCommit = false
      element.native.afterUpdate()
    }
  }
}
function commitNative(element: Element) {
  if (element.needsCommit) return
  element.needsCommit = true
  if (element.parent) {
    pendingCommits.add(element)
    queuePostFlushCb(flushCommits)
  }
}

function syncLabel(parent: Element) {
  if (parent.kind === 'label') {
    const text = parent.children.map(child => child.kind === 'text' ? child.value : '').join('')
    if (text === parent.text) return
    parent.native.text = parent.text = text
    commitNative(parent)
  }
}

// UILabel ignores touches until interaction is enabled. Gestures enable it unless the prop decides.
function syncLabelInteraction(label: Element) {
  const enabled = label.interactive ?? Boolean(label.gestures?.length)
  if (enabled !== label.appliedInteraction) label.native.isUserInteractionEnabled = label.appliedInteraction = enabled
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
  pendingCommits.delete(node)
  if (node.gestures?.length) node.native.setGestureRecognizers([])
  if (node.kind === 'input') node.stopObserving()
  node.children.forEach(dispose)
}

// All windows and recycled cells share Vue's reconciler. Each native root schedules
// and measures its own layout, including changes from asynchronous input callbacks.
function invalidate(node: HostNode | null) {
  while (node?.parent) node = node.parent
  if (node && isElement(node)) node.invalidateRoot?.()
}

function makeRenderer() {
  return createRenderer<HostNode, Element>({
    createElement(tag, _namespace, _is, props) {
      const base = { parent: null, children: [] }
      switch (tag) {
        case 'nitro-native': return { ...base, kind: 'view', native: props!.view, paintContainer: props!.container ? props!.view : undefined }
        case 'nitro-scroll': {
          const native = new ScrollView()
          nitroLayout.NLSetOverflow(nitroLayout.NLNodeFromHandle(native.layoutNodePtr), nitroLayout.NLOverflowScroll)
          return { ...base, kind: 'view', native, scroll: native }
        }
        case 'nitro-scroll-content': return { ...base, kind: 'view', native: new ScrollViewContent() }
        case 'nitro-view': {
          const view = Application.createView()
          return { ...base, kind: 'view', native: view, paintContainer: view }
        }
        case 'nitro-text': return { ...base, kind: 'label', native: new Label(props?.iosRenderer), text: '' }
        case 'nitro-input': {
          const native = Application.createTextInput(props?.multiline === true)
          if (props?.modelValue === undefined && props?.defaultValue !== undefined) native.setText(props.defaultValue)
          const element: Element & { kind: 'input' } = {
            ...base, kind: 'input', native,
            stopObserving() {
              edits.remove()
              element.selection?.remove()
              element.selection = undefined
              native.setOnBeforeTextChange(undefined)
              element.onEdit = undefined
            },
          }
          const edits = native.addOnTextChangedListener(change => element.onEdit?.(change))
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
        if (child.needsCommit) {
          pendingCommits.delete(child)
          child.needsCommit = false
          child.native.afterUpdate()
        }
        let next: Element | undefined
        for (let i = index; i < parent.children.length; i++) {
          const candidate = parent.children[i]
          if (isElement(candidate)) { next = candidate; break }
        }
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
      invalidate(parent)
    },
    remove(node) {
      const parent = node.parent
      detach(node)
      dispose(node)
      invalidate(parent)
    },
    setText(node, text) {
      if (isElement(node)) throw new Error('Expected a Vue text node.')
      node.value = text
      if (node.parent) syncLabel(node.parent)
      invalidate(node)
    },
    setElementText(node, text) {
      if (node.kind === 'label' && node.children.length === 1 && node.children[0].kind === 'text') {
        node.children[0].value = text
        syncLabel(node)
        invalidate(node)
        return
      }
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
      invalidate(node)
    },
    patchProp(node, key, previous, next) {
      if (Object.is(previous, next)) return
      const extension = extendedSetter(key)
      if (extension) {
        extension(node.native, next ?? undefined, previous ?? undefined)
        commitNative(node)
        invalidate(node)
        return
      }
      if (key === 'gestureRecognizers') {
        const gestures = next ?? []
        const old = node.gestures ?? []
        if (old.length !== gestures.length || old.some((gesture, i) => gesture !== gestures[i])) {
          node.native.setGestureRecognizers(gestures)
          node.gestures = gestures
          if (node.kind === 'label') syncLabelInteraction(node)
        }
        return
      }
      if (key === 'isUserInteractionEnabled') {
        node.interactive = next ?? undefined
        if (node.kind === 'label') syncLabelInteraction(node)
        else node.native.isUserInteractionEnabled = next ?? true
        return
      }
      if (key === 'commitNativeProps') {
        if (!next?.()) return
      }
      else if (key === 'layout') {
        if (sameLayout(next ?? {}, previous ?? {})) return
        updateLayout(node.native, next ?? {}, previous ?? {}, layoutNode(node))
      }
      else if (key === 'style') {
        if (updateStyle(node.native, next ?? {}, previous ?? {}, node.paintContainer, Boolean(next?.boxShadow || previous?.boxShadow) && Application.supportsShadows)) commitNative(node)
        return
      }
      else if (node.kind === 'view' && node.scroll) {
        const scroll = node.scroll
        switch (key) {
          case 'showsVerticalScrollIndicator': scroll.showsVerticalScrollIndicator = next ?? true; break
          case 'showsHorizontalScrollIndicator': scroll.showsHorizontalScrollIndicator = next ?? true; break
          case 'contentInsetAdjustmentBehavior': scroll.contentInsetAdjustmentBehavior = next ?? 'automatic'; break
          case 'isNestedScrollingEnabled': scroll.isNestedScrollingEnabled = next ?? false; break
          default: return
        }
        return
      }
      else if (node.kind === 'label') {
        const label = node.native
        switch (key) {
          case 'iosRenderer':
            if ((next ?? 'label') !== label.iosRenderer) throw new Error('Change the Text key to change iosRenderer after mounting.')
            return
          case 'color': label.color = color(next ?? undefined) ?? 0x000000ff; break
          case 'fontSize': label.fontSize = next ?? 17; break
          case 'fontWeight': label.fontWeight = next ?? 'regular'; break
          case 'font': label.font = next ?? undefined; break
          case 'lineHeight': label.lineHeight = next ?? undefined; break
          case 'textAlign': label.textAlign = next ?? undefined; break
          case 'numberOfLines': label.numberOfLines = next ?? 0; break
          case 'ellipsizeMode': label.ellipsizeMode = next ?? 'tail'; break
          default: return
        }
      }
      else if (key === 'modelValue' && node.kind === 'input') {
        if (next != null || previous != null) node.native.setText(next ?? '')
      }
      else if (key === 'placeholder' && node.kind === 'input') node.native.placeholder = next ?? undefined
      else if (key === 'onBeforeTextChange' && node.kind === 'input') {
        node.native.setOnBeforeTextChange(next ?? undefined)
        return
      }
      else if (key === 'onSelectionChanged' && node.kind === 'input') {
        node.selection?.remove()
        node.selection = undefined
        if (next) {
          const subscription = node.native.addOnSelectionChangedListener(change => {
            if (node.selection === subscription) next(change)
          })
          node.selection = subscription
        }
        return
      }
      else if (key === 'onEdit' && node.kind === 'input') {
        node.onEdit = next ?? undefined
        return
      } else return
      commitNative(node)
      invalidate(node)
    },
  })

}
let sharedRenderer: ReturnType<typeof makeRenderer> | undefined

export function createHost(native: View, cell = false) {
  const root: Element = { kind: 'view', native, parent: null, children: [], invalidateRoot: requestLayout }
  let queued = false
  let active = true
  function flushLayout() {
    if (!active || !queued) return
    flushCommits()
    queued = false
    const frame = cell ? undefined : native.getFrame()
    const node = layoutNode(root)
    nitroLayout.NLSolve(node, frame?.width ?? NaN, frame?.height ?? NaN)
    nitroLayout.NLApplyLayout(node)
  }
  function requestLayout() {
    if (queued || !active) return
    queued = true
    queueMicrotask(flushLayout)
  }

  const renderer = sharedRenderer ??= makeRenderer()

  return { renderer, root, requestLayout, flushLayout, stop() { active = false } }
}

/** Mount a Vue tree into an existing native controller. Call app.unmount() to detach it. */
export function mount(component: Component, controller: ViewController, scene?: WindowScene) {
  return mountInView(component, controller, controller.view, scene)
}

/** Mount Vue inside a dedicated native container owned by an embedding host. */
export function mountInView(component: Component, controller: ViewController, view: View, scene?: WindowScene) {
  const host = createHost(view)
  const app = host.renderer.createApp(component)
  app.provide(controllerKey, controller)
  if (scene) app.provide(sceneKey, scene)
  app.config.errorHandler = (error, _instance, info) => {
    console.error('NitroUI Vue error:', error, info)
    globalThis.reportError(error)
  }
  const size = controller.addOnSizeChangedListener(host.requestLayout)
  app.onUnmount(() => {
    host.stop()
    size.remove()
  })
  app.mount(host.root)
  return app
}
