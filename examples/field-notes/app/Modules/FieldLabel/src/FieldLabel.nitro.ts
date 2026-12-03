import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/FieldLabel'

@iOS({ language: 'swift', implementation: { className: 'HybridFieldLabel' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridFieldLabel' } })
export declare class FieldLabel extends HybridObject {
  public constructor()
  caption(title: string): string
}
