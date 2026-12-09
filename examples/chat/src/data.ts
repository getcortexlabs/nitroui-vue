export type Routes = { Inbox: undefined; Contacts: undefined; Chat: { id: string } }
export interface Conversation {
  id: string; name: string; preview: string; time: string; photo: number; unread: number; group: boolean; count: number; favorite?: boolean; archived?: boolean
}
export const featuredId = 'trilha'
const seeds: Conversation[] = [
  { id: featuredId, name: 'Saturday Hike', preview: 'Bea: See you Saturday! 🌿', time: '09:42', photo: 0, unread: 3, group: true, count: 10_000 },
  { id: 'livia', name: 'Maya Brooks', preview: 'The light in that photo is so good!', time: '09:38', photo: 1, unread: 2, group: false, count: 184 },
  { id: 'caio', name: 'Leo Parker', preview: 'I picked out a few records to bring.', time: '09:21', photo: 2, unread: 0, group: false, count: 96 },
  { id: 'cafe', name: 'Sunday Coffee', preview: 'Dani: I’ll bring the cinnamon rolls.', time: '09:04', photo: 3, unread: 4, group: true, count: 287 },
  { id: 'bia', name: 'Bea Carter', preview: 'I’ll send you the address in a bit.', time: '08:56', photo: 4, unread: 1, group: false, count: 137 },
  { id: 'mae', name: 'Mom', preview: 'Come by for coffee. ☕', time: '08:32', photo: 5, unread: 0, group: false, count: 352 },
  { id: 'pedal', name: 'Weekend Riders', preview: 'Riley: Meet at the square at seven!', time: '08:10', photo: 6, unread: 0, group: true, count: 428 },
  { id: 'mari', name: 'Marina Lee', preview: 'Love the idea for the poster.', time: 'Yesterday', photo: 7, unread: 0, group: false, count: 76 },
  { id: 'andre', name: 'Andre Reed', preview: 'The playlist is ready.', time: 'Yesterday', photo: 8, unread: 0, group: false, count: 119 },
  { id: 'julia', name: 'Julia Miller', preview: 'Look who joined me for a walk 🐾', time: 'Yesterday', photo: 9, unread: 0, group: false, count: 92 },
  { id: 'lu', name: 'Lou Evans', preview: 'Sounds good. See you there.', time: 'Yesterday', photo: 10, unread: 0, group: false, count: 85 },
  { id: 'rafa', name: 'Riley Stone', preview: 'This one turned out great!', time: 'Yesterday', photo: 11, unread: 0, group: false, count: 63 },
]
const names = ['Alex','Amy','Avery','Blake','Cameron','Casey','Charlie','Chloe','Daisy','Daniel','Drew','Eden','Elliot','Emma','Finn','Harper','Hayden','Ivy','Jack','Jamie','Jesse','Jordan','Kit','Logan','Maya','Morgan','Noah','Quinn','Robin','Sam','Taylor','Zoe']
const families = ['Adams','Bell','Brown','Campbell','Carter','Cole','Davis','Evans','Ford','Gray','Green','Hayes','Hill','King','Lane','Lee','Miller','Moore','Page','Parker','Price','Reed','Shaw','West']
export const conversationCount = 2_000
export const archivedCount = 6
const cache = new Map<number, Conversation>()

export function isArchivedIndex(i: number) { return i >= seeds.length && i < seeds.length + archivedCount }
export function unreadAt(i: number) { return i < seeds.length ? seeds[i].unread : i % 7 === 0 ? 1 + i % 5 : 0 }

export function indexForId(id: string) {
  if (!id.startsWith('chat-')) return seeds.findIndex(chat => chat.id === id)
  const index = Number(id.slice(5))
  return Number.isInteger(index) && index >= seeds.length && index < conversationCount && id === 'chat-' + index ? index : -1
}

export function conversationAt(i: number): Conversation {
  if (!Number.isInteger(i) || i < 0 || i >= conversationCount) throw new RangeError('Invalid conversation index')
  const cached = cache.get(i)
  if (cached) return cached
  const chat = buildConversation(i)
  cache.set(i, chat)
  return chat
}

function buildConversation(i: number): Conversation {
  const base = seeds[i % seeds.length]
  if (i < seeds.length) return { ...base, count: 10_000, favorite: i === 0 || i === 1 || i === 3 }
  const n = i - seeds.length
  const group = i % 11 === 0
  const name = group ? ['Cycling Club', 'Coffee Club', 'Park Friends', 'Sunday Crew'][i % 4] + ' · ' + i
    : names[n % names.length] + ' ' + families[Math.floor(n / names.length) % families.length] + (n >= names.length * families.length ? ' ' + families[(n + Math.floor(n / (names.length * families.length))) % families.length] : '')
  return { id: 'chat-' + i, name, preview: base.preview, photo: base.photo, group, count: 10_000, favorite: i % 89 === 0,
    archived: isArchivedIndex(i), unread: unreadAt(i), time: 'Yesterday' }
}
export interface Message {
  type: 'message'; key: string; index: number; body: string; time: string; mine: boolean; author: string; photo?: boolean
}
export interface Day { type: 'day'; key: string; label: string; height: number }
export type HistoryRow = Message | Day
const scenes = ['the ridge trail', 'the lake loop', 'the lookout trail', 'the waterfall stop', 'the valley walk', 'the summit climb', 'the forest path']
const exchanges = [
  (place: string) => 'I saved the map for ' + place + '.',
  () => 'Nice! Let’s get an early start.',
  () => 'I’ll bring water and fruit to share.',
  (place: string) => 'Does anyone have a picture from ' + place + '?',
  () => 'I do. I’ll send it when I get home.',
  () => 'I’m at the bakery. Anyone want a sandwich?',
  () => 'Cheese for me, thanks!',
  (place: string) => 'What a day! ' + place[0].toUpperCase() + place.slice(1) + ' looks even better in the sunshine.',
]
const casual = ['How did it go?', 'Just got home.', 'I’ll tell you all about it later.', 'How about this weekend?', 'I’ll bring something!', 'Sounds good. It’s a plan.', 'I have a great photo to show you.', 'It was good seeing you yesterday!']
const finalTrail = [
  ['Maya', 'Did anyone check Saturday’s forecast?'],
  ['Leo', 'Sunny morning! We can hike up to the lookout.'],
  ['You', 'Shall we go early? The light up there is amazing.'],
  ['Maya', 'Here’s the trail from last time.'],
  ['You', 'What a view! Meet at the square at 7?'],
  ['Bea', 'See you Saturday! 🌿'],
]
export function formatCount(n: number) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',') }
export function clock(minutes: number) {
  return String(Math.floor(minutes / 60) % 24).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')
}
export const messagesPerDay = 80
export const recentMessages = 6

/** Build a slice using the same absolute positions, times and day boundaries as the full thread. */
export function historyRange(chat: Conversation, start: number, end: number, today: Date): HistoryRow[] {
  const rows: HistoryRow[] = []
  const trail = chat.id === featuredId
  const recentStart = chat.count - recentMessages
  const yesterday = chat.time === 'Yesterday'
  const [hour, minute] = (yesterday ? '18:45' : chat.time).split(':').map(Number)
  const lastMinute = hour * 60 + minute
  for (let i = start; i < end; i++) {
    const daysAgo = Number(yesterday) + Math.max(0, Math.ceil((recentStart - i) / messagesPerDay))
    if (!i || i === recentStart || (i < recentStart && (recentStart - i) % messagesPerDay === 0)) {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysAgo)
      const label = daysAgo === 0 ? 'Today' : daysAgo === 1 ? 'Yesterday' : ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][date.getMonth()] + ' ' + date.getDate()
      rows.push({ type: 'day', key: 'day-' + daysAgo, label, height: 36 })
    }
    const recent = trail && i >= recentStart ? finalTrail[i - recentStart] : undefined
    const author = recent?.[0] ?? (i % 4 === 2 ? 'You' : chat.group ? ['Maya', 'Leo', 'You', 'Bea'][i % 4] : chat.name)
    const body = recent?.[1] ?? (i === chat.count - 1 ? chat.preview.replace(/^\w+: /, '') : trail ? exchanges[i % exchanges.length](scenes[Math.floor(i / 8) % scenes.length]) : casual[i % casual.length])
    const time = i >= recentStart ? clock(lastMinute - (chat.count - i - 1) * 3) : clock(7 * 60 + ((i - recentStart) % messagesPerDay + messagesPerDay) % messagesPerDay * 8)
    rows.push({ type: 'message', key: 'm-' + i, index: i, body, time, author, mine: author === 'You', photo: trail && (i === chat.count - 3 || i % 31 === 9) })
  }
  return rows
}
export function makeHistory(chat: Conversation, sent: readonly Message[], today = new Date()): HistoryRow[] {
  const rows = historyRange(chat, 0, chat.count, today)
  if (chat.time === 'Yesterday' && sent.length) rows.push({ type: 'day', key: 'day-0', label: 'Today', height: 36 })
  return rows.concat(sent)
}
