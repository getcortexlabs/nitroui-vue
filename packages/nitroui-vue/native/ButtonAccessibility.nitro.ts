import { Android, iOS, type HybridObject } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'

export * from '#nitro/ButtonAccessibility'

@iOS({ language: 'swift', implementation: { className: 'HybridButtonAccessibility' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridButtonAccessibility' } })
export declare class ButtonAccessibility extends HybridObject {
  public constructor()
  attach(view: View, label: string, enabled: boolean, activate: () => void): void
  clear(): void
}
