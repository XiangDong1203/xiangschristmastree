import * as THREE from 'three'
import { canopyRadius } from './tree/fir.js'

// 每个象限有六个落点。高度交错，避免相邻信件遮住彼此的封蜡。
const pattern = [
  [5.44, 0.04, -0.13],
  [3.68, -0.49, 0.15],
  [2.77, 0.43, -0.105],
  [6.95, -0.24, 0.14],
  [4.47, 0.64, 0.11],
  [1.94, -0.16, -0.12],
]
const slots = [0, 2, -1, 1].flatMap((quarter) =>
  pattern.map(([y, angle, tilt]) => ({
    y,
    angle: angle + (quarter * Math.PI) / 2,
    tilt,
    radius: canopyRadius(y) + 0.71,
    width: 0.95 - y * 0.022,
  })),
)
const clamp = THREE.MathUtils.clamp

// 沿用开场的纸张和火漆。所有信封共用这份纹理，离线版也能直接复用内嵌图像。
function stationery() {
  const sheet = document.createElement('canvas')
  sheet.width = 512
  sheet.height = 312
  const ctx = sheet.getContext('2d')
  const texture = new THREE.CanvasTexture(sheet)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  const seal = document.querySelector('#mail .seal')
  const image = new Image()
  const flap = document.querySelector('#mail .outer')
  const url = flap && getComputedStyle(flap).backgroundImage.match(/^url\(["']?(.+?)["']?\)$/)
  function paint() {
    ctx.fillStyle = '#fff0cb'
    ctx.fillRect(0, 0, 512, 312)
    if (image.naturalWidth) ctx.drawImage(image, 0, 0, 512, 312)
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(0, 23)
    ctx.lineTo(256, 215)
    ctx.lineTo(512, 23)
    ctx.fillStyle = '#fff9e6'
    ctx.shadowColor = '#522102b5'
    ctx.shadowOffsetY = 5
    ctx.shadowBlur = 11
    ctx.fill()
    ctx.restore()
    ctx.save()
    ctx.clip()
    if (image.naturalWidth) ctx.drawImage(image, 0, 0, 512, 312)
    ctx.restore()
    ctx.strokeStyle = '#ae7228'
    ctx.lineWidth = 6
    ctx.stroke()
    ctx.strokeStyle = '#d5a64b'
    ctx.lineWidth = 7
    ctx.strokeRect(3, 3, 506, 306)
    ctx.save()
    ctx.shadowColor = '#552000b3'
    ctx.shadowOffsetY = 6
    ctx.shadowBlur = 9
    if (seal?.naturalWidth) ctx.drawImage(seal, 181, 109, 150, 150)
    else {
      ctx.fillStyle = '#a6160b'
      ctx.beginPath()
      ctx.arc(256, 184, 73, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
    texture.needsUpdate = true
  }
  if (url) {
    image.onload = paint
    image.src = url[1]
  }
  if (seal && !seal.complete) seal.addEventListener('load', paint, { once: true })
  paint()
  return texture
}

function shadowMap() {
  const tile = document.createElement('canvas')
  tile.width = 192
  tile.height = 128
  const ctx = tile.getContext('2d')
  ctx.filter = 'blur(10px)'
  ctx.fillStyle = '#0e0502aa'
  ctx.fillRect(35, 26, 122, 76)
  return new THREE.CanvasTexture(tile)
}

function instances(parent, texture) {
  const mesh = (shape, material) => {
    const item = new THREE.InstancedMesh(shape, material, slots.length)
    item.frustumCulled = false
    item.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    parent.add(item)
    return item
  }
  const body = mesh(new THREE.BoxGeometry(1, 0.61, 0.03), new THREE.MeshBasicMaterial({ map: texture }))
  // 金绳从封口前方的结扣绕进内层树枝。
  const loop = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.255, 0.026),
    new THREE.Vector3(-0.068, 0.39, 0),
    new THREE.Vector3(0, 0.62, -0.11),
    new THREE.Vector3(0.068, 0.39, 0),
    new THREE.Vector3(0, 0.255, 0.026),
    new THREE.Vector3(0, 0.62, -0.11),
    new THREE.Vector3(0, 0.75, -1.4),
  ])
  const thread = mesh(
    new THREE.TubeGeometry(loop, 54, 0.011, 5),
    new THREE.MeshPhongMaterial({ color: 0xffce70, emissive: 0xb4580c, shininess: 26 }),
  )
  const shade = mesh(
    new THREE.PlaneGeometry(1.56, 1.04).translate(0.018, -0.06, -0.05),
    new THREE.MeshBasicMaterial({ map: shadowMap(), transparent: true, depthWrite: false }),
  )
  return { body, thread, shade }
}

export function hangingLetters() {
  const texture = stationery()
  const frame = new THREE.Object3D()
  const color = new THREE.Color()
  const pos = new THREE.Vector3()
  const hits = slots.map(() => ({}))
  let count = 0,
    ids = [],
    lastList = [],
    art,
    hover,
    featured,
    age = 0

  function setLetters(values) {
    // 相同轮询结果不能打断刚定位的旧信件，也不能重置鼠标悬停。
    if (values.length === lastList.length && values.every((id, i) => id === lastList[i])) return
    lastList = [...new Set(values)]
    ids = lastList.slice()
    count = 0
    hover = undefined
  }
  function focusLetter(id, still) {
    const i = ids.indexOf(id)
    if (i < 0) return
    const capacity = still ? pattern.length : slots.length
    if (i >= capacity) [ids[0], ids[i]] = [ids[i], ids[0]]
    featured = id
    age = 0
    return slots[i >= capacity ? 0 : i].angle
  }
  function pick(x, y) {
    let distance = 1,
      match
    for (let n = 0; n < count; n++) {
      const hit = hits[n]
      if (hit.width < 5) continue
      const d =
        ((x - hit.x) / Math.max(20, hit.width * 0.57)) ** 2 +
        ((y - hit.y) / Math.max(19, hit.width * 0.39)) ** 2
      if (d < distance) {
        match = hit.id
        distance = d
      }
    }
    return match
  }
  function pose(index, t) {
    const id = ids[index]
    const impulse = id === featured && t > 0 ? Math.exp(-2.55 * age) : 0
    const tilt =
      slots[index].tilt + Math.sin(t * 1.36 + index * 2.9) * 0.052 + impulse * 0.37 * Math.sin(age * 11)
    const width = slots[index].width * ((hover === id ? 1.12 : 1) + impulse * 0.46)
    return { id, width, tilt }
  }
  function draw(parent, camera, w, h, t, dt) {
    count = 0
    age += dt
    if (!ids.length && !art) return
    art ||= instances(parent, texture)
    camera.updateMatrixWorld()
    const rotation = parent.rotation.y
    for (let i = 0; i < Math.min(slots.length, ids.length); i++) {
      const { y, angle } = slots[i]
      const bearing = angle + rotation
      const front = Math.cos(bearing)
      if (front < 0.3) continue
      const { id, width, tilt } = pose(i, t)
      const edge = THREE.MathUtils.smoothstep(front, 0.3, 0.69)
      const radius = slots[i].radius - (1 - edge) * 0.68
      const scale = width * edge
      frame.position.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius)
      frame.scale.setScalar(scale)
      frame.rotation.set(0.07, angle - 0.44 * Math.sin(bearing), tilt, 'YXZ')
      frame.updateMatrix()
      art.body.setMatrixAt(count, frame.matrix)
      art.thread.setMatrixAt(count, frame.matrix)
      art.shade.setMatrixAt(count, frame.matrix)
      art.body.setColorAt(count, color.setScalar(0.58 + front * 0.42))
      // 相机投影用于拾取，允许指尖点在小信封的边缘，背面信件不可点击。
      pos.set(Math.sin(bearing) * radius, y, Math.cos(bearing) * radius)
      pos.applyMatrix4(camera.matrixWorldInverse)
      const size = (h * scale * camera.projectionMatrix.elements[5]) / (-2 * pos.z)
      pos.applyMatrix4(camera.projectionMatrix)
      Object.assign(hits[count++], {
        id,
        x: ((pos.x + 1) * w) / 2,
        y: ((1 - pos.y) * h) / 2,
        width: size,
      })
    }
    for (const mesh of Object.values(art)) {
      mesh.count = count
      mesh.instanceMatrix.needsUpdate = true
    }
    if (art.body.instanceColor) art.body.instanceColor.needsUpdate = true
  }
  function drawStill(ctx, x, y, size, t, dt) {
    count = 0
    age += dt
    ctx.save()
    ctx.filter = 'none'
    for (let i = 0; i < Math.min(pattern.length, ids.length); i++) {
      const slot = slots[i]
      const { id, width, tilt } = pose(i, t)
      const factor = size / (11.7 - slot.radius * 0.53)
      const cx = x + Math.sin(slot.angle) * slot.radius * factor
      const cy = y - (slot.y - 4.62 + slot.radius * 0.11) * factor
      const s = factor * width
      Object.assign(hits[count++], { id, x: cx, y: cy, width: s })
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(-tilt)
      ctx.strokeStyle = '#f6cc6a'
      ctx.lineWidth = clamp(s * 0.021, 1, 3)
      ctx.beginPath()
      ctx.ellipse(0, -0.412 * s, 0.064 * s, 0.16 * s, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.shadowColor = '#160706b3'
      ctx.shadowBlur = s * 0.14
      ctx.shadowOffsetY = s * 0.06
      ctx.drawImage(texture.image, -s / 2, -s * 0.305, s, s * 0.61)
      ctx.restore()
    }
    ctx.restore()
  }
  return {
    draw,
    drawStill,
    pick,
    setLetters,
    focusLetter,
    hover(id) {
      hover = id
    },
  }
}
