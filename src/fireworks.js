// 外层焰火、中心花芯和散落的余烬分别着色。
const palettes = [
  ['255,183,75', '255,65,62', '255,216,130'],
  ['100,197,255', '195,180,255', '209,243,255'],
  ['255,128,158', '255,199,128', '255,221,185'],
]

const tau = Math.PI * 2
const random = (min, max) => min + (max - min) * Math.random()
const clamp = (value) => Math.min(1, Math.max(0, value))

// 预渲染辉光，避免为每颗火星每帧重建渐变或模糊滤镜。
function makeGlow(rgb) {
  const image = document.createElement('canvas')
  image.width = image.height = 64
  const context = image.getContext('2d')
  const fill = context.createRadialGradient(32, 32, 0, 32, 32, 32)
  fill.addColorStop(0, '#fffced')
  fill.addColorStop(0.09, 'rgb(' + rgb + ')')
  fill.addColorStop(0.2, 'rgba(' + rgb + ',.51)')
  fill.addColorStop(0.48, 'rgba(' + rgb + ',.13)')
  fill.addColorStop(1, 'rgba(' + rgb + ',0)')
  context.fillStyle = fill
  context.fillRect(0, 0, 64, 64)
  return image
}

function makeShell(count, distance, life, delay, ring) {
  const phase = Math.random() * tau
  return Array.from({ length: count }, (_, i) => {
    const angle = phase + (tau * (i + random(-0.4, 0.4))) / count
    // 球面上的光点投影到屏幕，越靠外缘越密集。
    const depth = random(-0.96, 0.96)
    const speed =
      distance * (ring ? random(0.96, 1.04) : Math.sqrt(1 - depth * depth) * random(0.81, 1.14))
    return {
      vx: speed * Math.cos(angle),
      vy: speed * Math.sin(angle),
      delay: delay + random(0, 0.045),
      life: life * random(0.73, 1.15),
      phase: random(0, tau),
      brightness: random(0.65, 1),
    }
  })
}

// 指数阻力与重力用时间直接求值。低帧率时拖尾仍是完整曲线。
const spread = (t) => 1 - Math.exp(-2.7 * t)
const fall = (t) => t * t * 0.145

function drawShell(ctx, points, rgb, glow, age, radius, isGlitter) {
  const size = clamp(radius / 190) * 0.52 + 0.5
  const trailLength = isGlitter ? 0 : 0.31
  for (const point of points) {
    const t = age - point.delay
    if (t <= 0 || t >= point.life) continue
    const progress = t / point.life
    const pulse = 0.5 + 0.5 * Math.sin(25 * t + point.phase)
    const energy = point.brightness * clamp((1 - progress) * 2.4)
    const vx = point.vx * radius
    const vy = point.vy * radius
    const distance = spread(t)
    const x = vx * distance
    const y = vy * distance + radius * fall(t)

    if (!isGlitter) {
      const length = Math.min(t, trailLength)
      // 从明亮的前端向后逐段变细、变暗。
      ctx.strokeStyle = 'rgb(' + rgb + ')'
      let lastX = x
      let lastY = y
      for (let i = 1; i <= 5; i++) {
        const before = t - (length * i) / 5
        const tailX = vx * spread(before)
        const tailY = vy * spread(before) + radius * fall(before)
        ctx.globalAlpha = energy * (1.05 - i * 0.19) * clamp(before * 10 + 0.1)
        ctx.lineWidth = size * (1.8 - i * 0.27)
        ctx.beginPath()
        ctx.moveTo(lastX, lastY)
        ctx.lineTo(tailX, tailY)
        ctx.stroke()
        lastX = tailX
        lastY = tailY
      }
    }

    const intensity = isGlitter ? pulse ** 3 : 0.8 + pulse * 0.2
    if (intensity < 0.035) continue
    const r = (isGlitter ? 5 : 10) * size * (0.54 + energy * 0.58) * (0.7 + pulse * 0.3)
    ctx.globalAlpha = energy * intensity
    ctx.drawImage(glow, x - r, y - r, r * 2, r * 2)
    ctx.fillStyle = '#fffcf1'
    ctx.fillRect(x - size * 0.65, y - size * 0.65, size * 1.3, size * 1.3)
  }
}

export function createFireworks() {
  const bursts = []
  const glows = new Map()
  return {
    launch(x, y, theme = 0) {
      const colors = palettes[theme] ?? palettes[0]
      const ring = Math.random() < 0.26
      const scale = random(0.82, 1.08)
      if (bursts.length >= 4) bursts.shift()
      bursts.push({
        x,
        y,
        colors,
        scale,
        age: 0,
        shells: [
          makeShell(ring ? 54 : 78, 1, 1.5, 0, ring),
          makeShell(36, 0.62, 1.13, 0.12, false),
          makeShell(132, 0.95, 1.78, 0.08, false),
        ],
      })
    },

    draw(ctx, dt, w, h) {
      if (!bursts.length) return
      const extent = Math.max(92, Math.min(246, Math.min(w, h) * 0.247))
      for (let i = bursts.length - 1; i >= 0; i--) {
        const burst = bursts[i]
        burst.age += dt
        if (burst.age > 2.2) {
          bursts.splice(i, 1)
          continue
        }
        const radius = extent * burst.scale
        ctx.save()
        ctx.translate(burst.x, burst.y)
        ctx.globalCompositeOperation = 'lighter'
        ctx.lineCap = 'round'
        burst.shells.forEach((points, index) => {
          const rgb = burst.colors[index]
          if (!glows.has(rgb)) glows.set(rgb, makeGlow(rgb))
          const glow = glows.get(rgb)
          if (index === 0 && burst.age < 0.36) {
            const r = radius * (0.37 + burst.age)
            ctx.globalAlpha = (1 - burst.age / 0.36) ** 2
            ctx.drawImage(glow, -r, -r, r * 2, r * 2)
          }
          drawShell(ctx, points, rgb, glow, burst.age, radius, index === 2)
        })
        ctx.restore()
      }
    },

    clear() {
      bursts.length = 0
    },
  }
}
