import { Android, type HybridObject } from 'nitro-core'

export * from '#nitro/DialogKeyboard'

@Android({ language: 'kotlin', implementation: { className: 'HybridDialogKeyboard' } })
export declare class DialogKeyboard extends HybridObject {
  static dismiss(animated: boolean, keepFocus: boolean): Promise<void>
}
