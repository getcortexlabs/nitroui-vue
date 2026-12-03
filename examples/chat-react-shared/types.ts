import type { ReactNode } from 'react'
import type { Conversation, HistoryRow } from './data'
export type Row = HistoryRow | { type: 'contact'; key: string; height: 74; chat: Conversation }
export type Anchor = { end: boolean; revision: number }
export type RowsProps = {
  rows: readonly Row[]
  renderRow: (row: Row) => ReactNode
  padding: { top?: number; bottom: number }
  thread?: boolean
  anchor?: Anchor
}
export type Navigation = {
  goBack(): void
  push(...args: ['Contacts'] | ['Chat', { id: string }]): void
  replace(name: 'Chat', params: { id: string }): void
}
