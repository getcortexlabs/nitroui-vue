import { setTimeout as delay } from 'node:timers/promises'

let connections = 0
let sequence = 0
const server = Bun.serve({
  hostname: '127.0.0.1',
  port: 47831,
  async fetch(request, server) {
    const { pathname } = new URL(request.url)
    if (pathname === '/live' && server.upgrade(request)) return
    if (pathname === '/unavailable') return new Response('Station offline', { status: 503 })
    if (pathname === '/slow') {
      console.log('Slow request started')
      try {
        await delay(8000, undefined, { signal: request.signal })
      } catch (error) {
        if (!request.signal.aborted) throw error
        console.log('Slow request aborted')
        return new Response(null, { status: 499 })
      }
    }
    if (pathname === '/observation' || pathname === '/slow') return Response.json({ title: 'North ridge observation' })
    return new Response('Not found', { status: 404 })
  },
  websocket: {
    open(socket) {
      connections++
      socket.subscribe('observations')
      socket.send('Station online')
      console.log('Live connections:', connections)
    },
    message() {},
    close() { console.log('Live connections:', --connections) },
  },
})
setInterval(() => {
  if (connections) server.publish('observations', 'Station update ' + ++sequence)
}, 1500)
console.log('Field notes fixture listening at', server.url.href)
