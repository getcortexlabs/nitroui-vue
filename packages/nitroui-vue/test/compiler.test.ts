import { expect, test } from 'bun:test'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { watchVue } from '../compiler.mjs'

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
