import { defineComponent, h, watchEffect, type PropType } from '@vue/runtime-core'
import { NitroModules } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'
import { exposeNative } from './handles'
import { interaction, interactionProps } from './gestures'
import type { Layout } from './layout'
import { snapshotStyle, type SharedStyle } from './style'

interface Marker extends View { sharedElementId: string | undefined }

export const SharedElement = defineComponent({
  name: 'SharedElement',
  props: { ...interactionProps, id: { type: String, required: true }, layout: Object as PropType<Layout>, style: Object as PropType<SharedStyle> },
  setup(props, { slots, expose }) {
    const Host = NitroModules.getHybridClass<new () => Marker>('navigation.NavigationSharedElement')
    const view = new Host()
    const ref = exposeNative<Marker>(expose)
    watchEffect(() => { view.sharedElementId = props.id })
    return () => h('nitro-native', { view, ref, ...interaction(props), layout: { ...props.layout }, style: snapshotStyle(props.style) }, slots.default?.())
  },
})
