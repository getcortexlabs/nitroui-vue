import { installRelaySplash } from '../chat/android-splash/install'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { initializeAndroid } from 'nitro-ui-cli/init-android'
import { initializeIOS } from 'nitro-ui-cli/init-ios'

const root = import.meta.dir
const id = 'com.getcortexlabs.relaynitro'
if (!existsSync(join(root, 'ios'))) {
  await initializeIOS({ root, bundleIdentifier: id, displayName: 'Relay Nitro' })
}
if (!existsSync(join(root, 'android'))) {
  await initializeAndroid({ root, applicationId: id, name: 'RelayNitro' })
}

installRelaySplash(root)

// Keep native controls and system bars legible against the dark chat UI.
const plist = Bun.file(join(root, 'ios/NitroUI/Info.plist'))
const info = await plist.text()
let updated = info
if (!info.includes('<key>UIUserInterfaceStyle</key>')) {
  updated = updated.replace('</dict>\n</plist>', '<key>UIUserInterfaceStyle</key><string>Dark</string>\n</dict>\n</plist>')
}
if (!info.includes('<key>CADisableMinimumFrameDurationOnPhone</key>')) {
  updated = updated.replace('<dict>', '<dict>\n\t<key>CADisableMinimumFrameDurationOnPhone</key>\n\t<true/>')
}
if (updated !== info) await Bun.write(plist, updated)
for (const folder of ['values', 'values-night']) {
  const theme = Bun.file(join(root, 'android/app/src/main/res', folder, 'styles.xml'))
  const original = await theme.text()
  const dark = original.replace('Theme.Material3.DayNight.NoActionBar', 'Theme.Material3.Dark.NoActionBar')
    .replace(/(windowLight(?:Status|Navigation)Bar">)true/g, '$1false')
  if (dark !== original) await Bun.write(theme, dark)
}
