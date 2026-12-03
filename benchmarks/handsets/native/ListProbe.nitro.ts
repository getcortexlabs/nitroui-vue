import { Android, iOS, type HybridObject } from 'nitro-core'
export * from '#nitro/ListProbe'

@iOS({ language: 'swift', implementation: { className: 'HybridListProbe' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridListProbe' } })
export declare class ListProbe extends HybridObject {
  public constructor()
  memoryKiB(): number
  refreshHz(): number
  scroll(points: number): void
  loadedImages(): number
  save(json: string): void
}
