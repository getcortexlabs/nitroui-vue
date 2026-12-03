import { cpSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** Apply the shared Relay launch screen whenever a Nitro example generates its Android host. */
export function installRelaySplash(root: string) {
  const main = join(root, 'android/app/src/main')
  cpSync(join(import.meta.dir, 'res'), join(main, 'res'), { recursive: true })
  writeFileSync(join(main, 'res/values/relay_host.xml'),
    '<resources><style name="RelayHostTheme" parent="NitroUITheme" /></resources>\n')
  const path = join(main, 'AndroidManifest.xml')
  const manifest = readFileSync(path, 'utf8')
  if (!manifest.includes('android:theme="@style/RelayLaunchTheme"')) {
    writeFileSync(path, manifest.replace('<activity android:name=".MainActivity"',
      '<activity android:name=".MainActivity" android:theme="@style/RelayLaunchTheme"'))
  }
}
