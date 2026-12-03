// This workload runs after the first native edit so startup measurements stay idle.
export function burst(update: (value: number) => void) {
  let previous: number | undefined
  const intervals: number[] = []
  function frame(time: number) {
    if (previous !== undefined) intervals.push(time - previous)
    previous = time
    update(intervals.length)
    if (intervals.length < 90) requestAnimationFrame(frame)
    else {
      for (let index = 0; index < intervals.length; index += 15) {
        console.log('NITRO_FRAME ' + JSON.stringify(intervals.slice(index, index + 15)))
      }
    }
  }
  requestAnimationFrame(frame)
}

let editTime: number | undefined
export function startEdit() { editTime = performance.now() }
export function labelCommitted() {
  if (editTime === undefined) return
  const start = editTime
  editTime = undefined
  requestAnimationFrame(() => console.log('NITRO_EDIT ' + (performance.now() - start)))
}

export const page = { flexGrow: 1, padding: 72, gap: 8 }
export const input = { height: 48 }
export const labels = Array.from({ length: 20 }, (_, index) => index)
