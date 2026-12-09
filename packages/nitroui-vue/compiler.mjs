import { createHash, randomUUID } from 'node:crypto'
import { unwatchFile, watch, watchFile } from 'node:fs'
import { readFile, realpath, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, relative, resolve, sep } from 'node:path'
import { compileScript, compileTemplate, parse } from '@vue/compiler-sfc'

function report(errors, path, offset = 0) {
  if (!errors.length) return
  const messages = errors.map(error => {
    const start = error.loc?.start
    const location = start ? path + ':' + (start.line + offset) + ':' + start.column : path
    return location + ' ' + (error.message ?? error)
  })
  throw new Error(messages.join('\n'))
}

export function compileSfc(source, path, isProd = false) {
  const { descriptor, errors } = parse(source, { filename: path })
  report(errors, path)
  if (descriptor.styles.length) throw new Error(path + ' uses an unsupported native <style> block. Use :style on a native component.')
  const id = createHash('sha256').update(path).digest('hex').slice(0, 10)
  const compilerOptions = { runtimeModuleName: '@vue/runtime-core' }
  if (descriptor.scriptSetup) {
    try {
      const script = compileScript(descriptor, { id, isProd, inlineTemplate: true, templateOptions: { isProd, compilerOptions } })
      return { code: script.content, map: script.map }
    } catch (error) {
      throw new Error(path + '\n' + error.message, { cause: error })
    }
  }
  const script = descriptor.script ? compileScript(descriptor, { id, isProd, genDefaultAs: 'component' }).content : 'const component = {}'
  if (!descriptor.template) return { code: script + '\nexport default component' }
  const template = compileTemplate({ source: descriptor.template.content, filename: path, id, isProd, compilerOptions })
  report(template.errors, path, descriptor.template.loc.start.line - 1)
  return { code: script + '\n' + template.code + '\nexport default Object.assign(component, { render })' }
}

function vuePlugin(outputDirectory, observeInput) {
  const nativeAsset = /\.(ttf|otf|png|jpe?g|webp|svg)$/i
  return {
    name: 'nitroui-vue-sfc',
    setup(build) {
      // Hand the actual file import to NitroUI's platform packager. Bun keeps
      // the original specifier of an external import, so re-export from the output's directory.
      build.onLoad({ filter: nativeAsset }, ({ path }) => {
        const asset = relative(outputDirectory, path).split(sep).join('/')
        const specifier = asset.startsWith('../') ? asset : './' + asset
        return { contents: 'export { default } from ' + JSON.stringify(specifier), loader: 'js' }
      })
      build.onResolve({ filter: nativeAsset }, ({ importer, path }) => {
        if (nativeAsset.test(importer)) return { path, external: true }
      })
      build.onLoad({ filter: /\.vue$/ }, async ({ path }) => {
        observeInput?.(path)
        const { code } = compileSfc(await readFile(path, 'utf8'), path)
        return { contents: code, loader: 'ts' }
      })
    },
  }
}

/** Bundle a local component tree, leaving runtime packages for NitroUI's platform build. */
export async function compileVue(entry, output) {
  await buildVue(entry, output)
}

async function buildVue(entry, output, observeInput) {
  const outputDirectory = await realpath(dirname(resolve(output)))
  const result = await Bun.build({ entrypoints: [resolve(entry)], target: 'browser', format: 'esm', packages: 'external', plugins: [vuePlugin(outputDirectory, observeInput)], metafile: Boolean(observeInput), throw: false })
  if (!result.success) throw new Error(result.logs.map(log => log.message).join('\n'))
  if (result.outputs.length !== 1) throw new Error('Expected a single compiled Vue module.')
  const temporary = output + '.' + randomUUID() + '.tmp'
  try {
    await writeFile(temporary, await result.outputs[0].text())
    await rename(temporary, output)
    return observeInput ? Object.keys(result.metafile.inputs).map(path => resolve(path)) : []
  } finally {
    await rm(temporary, { force: true })
  }
}

/** Watch local source files, preserving the last successful build on a compiler error. */
export async function watchVue(entry, output, directory = dirname(entry)) {
  let pending = false
  let running = false
  let closed = false
  let receivedEvents = false
  const polled = new Set()
  function observeInput(file) {
    if (closed || receivedEvents || polled.has(file)) return
    watchFile(file, { interval: 250, persistent: false }, rebuild)
    polled.add(file)
  }
  function track(files) {
    const next = new Set(files)
    for (const file of polled) {
      if (next.has(file)) continue
      unwatchFile(file, rebuild)
      polled.delete(file)
    }
    for (const file of next) observeInput(file)
  }
  async function rebuild() {
    if (closed) return
    pending = true
    if (running) return
    running = true
    while (pending && !closed) {
      pending = false
      try {
        const inputs = await buildVue(entry, output, receivedEvents ? undefined : observeInput)
        if (!closed && !receivedEvents) track(inputs)
      } catch (error) { console.error(error.message) }
    }
    running = false
  }
  const watcher = watch(directory, { recursive: true }, (_, name) => {
    if (!receivedEvents) {
      receivedEvents = true
      track([])
    }
    if (name && /\.(?:vue|[cm]?[jt]sx?)$/.test(name) && resolve(directory, name) !== resolve(output)) void rebuild()
  })
  // Some volumes accept a recursive watch but deliver no events. Until the
  // first event arrives, watch only files in the compiled dependency graph.
  track([resolve(entry)])
  await rebuild()
  return { close() { closed = true; watcher.close(); track([]) } }
}
