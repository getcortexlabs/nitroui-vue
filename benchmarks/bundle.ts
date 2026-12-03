import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bundle } from 'nitro-ui-bundler'
import { bundleRelease, bundleStaticFramework } from 'nitro-ui-bundler/release'

const out = resolve(process.argv[2])
await mkdir(out, { recursive: true })
// Inspect the two chunks produced by the pinned 0.3.0 release bundler before Hermes compiles them.
const bundler = dirname(fileURLToPath(import.meta.resolve('nitro-ui-bundler/package.json')))
const { splitStaticFramework } = await import(join(bundler, 'src/staticFramework.ts'))
const results = []
for (const name of ['vue', 'react'] as const) {
  const entry = resolve(import.meta.dir, '../example/bench', name === 'vue' ? 'vue.ts' : 'react.tsx')
  for (const platform of ['ios', 'android'] as const) {
    const stem = join(out, name + '-' + platform)
    const options = { mode: 'production', platform, reactCompiler: name === 'react' } as const
    const result = await bundle(entry, undefined, options)
    const modules = result.output.flatMap(chunk => chunk.type === 'chunk' ? Object.keys(chunk.modules) : [])
    const relative = modules.map(id => id.split('node_modules/').pop() ?? id).filter(path => /^(react|react-reconciler)\//.test(path))
    await bundleRelease(entry, stem + '.hbc', undefined, undefined, platform, options.reactCompiler)
    await bundleStaticFramework(entry, stem + '.split.hbc', stem + '.framework.c', stem + '.assets', platform, options.reactCompiler)
    const split = await splitStaticFramework(entry, options)
    const markers = ['react.transitional.element', 'react.portal', 'react.production.js', 'react-reconciler.production.js']
    results.push({
      renderer: name, platform, standaloneHermesBytes: Bun.file(stem + '.hbc').size,
      splitHermesBytes: Bun.file(stem + '.split.hbc').size, reactModules: relative,
      frameworkMarkers: markers.filter(value => split.framework.includes(value)),
      appMarkers: markers.filter(value => split.app.includes(value)),
    })
  }
}
await writeFile(join(out, 'bundles.json'), JSON.stringify(results, null, 2) + '\n')
