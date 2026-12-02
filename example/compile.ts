import { compileScript, parse } from '@vue/compiler-sfc'
import { join } from 'node:path'
import source from './src/App.vue' with { type: 'text' }

const filename = join(import.meta.dir, 'src/App.vue')
const { descriptor, errors } = parse(source, { filename })
if (errors.length) throw errors[0]
const { content } = compileScript(descriptor, {
  id: 'nitro-vue-example',
  inlineTemplate: true,
  templateOptions: { compilerOptions: { runtimeModuleName: '@vue/runtime-core' } },
})
await Bun.write(join(import.meta.dir, 'src/App.generated.ts'), content)
