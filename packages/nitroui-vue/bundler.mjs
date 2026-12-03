import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { compileSfc } from './compiler.mjs'

/** NitroUI bundler plugin factory. Keep the original ID so relative assets and imports
 * pass through NitroUI's normal platform resolution and native resource pipeline. */
export default function vueBundlerPlugin(context, options) {
  const optionsApi = options?.optionsApi ?? true
  return {
    name: 'nitroui-vue',
    options(input) {
      return {
        ...input,
        transform: {
          ...input.transform,
          define: {
            __VUE_OPTIONS_API__: String(optionsApi),
            __VUE_PROD_DEVTOOLS__: 'false',
            __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
            ...input.transform?.define,
          },
        },
      }
    },
    outputOptions(output) {
      // NitroUI compiles its framework group with Static Hermes and emits app code
      // as bytecode. Include Vue in that same group when producing a release.
      const groups = output.codeSplitting?.groups
      const framework = groups?.find(group => group.name === 'framework')
      if (!options?.staticFramework || context?.mode !== 'production' || typeof framework?.test !== 'function') return
      const sdk = fileURLToPath(new URL('./src/', import.meta.url))
      const test = framework.test
      return { ...output, codeSplitting: { ...output.codeSplitting, groups: groups.map(group => group !== framework ? group : {
        ...group, test: (id, ...rest) => id.startsWith(sdk) || id.includes('/node_modules/@vue/runtime-core/') || test(id, ...rest),
      }) } }
    },
    load: {
      filter: { id: /\.vue$/ },
      async handler(id) {
        this.addWatchFile(id)
        const { code, map } = compileSfc(await readFile(id, 'utf8'), id, context?.mode === 'production')
        return { code, map, moduleType: 'ts' }
      },
    },
  }
}
