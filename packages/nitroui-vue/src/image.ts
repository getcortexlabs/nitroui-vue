/// <reference path="./image-assets.d.ts" />
import { defineComponent, h, onBeforeUnmount, toRaw, watch, watchEffect, type PropType } from '@vue/runtime-core'
import { NitroModules } from 'nitro-core'
import { Application, type ImageLoader } from 'nitro-ui-renderer/hybrids'
import { exposeNative, type NativeHandle } from './handles'
import { color, samePaint, snapshotStyle, type SharedStyle } from './style'
import { interaction, interactionProps } from './gestures'
import type { Layout } from './layout'

type NativeImageView = Parameters<ImageLoader['requestImage']>[0]
export type ResizeMode = NonNullable<NativeImageView['resizeMode']>
export type ImageDecodeSize = NonNullable<NativeImageView['decodeSize']>
type Shadow = { offsetX: number; offsetY: number; standardDeviation?: number; color: string | number }
export interface ImageStyle extends SharedStyle {
  tintColor?: string | number
  filter?: readonly { dropShadow: Shadow }[]
}
export type ImageHandle = NativeHandle<NativeImageView>

export const Image = defineComponent({
  name: 'Image',
  props: {
    ...interactionProps,
    image: Object as PropType<NonNullable<NativeImageView['image']>>, recyclingKey: String,
    resizeMode: String as PropType<ResizeMode>, decodeSize: String as PropType<ImageDecodeSize>,
    layout: Object as PropType<Layout>, style: Object as PropType<ImageStyle>,
  },
  setup(props, { expose }) {
    const hostRef = exposeNative<NativeImageView>(expose)
    const Native = NitroModules.getHybridClass<new () => NativeImageView>('renderer.ImageView')
    const view = new Native()
    // Commit identity, size and source together so recycling clears the old pixels before loading.
    watchEffect(() => {
      view.recyclingKey = props.recyclingKey
      view.decodeSize = props.decodeSize ?? 'view'
      view.resizeMode = props.resizeMode ?? 'cover'
      view.image = toRaw(props.image)
      view.afterUpdate()
    })
    watch(() => props.style?.tintColor, tint => view.setTintColor(color(tint)), { immediate: true })
    if (Application.supportsShadows) {
      watch(() => props.style?.filter?.map(({ dropShadow }) => ({
        offsetX: dropShadow.offsetX, offsetY: dropShadow.offsetY,
        standardDeviation: dropShadow.standardDeviation ?? 0, color: color(dropShadow.color)!,
      })), (filters, previous) => {
        if (!samePaint(filters, previous)) view.setDropShadows(filters ?? [])
      }, { immediate: true })
    }
    onBeforeUnmount(() => {
      view.image = undefined
      view.afterUpdate()
    })
    return () => h('nitro-native', { view, ref: hostRef, ...interaction(props), layout: { ...props.layout }, style: snapshotStyle(props.style) })
  },
})
