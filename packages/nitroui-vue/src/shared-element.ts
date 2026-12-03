import { NitroModules } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'
import { defineNativeView } from './native-view'

interface Marker extends View { sharedElementId: string | undefined }

export const SharedElement = defineNativeView({
  name: 'SharedElement',
  create() {
    const Host = NitroModules.getHybridClass<new () => Marker>('navigation.NavigationSharedElement')
    return new Host()
  },
  props: { id: { type: String, required: true } },
  setters: { id: (view, id) => { view.sharedElementId = id } },
})
