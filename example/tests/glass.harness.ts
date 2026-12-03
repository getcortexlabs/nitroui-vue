import { expect, it, waitFor } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import type { NativeHandle, TextHandle } from '@getcortexlabs/nitroui-vue'
import { isLiquidGlassSupported, type LiquidGlassNativeView, type LiquidGlassNativeContainer } from '@getcortexlabs/nitroui-vue/glass'
import { renderVue } from '@getcortexlabs/nitroui-vue/testing'
import Probe from './GlassProbe.generated'

type Glass = NativeHandle<LiquidGlassNativeView>
type Group = NativeHandle<LiquidGlassNativeContainer>
let lastGlass: Glass | undefined

it('mounts a Vue SFC, updates the same material and native children, and resets removed props', async () => {
  let glass!: Glass
  let group!: Group
  let label!: TextHandle
  let mounts = 0
  function onReady(material: Glass, container: Group, text: TextHandle) {
    mounts++
    glass = material
    group = container
    label = text
  }
  const screen = await renderVue(Probe, { caption: 'North', tinted: true, spacing: 18, onReady })
  const native = glass.native!
  await waitFor(() => expect(native.getFrame().width).toBe(144))
  expect(label.native!.text).toBe('North')
  expect(group.native!.spacing).toBe(18)
  expect(native.parent?.equals(group.native!)).toBe(true)
  expect(native.effect).toBe('clear')
  expect(native.tintColor).toBe(0xaa6633ff)
  expect(native.colorScheme).toBe('dark')
  expect(native.interactive).toBe(true)
  expect(native.animated).toBe(false)
  expect(native.animationDuration).toBe(0.25)
  console.log('Native glass material supported:', isLiquidGlassSupported)
  if (Platform.OS === 'android') expect(isLiquidGlassSupported).toBe(false)
  await screen.rerender({ caption: 'South', onReady })
  expect(mounts).toBe(1)
  expect(native.equals(glass.native!)).toBe(true)
  expect(label.native!.text).toBe('South')
  expect(group.native!.spacing).toBe(0)
  expect(native.effect).toBe('regular')
  expect(native.tintColor).toBeUndefined()
  expect(native.colorScheme).toBe('system')
  expect(native.interactive).toBe(false)
  expect(native.animated).toBe(true)
  expect(native.animationDuration).toBeUndefined()
  lastGlass = glass
})

it('cleans up between tests and isolates successive renders', async () => {
  if (lastGlass) expect(lastGlass.native).toBe(null)
  let removed = 0
  const first = await renderVue(Probe, { caption: 'First', onDisposed: () => removed++ })
  const second = await renderVue(Probe, { caption: 'Second', onDisposed: () => removed++ })
  expect(removed).toBe(1)
  await expect(first.rerender({ caption: 'Stale' })).rejects.toThrow()
  await first.unmount()
  expect(removed).toBe(1)
  await second.unmount()
  await second.unmount()
  expect(removed).toBe(2)
})
