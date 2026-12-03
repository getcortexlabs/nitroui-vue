# Hermes and networking

Importing `@getcortexlabs/nitroui-vue` initializes `nitro-ui-runtime` before the starter registers its first screen. Inside a Vue SFC, `fetch`, `AbortController` and `URL` are already available. For WebSockets, add the SDK's networking package directly to the app and rebuild both native targets.

```sh
bun add --exact nitro-networking@0.3.0
bunx nitro-ui prepare
```

## Type-check native app code

The Field notes app checks Vue templates with `vue-tsc`. Its TypeScript library supplies standard ECMAScript types and the runtime supplies declarations for Hermes globals. Keep the Bun test service and browser tooling in their own TypeScript environments.

<<< ../../examples/field-notes/app/tsconfig.json

| API | Use in a screen |
| --- | --- |
| `setTimeout`, `setInterval` | Schedule a delay or repeated work in milliseconds. Clear pending handles with `clearTimeout` or `clearInterval` on disposal. |
| `requestAnimationFrame` | Schedule work for a display refresh. Pass its handle to `cancelAnimationFrame` when leaving. |
| `queueMicrotask` | Schedule a callback after the current JavaScript stack. Check that the screen is still active if the callback updates screen state. |
| `performance.now()` | Measure elapsed time in milliseconds. |
| `URL`, `URLSearchParams` | Resolve a path against a base URL and encode query parameters. |

The upstream references cover runtime initialization, request bodies, redirects, cancellation and WebSocket events. [Hermes runtime](https://nitro-ui.com/docs/runtime) · [Networking](https://nitro-ui.com/docs/networking)

## Follow a live observation

Open **Live observations** in the [Field notes sample](https://github.com/getcortexlabs/nitroui-vue/tree/main/examples/field-notes). It fetches JSON from the local service and displays the title. A separate WebSocket delivers station updates while the screen is open.

Each refresh gets its own `AbortController`. The screen checks `response.ok` before decoding JSON, reports a network or HTTP failure, and gives explicit cancellation its own status. Only the current request can update the title. This matters when an older fetch rejects after the user has already refreshed.

The WebSocket constructor starts connecting. Register the listeners immediately and keep their subscriptions. On disposal, the screen invalidates the current request and socket, aborts the fetch, removes every listener and closes the connection. Open a slow request and leave the screen to see the cleanup in the service terminal.

::: details LiveFeed.vue
<<< ../../examples/field-notes/app/src/LiveFeed.vue
:::
