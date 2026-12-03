import { join } from 'node:path'
import { compileVue, watchVue } from '@getcortexlabs/nitroui-vue/compiler'

const entry = join(import.meta.dir, 'src/App.vue')
const output = join(import.meta.dir, 'src/App.generated.ts')
if (process.argv.includes('--watch')) await watchVue(entry, output)
else await compileVue(entry, output)
