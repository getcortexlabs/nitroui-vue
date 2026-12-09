import { cpSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const target = process.argv[2]
if (!['native', 'nitro'].includes(target)) throw new Error('Choose native or nitro.')
const out = join(root, target === 'native' ? 'chat-react-native' : 'chat-nitro-react', 'src/generated')
const original = join(root, 'chat/src')
const shared = join(root, 'chat-react-shared')
mkdirSync(join(out, 'assets'), { recursive: true })
for (const name of readdirSync(shared).filter((name) => /\.tsx?$/.test(name)))
  cpSync(join(shared, name), join(out, name))
for (const name of ['data.ts', 'conversations.ts', 'photos.ts']) cpSync(join(original, name), join(out, name))
const icons = []
for (const file of readdirSync(join(original, 'assets'))) {
  const src = join(original, 'assets', file)
  if (file.endsWith('.jpg')) cpSync(src, join(out, 'assets', file))
  if (!file.endsWith('.svg')) continue
  const name = file.slice(0, -4)
  const dest = target === 'native' ? name + '.png' : file
  if (target === 'native')
    execFileSync('rsvg-convert', ['-w', '78', '-h', '78', '-o', join(out, 'assets', dest), src])
  else cpSync(src, join(out, 'assets', dest))
  icons.push([name, dest])
}
writeFileSync(
  join(out, 'icons.ts'),
  icons.map(([name, file]) => 'import ' + name + " from './assets/" + file + "'").join('\n') +
    '\nexport const icons = { ' +
    icons.map(([name]) => name).join(', ') +
    ' }\n'
)
