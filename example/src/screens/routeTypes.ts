import type { InjectionKey } from '@vue/runtime-core'

export type DemoRoutes = {
  Library: undefined
  Archive: undefined
  Workspace: undefined
  Inbox: undefined
  Note: { title: string }
  EditSheet: undefined
  ArchiveHome: undefined
  Record: { title: string }
  Folders: undefined
  Entry: { title: string }
}
export const routeCounts: InjectionKey<{ archiveMounts: number; sheetCloses: number }> = Symbol('route example counts')
