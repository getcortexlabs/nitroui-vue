import { conversationAt, conversationCount } from './data'

export const conversations = Array.from({ length: conversationCount }, (_, index) => conversationAt(index))
