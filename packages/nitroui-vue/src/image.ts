/// <reference path="./image-assets.d.ts" />
import { defineComponent, h, onBeforeUnmount, toRaw, watch, type PropType } from '@vue/runtime-core'
import { Application, ImageView } from 'nitro-ui-renderer/hybrids'
import { exposeNative, type NativeHandle } from './handles'
import { color, samePaint, snapshotStyle, type SharedStyle } from './style'
import { interaction, interactionProps } from './gestures'
import type { Layout } from './layout'

type NativeImageView = ImageView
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
    resizeMode: String as PropType<ResizeMode>, decodeSize: String as PropType<ImageDecodeSize>, androidEnableHardwareBitmap: Boolean,
    layout: Object as PropType<Layout>, style: Object as PropType<ImageStyle>,
  },
  setup(props, { expose }) {
    const hostRef = exposeNative<NativeImageView>(expose)
    const view = new ImageView()
    // Commit identity, size and source together so recycling clears the old pixels before loading.
    watch([() => props.recyclingKey, () => props.decodeSize ?? 'view', () => props.resizeMode ?? 'cover',
      () => props.androidEnableHardwareBitmap, () => toRaw(props.image)] as const, (values, previous) => {
      const [key, decode, fit, hardware, image] = values
      if (key !== previous[0]) view.recyclingKey = key
      if (decode !== previous[1]) view.decodeSize = decode
      if (fit !== previous[2]) view.resizeMode = fit
      if (hardware !== previous[3]) view.androidEnableHardwareBitmap = hardware
      if (image !== previous[4]) view.image = image
      view.afterUpdate()
    }, { immediate: true })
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
