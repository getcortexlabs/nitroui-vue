type Point = [number, number]
type Finish = { top: string[]; front: string; side: string; rim: string }

const outline: Point[] = [[-1, -.72], [-.5, -.72], [0, .08], [.5, -.72], [1, -.72], [0, .94]]
const finishes: Finish[] = [
  { top: ['#9f7a68', '#725441', '#493429'], front: '#503627', side: '#33231b', rim: '#be9f87' },
  { top: ['#ffe7cc', '#e5b896', '#b77c60'], front: '#98684d', side: '#794935', rim: '#fff2df' },
  { top: ['#ffa967', '#ff671a', '#ee4804'], front: '#b3470a', side: '#872e05', rim: '#ffe0b7' },
]

/** Orthographic projection of three extruded chevrons, redrawn when a Jolt value changes. */
export function drawLayers(ctx: CanvasRenderingContext2D, spread: number, yaw: number, tilt: number) {
  const canvas = ctx.canvas
  const width = canvas.clientWidth, height = canvas.clientHeight
  if (!width || !height) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)
  const unit = Math.min(width * .36, height * .47)
  const angle = -.30 + yaw
  const cos = Math.cos(angle), sin = Math.sin(angle)
  const lift = .59 + tilt
  const project = ([x, y]: Point, z: number): Point => [
    width * .52 + (x * cos - y * sin) * unit,
    height * .50 + ((x * sin + y * cos) * lift - z) * unit,
  ]
  function polygon(points: Point[], color: string | CanvasGradient, stroke?: string) {
    ctx.beginPath()
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = .9; ctx.stroke() }
  }

  for (const [index, metal] of finishes.entries()) {
    const z = (index - 1) * (.11 + .22 * spread) + .05
    const top = outline.map(p => project(p, z))
    const bottom = outline.map(p => project(p, z - .087))
    // Paint the farther edges first so the notch occludes its back wall.
    const edges = outline.map((_, i) => i).sort((a, b) =>
      top[a][1] + top[(a + 1) % 6][1] - top[b][1] - top[(b + 1) % 6][1])
    for (const i of edges) {
      const j = (i + 1) % outline.length
      polygon([top[i], top[j], bottom[j], bottom[i]], top[j][0] < top[i][0] ? metal.front : metal.side)
      for (const depth of [.025, .054, .078]) {
        const from = project(outline[i], z - depth), to = project(outline[j], z - depth)
        ctx.beginPath(); ctx.moveTo(...from); ctx.lineTo(...to)
        ctx.lineWidth = .7; ctx.strokeStyle = 'rgba(255,211,165,.24)'; ctx.stroke()
      }
    }
    const gradient = ctx.createLinearGradient(width * .27, 0, width * .78, height * .82)
    metal.top.forEach((color, i) => gradient.addColorStop(i / 2, color))
    polygon(top, gradient, metal.rim)
    ctx.save()
    ctx.clip()
    // Fine tool marks follow the face and remain still as the spring settles.
    for (let x = -1.8; x < 1.5; x += .025) {
      const start = project([x, -.9], z), end = project([x + .9, 1], z)
      ctx.beginPath(); ctx.moveTo(...start); ctx.lineTo(...end)
      ctx.lineWidth = .6; ctx.strokeStyle = 'rgba(79,32,11,.12)'; ctx.stroke()
    }
    if (index === 2) {
      const inlay: Point[] = [[-.72,-.72],[-.5,-.72],[0,.08],[.5,-.72],[.72,-.72],[0,.46]]
      polygon(inlay.map(p => project(p, z)), '#59250e', '#ffae72')
    }
    ctx.restore()
  }
}
