import { join } from 'node:path'
import { compileVue } from '@getcortexlabs/nitroui-vue/compiler'

await compileVue(join(import.meta.dir, 'GlassProbe.vue'), join(import.meta.dir, 'GlassProbe.generated.ts'))
