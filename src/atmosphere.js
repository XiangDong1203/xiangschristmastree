import { createFireworks } from './fireworks.js'

function mote(core, glow, sharp) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 80
  const pen = tile.getContext('2d')
  const gradient = pen.createRadialGradient(40, 40, 0, 40, 40, 40)
  gradient.addColorStop(0, core)
  gradient.addColorStop(sharp ? 0.09 : 0.19, core)
  gradient.addColorStop(sharp ? 0.2 : 0.55, glow)
  gradient.addColorStop(1, 'transparent')
  pen.fillStyle = gradient
  pen.fillRect(0, 0, 80, 80)
  if (sharp) {
    pen.fillStyle = core
    pen.beginPath()
    pen.moveTo(40, 1)
    for (const [x, y] of [
      [43, 37],
      [67, 40],
      [43, 43],
      [40, 79],
      [37, 43],
      [13, 40],
      [37, 37],
    ])
      pen.lineTo(x, y)
    pen.fill()
  }
  return tile
}
export function atmosphere(air, burst) {
  const ctx = air.getContext('2d'),
    gold = burst.getContext('2d')
  const fireworks = createFireworks()
  const snow = mote('#fff', '#d3e8ff8c', false)
  const fire = mote('#fffce1', '#ffbb4766', false)
  const star = mote('#fff8d0', '#ffbf5266', true)
  const random = Math.random
  const flakes = Array.from({ length: 340 }, () => ({
    x: random(),
    y: random(),
    r: random() ** 3,
    speed: random(),
    d: random() * 6.28,
  }))
  const dust = Array.from({ length: 215 }, () => ({
    x: random(),
    y: random(),
    r: random(),
    f: random(),
    d: random() * 6.28,
  }))
  let w,
    h,
    dpr,
    nFlakes,
    cloud = [],
    clock = 0,
    small
  const reduced = matchMedia('(prefers-reduced-motion:reduce)')
  function resize() {
    w = innerWidth
    h = innerHeight
    small = w < 700
    dpr = Math.min(devicePixelRatio, 1.65)
    for (const c of [ctx, gold]) {
      c.canvas.width = Math.round(w * dpr)
      c.canvas.height = Math.round(h * dpr)
      c.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    nFlakes = Math.floor(Math.min(340, 95 + (w * h) / 5750))
  }
  function sparkle(rect, amount) {
    if (reduced.matches) return
    const count = Math.floor((amount > 0.8 ? 840 : 170) * (small ? 0.7 : 1))
    for (let i = 0; i < count; i++) {
      const x = random(),
        y = random(),
        angle = random() * 6.28,
        force = (0.05 + random() * 0.42) * Math.min(w, h)
      cloud.push({
        x: rect.x + x * rect.width,
        y: rect.y + y * rect.height,
        vx: Math.cos(angle) * force + (x - 0.5) * rect.width,
        vy: Math.sin(angle) * force - 70,
        age: -((1 - y) * 0.42 + random() * 0.19) * amount,
        life: 0.56 + amount * random(),
        size: 3 + random() ** 3 * 18,
        icon: i % 17 === 0 ? star : fire,
      })
    }
  }
  function draw(dt, scene) {
    const speed = reduced.matches ? 0 : 1
    clock += dt * speed
    ctx.clearRect(0, 0, w, h)
    const wind = Math.sin(clock * 0.42) * 13
    for (let i = 0; i < nFlakes; i++) {
      const f = flakes[i]
      f.y = (f.y + (dt * speed * (12 + f.speed * 21 + f.r * 45)) / h) % 1
      f.x = (f.x + (dt * speed * (wind + 7 + f.r * 8)) / w + 1) % 1
      const x = f.x * w + Math.sin(f.d + clock * 0.65) * 12,
        y = f.y * (h + 20) - 10
      const size = (1.7 + f.r * 8) * (small ? 0.84 : 1)
      ctx.globalAlpha = 0.28 + f.speed * 0.57
      ctx.drawImage(snow, x - size * 0.5, y - size * 0.5, size, size)
    }
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < (scene ? 57 : small ? 122 : 200); i++) {
      const f = dust[i]
      let x, y
      if (i % 4 === 0 || scene) {
        x = f.x * w + 14 * Math.sin(f.d + clock * 0.55)
        y = h * ((f.y - clock * 0.018 + 500) % 1)
      } else {
        const a = f.d + clock * (0.018 + f.f * 0.03)
        const R = Math.min(w * 0.42, h * 0.35, 355)
        const scale = 0.84 + f.r * 0.56 + Math.sin(clock + f.d) * 0.05
        x = w * 0.5 + Math.cos(a) * R * scale
        y = h * 0.46 + Math.sin(a) * R * scale * 0.69 + Math.sin(a * 3 + clock * 0.28) * 11
      }
      const size = i % 9 === 0 ? 13 + f.f * 16 : 2 + f.f ** 3 * 11
      ctx.globalAlpha =
        (0.13 + 0.78 * (0.5 + 0.5 * Math.sin(clock * (1.1 + f.f * 1.6) + f.d))) * (scene ? 0.58 : 1)
      ctx.drawImage(i % 9 === 0 ? star : fire, x - size / 2, y - size / 2, size, size)
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
    fireworks.draw(ctx, dt, w, h)
    if (cloud.length) {
      gold.clearRect(0, 0, w, h)
      gold.globalCompositeOperation = 'lighter'
      cloud = cloud.filter((p) => {
        p.age += dt
        if (p.age < 0) return true
        const u = p.age / p.life
        if (u >= 1) return false
        const t = (1 - Math.exp(-p.age * 1.8)) * 0.7,
          r = p.size * (1 - u * 0.68)
        gold.globalAlpha = Math.min(1, p.age * 10) * (1 - u * u)
        gold.drawImage(
          p.icon,
          p.x + t * p.vx + Math.sin(u * 6) * 12 - r * 0.5,
          p.y + t * p.vy - u * u * 48 - r * 0.5,
          r,
          r,
        )
        return true
      })
    }
  }
  resize()
  return { resize, draw, sparkle, fireworks }
}
