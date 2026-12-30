import { expect, test } from 'bun:test'
import { mkdtemp, mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { compileVue, watchVue } from '../compiler.mjs'

test('watch nested imports through an invalid edit and recover the compiled screen', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'nitroui-sfc-'))
  const child = join(dir, 'screens', 'Greeting.vue')
  const entry = join(dir, 'App.vue')
  const output = join(dir, 'App.generated.ts')
  await mkdir(join(dir, 'screens'))
  await writeFile(entry, '<script setup lang="ts">import Greeting from "./screens/Greeting.vue"</script><template><Greeting /></template>')
  await writeFile(child, '<template>First greeting</template>')
  const watcher = await watchVue(entry, output)
  try {
    const first = await readFile(output, 'utf8')
    expect(first).toContain('First greeting')
    await writeFile(child, '<template><Text></template>')
    await Bun.sleep(120)
    expect(await readFile(output, 'utf8')).toBe(first)
    await writeFile(child, '<template>Updated greeting</template>')
    for (let i = 0; i < 100; i++) {
      if ((await readFile(output, 'utf8')).includes('Updated greeting')) break
      await Bun.sleep(20)
    }
    expect(await readFile(output, 'utf8')).toContain('Updated greeting')
  } finally {
    watcher.close()
    await rm(dir, { recursive: true, force: true })
  }
})

test('the public bundler plugin keeps nested SFC and asset imports in the native graph', async () => {
  const { rolldown } = await import('rolldown')
  const plugin = (await import('@getcortexlabs/nitroui-vue/bundler')).default
  const dir = await realpath(await mkdtemp(join(tmpdir(), 'nitroui-plugin-')))
  try {
    const entry = join(dir, 'main.ts')
    await mkdir(join(dir, 'child'))
    await writeFile(entry, 'export { default } from "./child/Card.vue"')
    const component = join(dir, 'child/Card.vue')
    await writeFile(component, '<script setup lang="ts">import picture from "./tile.svg";const size: number = 12</script><template>{{ picture }} {{ size }}</template>')
    await writeFile(join(dir, 'child/tile.svg'), '<svg/>')
    const build = await rolldown({
      input: entry, external: ['@vue/runtime-core'],
      plugins: [plugin(), { name: 'inspect-native-asset', load(id) {
        if (id === join(dir, 'child/tile.svg')) return 'export default "native asset reached"'
      } }],
    })
    try {
      const { output } = await build.generate({ format: 'esm' })
      expect(output[0].code).toContain('native asset reached')
      expect(output[0].code).toContain('@vue/runtime-core')
      expect((await build.watchFiles).some(path => path.endsWith('child/Card.vue'))).toBe(true)
    } finally { await build.close() }
    await writeFile(component, '<template>\n  <Text>\n</template>')
    await expect(plugin().load.handler.call({ addWatchFile() {} }, component)).rejects.toThrow(/Card\.vue:2:/)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('Material Symbols written in a template become packaged SVG imports', async () => {
  const { rolldown } = await import('rolldown')
  const vue = (await import('@getcortexlabs/nitroui-vue/bundler')).default
  const symbols = (await import('nitro-ui-material-symbols/bundler')).default as unknown as (context: object) => import('rolldown').Plugin
  const dir = await realpath(await mkdtemp(join(tmpdir(), 'nitroui-symbols-')))
  const entry = join(dir, 'Star.vue')
  const bundle = async (source: string) => {
    await writeFile(entry, source)
    const packaged: string[] = []
    const build = await rolldown({ input: entry, external: ['@vue/runtime-core', 'native'], plugins: [vue(), symbols({ root: dir }), {
      name: 'package-svg', load(id) {
        if (!id.endsWith('.svg')) return
        packaged.push(id)
        return 'export default "packaged symbol"'
      },
    }] })
    try { return { code: (await build.generate({ format: 'esm' })).output[0].code, packaged } } finally { await build.close() }
  }
  try {
    const { code, packaged } = await bundle(`<script setup lang="ts">import { Image } from 'native'</script>
<template><Image :image="{ materialSymbol: 'star', fill: true }" /></template>`)
    expect(packaged).toHaveLength(1)
    expect(packaged[0]).toEndWith('/svg-400/outlined/star-fill.svg')
    expect(code).toContain('packaged symbol')
    expect(code).not.toContain('materialSymbol:')
    await expect(bundle(`<script setup>import { Image } from 'native'</script>
<template><Image :image="{ materialSymbol: 'not_a_symbol' }" /></template>`)).rejects.toThrow('no Material Symbol named')
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('the intermediate compiler forwards nested fonts and native images relative to its output', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'nitroui-font-import-'))
  try {
    await mkdir(join(dir, 'screens'))
    await mkdir(join(dir, 'generated'))
    const entry = join(dir, 'screens/Title.vue')
    const output = join(dir, 'generated/App.generated.ts')
    const assets = ['face.otf', 'ridge.png', 'earth.jpg', 'orbit.svg', 'icon.webp']
    const imports = assets.map((asset, i) => `import a${i} from "./${asset}"`).join('\n')
    await writeFile(entry, `<script setup>
${imports}
</script><template>{{ [a0,a1,a2,a3,a4] }}</template>`)
    for (const asset of assets) await writeFile(join(dir, 'screens', asset), 'native packager fixture')
    await compileVue(entry, output)
    const code = await readFile(output, 'utf8')
    for (const asset of assets) expect(code).toContain('../screens/' + asset)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('release SFCs omit dev prop metadata and preserve explicit feature flag overrides', async () => {
  const plugin = (await import('@getcortexlabs/nitroui-vue/bundler')).default
  const { compileSfc } = await import('../compiler.mjs')
  const source = '<script setup lang="ts">defineProps<{ title: string }>()</script><template>{{ title }}</template>'
  expect(compileSfc(source, 'Title.vue', false).code).toContain('required: true')
  expect(compileSfc(source, 'Title.vue', true).code).not.toContain('required: true')
  expect(plugin().options({}).transform.define.__VUE_OPTIONS_API__).toBe('true')
  expect(plugin(null, { optionsApi: false }).options({}).transform.define.__VUE_OPTIONS_API__).toBe('false')
  expect(plugin().options({ transform: { define: { __VUE_OPTIONS_API__: 'false', __DEV__: 'true' } } }).transform.define)
    .toMatchObject({ __VUE_OPTIONS_API__: 'false', __DEV__: 'true' })
})

test('Static Hermes can include Vue while keeping application modules in bytecode', async () => {
  const plugin = (await import('@getcortexlabs/nitroui-vue/bundler')).default
  const original = { name: 'framework', test: (id: string) => id === 'native-core', includeDependenciesRecursively: true }
  const input = { codeSplitting: { groups: [original] } }
  const context = { mode: 'production' }
  expect(plugin(context).outputOptions(input)).toBeUndefined()
  const configured = plugin(context, { staticFramework: true }).outputOptions(input)!
  const group = configured.codeSplitting.groups[0]
  expect(group.test('native-core')).toBe(true)
  expect(group.test(import.meta.resolve('../src/list.ts').replace('file://', ''))).toBe(true)
  expect(group.test('/app/node_modules/@vue/runtime-core/dist/runtime-core.esm-bundler.js')).toBe(true)
  expect(group.test('/app/src/screens/Inbox.vue')).toBe(false)
  expect(original.test('other')).toBe(false)
})

test('watchVue recovers when an imported component is already invalid at startup', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'nitroui-invalid-start-'))
  const entry = join(dir, 'App.vue'), child = join(dir, 'Broken.vue'), output = join(dir, 'bundle.ts')
  await writeFile(entry, '<script setup>import Broken from "./Broken.vue"</script><template><Broken /></template>')
  await writeFile(child, '<template><Text></template>')
  const watcher = await watchVue(entry, output)
  try {
    await writeFile(child, '<template>Recovered child</template>')
    let result = ''
    for (let i = 0; i < 100; i++) {
      result = await readFile(output, 'utf8').catch(() => '')
      if (result.includes('Recovered child')) break
      await Bun.sleep(20)
    }
    expect(result).toContain('Recovered child')
  } finally {
    watcher.close()
    await rm(dir, { recursive: true, force: true })
  }
})
