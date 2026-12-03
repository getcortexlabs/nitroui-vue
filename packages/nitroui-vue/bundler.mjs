import { readFile } from 'node:fs/promises'
import { compileSfc } from './compiler.mjs'

/** NitroUI bundler plugin factory. Keep the original ID so relative assets and imports
 * pass through NitroUI's normal platform resolution and native resource pipeline. */
export default function vueBundlerPlugin() {
  return {
    name: 'nitroui-vue',
    load: {
      filter: { id: /\.vue$/ },
      async handler(id) {
        this.addWatchFile(id)
        const { code, map } = compileSfc(await readFile(id, 'utf8'), id)
        return { code, map, moduleType: 'ts' }
      },
    },
  }
}
