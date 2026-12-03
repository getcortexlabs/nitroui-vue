import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { initializeAndroid } from 'nitro-ui-cli/init-android'
import { initializeIOS } from 'nitro-ui-cli/init-ios'

const root = import.meta.dir
const id = 'com.example.mynitrovueapp'
if (!existsSync(join(root, 'ios'))) {
  await initializeIOS({ root, bundleIdentifier: id, displayName: 'My Nitro Vue App' })
}
if (!existsSync(join(root, 'android'))) {
  await initializeAndroid({ root, applicationId: id, name: 'MyNitroVueApp' })
}
