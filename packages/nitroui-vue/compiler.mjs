import { createHash, randomUUID } from 'node:crypto'
import { watch } from 'node:fs'
import { readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { compileScript, compileTemplate, parse } from '@vue/compiler-sfc'

const vue = {
  name: 'nitroui-vue-sfc',
  setup(build) {
    build.onLoad({ filter: /\.vue$/ }, async ({ path }) => {
      const source = await readFile(path, 'utf8')
      const { descriptor, errors } = parse(source, { filename: path })
      if (errors.length) throw new Error(path + '\n' + errors.join('\n'))
      if (descriptor.styles.length) throw new Error(path + ' uses an unsupported native <style> block.')
      const id = createHash('sha256').update(path).digest('hex').slice(0, 10)
      const compilerOptions = { runtimeModuleName: '@vue/runtime-core' }
      if (descriptor.scriptSetup) {
        const script = compileScript(descriptor, { id, inlineTemplate: true, templateOptions: { compilerOptions } })
        return { contents: script.content, loader: 'ts' }
      }
      const script = descriptor.script ? compileScript(descriptor, { id, genDefaultAs: 'component' }).content : 'const component = {}'
      if (!descriptor.template) return { contents: script + '\nexport default component', loader: 'ts' }
      const template = compileTemplate({ source: descriptor.template.content, filename: path, id, compilerOptions })
      if (template.errors.length) throw new Error(path + '\n' + template.errors.join('\n'))
      return { contents: script + '\n' + template.code + '\nexport default Object.assign(component, { render })', loader: 'ts' }
    })
  },
}

/** Bundle a local component tree, leaving runtime packages for NitroUI's platform build. */
export async function compileVue(entry, output) {
  const result = await Bun.build({ entrypoints: [resolve(entry)], target: 'browser', format: 'esm', packages: 'external', plugins: [vue], throw: false })
  if (!result.success) throw new Error(result.logs.map(log => log.message).join('\n'))
  if (result.outputs.length !== 1) throw new Error('Expected a single compiled Vue module.')
  const temporary = output + '.' + randomUUID() + '.tmp'
  try {
    await writeFile(temporary, await result.outputs[0].text())
    await rename(temporary, output)
  } finally {
    await rm(temporary, { force: true })
  }
}

/** Watch local source files, preserving the last successful build on a compiler error. */
export async function watchVue(entry, output, directory = dirname(entry)) {
  let pending = false
  let running = false
  async function rebuild() {
    pending = true
    if (running) return
    running = true
    while (pending) {
      pending = false
      try { await compileVue(entry, output) } catch (error) { console.error(error.message) }
    }
    running = false
  }
  const watcher = watch(directory, { recursive: true }, (_, name) => {
    if (name && /\.(?:vue|[cm]?[jt]sx?)$/.test(name) && resolve(directory, name) !== resolve(output)) void rebuild()
  })
  await rebuild()
  return watcher
}
