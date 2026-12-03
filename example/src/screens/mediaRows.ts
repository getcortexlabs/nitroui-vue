import { ImageLoader } from 'nitro-ui-renderer/hybrids'
import { createListDataSource } from '@getcortexlabs/nitroui-vue'
import earth from '../assets/gallery/earthrise.jpg'
import ridge from '../assets/gallery/ridge.png'

export type Photo = 'Earth' | 'Ridge'
export type Note = { key: string; type: 'note'; title: string; photo: Photo; height: number }
export type MediaRow = Note | { key: string; type: 'header'; title: string; height: number }

function delayed(asset: ImageLoader, ms: number) {
  return new ImageLoader(async () => {
    await new Promise(resolve => setTimeout(resolve, ms))
    return asset.loadImage()
  }, { allowCaching: false })
}
export const photos = { Earth: delayed(earth, 1100), Ridge: delayed(ridge, 120) }
export function mediaSource() {
  const rows: MediaRow[] = [{ type: 'header', key: 'heading', title: 'Field notebook', height: 40 }]
  for (let i = 1; i <= 32; i++) rows.push({ type: 'note', key: 'n' + i, title: 'Note ' + i, photo: i % 2 ? 'Ridge' : 'Earth', height: 64 })
  return createListDataSource(rows, (a, b) => a.title === b.title && (a.type === 'header' || (b.type === 'note' && a.photo === b.photo)))
}
