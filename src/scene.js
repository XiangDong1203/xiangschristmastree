import * as THREE from 'three'
import { createTree } from './tree.js'
import { hangingLetters } from './hangingLetters.js'

const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const reduced = matchMedia('(prefers-reduced-motion:reduce)')

export function winterScene(canvas, onFirework, onGesture, onRead) {
  const pointers = new Map()
  const letters = hangingLetters()
  let w = 0,
    h = 0,
    renderer,
    camera,
    tree,
    scene,
    fallback,
    theme = 0
  let yaw = 0,
    targetYaw = 0,
    zoom = 1,
    targetZoom = 1,
    drift = 0,
    walking = 0
  let pinch = 0,
    tap = false,
    dx = 0,
    dy = 0,
    active = false,
    time = 0
  let ratio = 1,
    playerVisible = false,
    framing = 1,
    baseFov = 38,
    lowFrames = 0

  function init() {
    if (renderer || fallback) return
    try {
      const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true })
      if (!gl) throw new Error('WebGL 2 unavailable')
      renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true })
      camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100)
      scene = new THREE.Scene()
      const ambient = new THREE.HemisphereLight(0xe5edff, 0xb5b2d4, 1.55)
      const key = new THREE.DirectionalLight(0xfff1d8, 2.1)
      const rim = new THREE.DirectionalLight(0x90caff, 2.2)
      key.position.set(-4, 9, 6)
      rim.position.set(4, 6, -6)
      tree = createTree()
      scene.add(ambient, key, rim, tree.group)
      resize()
      render(0)
    } catch (error) {
      console.warn('Using still tree', error)
      renderer = null
      fallback = new Image()
      fallback.src = './images/fir.webp'
      fallback.onload = () => render(0)
      resize()
    }
  }
  function resize() {
    w = innerWidth
    h = innerHeight
    if (!renderer && !fallback) return
    ratio = Math.min(devicePixelRatio, 1.8, Math.sqrt(2400000 / (w * h)))
    if (renderer) {
      renderer.setPixelRatio(ratio)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      const reach = Math.max(0.354, 0.209 / camera.aspect)
      baseFov = (2 * Math.atan(reach) * 180) / Math.PI
    } else {
      canvas.width = w * ratio
      canvas.height = h * ratio
    }
  }
  function render(dt) {
    if (!renderer && !fallback) return
    const alpha = 1 - Math.exp(-dt * 11)
    time += dt
    walking *= Math.exp(-dt * 2.48)
    zoom += (targetZoom - zoom) * alpha
    yaw += (targetYaw - yaw) * alpha
    if (!pointers.size) {
      targetYaw += drift * dt
      drift *= Math.exp(-dt * 4.3)
    }
    // 远离树时相机以雪地为锚点，避免礼物随缩小浮到山谷里。
    // Reserve space above the star for the album player on narrow screens.
    const portraitPlayer = playerVisible && w <= 760 && h >= w
    const fit = portraitPlayer
      ? clamp((h * 0.84 - 316) / Math.min(h * 0.76, w * 1.29), 0.38, 1)
      : 1
    framing += (fit - framing) * (reduced.matches || !active ? 1 : alpha)
    const center =
      clamp(0.465 + Math.max(0, 0.59 - w / h) * 0.47, 0.465, 0.586) +
      Math.max(0, 1 - zoom) * 0.335 +
      (1 - framing) * Math.min(0.37, (0.641 * w) / h) +
      walking * 0.092
    if (renderer) {
      // 降低慢设备的像素填充量，保留模型和光源。
      if (active && dt > 0.044 && ratio > 0.86 && ++lowFrames > 38) {
        lowFrames = 0
        ratio = Math.max(0.84, ratio * 0.8)
        renderer.setPixelRatio(ratio)
      }
      tree.group.rotation.y = yaw - walking * 0.46
      tree.update(reduced.matches ? 0 : time, theme)
      camera.position.set(0, 2.45 + walking * 0.7, 19 + walking * 7)
      camera.lookAt(0, 4.72, 0)
      camera.fov = baseFov
      camera.zoom = zoom * framing
      camera.setViewOffset(w, h, 0, (0.5 - center) * h, w, h)
      camera.updateProjectionMatrix()
      letters.draw(tree.group, camera, w, h, reduced.matches ? 0 : time, dt)
      renderer.render(scene, camera)
    } else if (fallback.naturalWidth) {
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const size = Math.min(h * 0.9, w * 1.18) * zoom * framing * (1 - 0.2 * walking)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.filter = ['none', 'hue-rotate(165deg)', 'hue-rotate(315deg)'][theme]
      ctx.drawImage(
        fallback,
        (w - (size * 113) / 140) / 2,
        h * center - size / 2,
        (size * 113) / 140,
        size,
      )
      letters.drawStill(ctx, w / 2, h * center, size, reduced.matches ? 0 : time, dt)
    }
  }
  function reset() {
    drift = 0
    targetZoom = 1
    targetYaw = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2
  }
  function focusLetter(id) {
    const angle = letters.focusLetter(id, !!fallback)
    if (angle == null) return
    drift = 0
    targetZoom = 1
    targetYaw = Math.round((yaw + angle) / (2 * Math.PI)) * 2 * Math.PI - angle
    if (reduced.matches) {
      zoom = targetZoom
      yaw = targetYaw
    }
  }
  function hover(id) {
    letters.hover(id)
    canvas.style.cursor = id == null ? '' : 'pointer'
  }
  function distance() {
    const [a, b] = pointers.values()
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  const scale = (factor) => {
    targetZoom = clamp(targetZoom * factor, 0.71, 2.45)
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!active || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    hover()
    drift = 0
    dx = e.clientX
    dy = e.clientY
    pointers.set(e.pointerId, { x: dx, y: dy })
    tap = pointers.size === 1
    if (pointers.size === 2) pinch = distance()
  })
  canvas.addEventListener('pointermove', (e) => {
    const point = pointers.get(e.pointerId)
    if (!point) {
      if (active && e.pointerType !== 'touch') hover(letters.pick(e.clientX, e.clientY))
      return
    }
    const diff = e.clientX - point.x
    point.x = e.clientX
    point.y = e.clientY
    if (Math.hypot(dx - point.x, dy - point.y) > 6) tap = false
    if (pointers.size === 2) {
      const next = distance()
      if (pinch > 1) scale(next / pinch)
      pinch = next
      onGesture()
    } else if (!tap) {
      const delta = (diff * 5) / Math.min(w, h)
      targetYaw += delta
      drift = clamp(delta * 19, -2.7, 2.7)
      onGesture()
    }
  })
  canvas.addEventListener('pointerup', (e) => {
    if (tap && pointers.has(e.pointerId)) {
      const id = letters.pick(e.clientX, e.clientY)
      if (id != null) {
        onGesture()
        onRead?.(id)
      } else onFirework(e.clientX, e.clientY, theme)
    }
    pointers.delete(e.pointerId)
    tap = false
  })
  canvas.addEventListener('pointerleave', () => hover())
  canvas.addEventListener('lostpointercapture', (e) => {
    pointers.delete(e.pointerId)
    tap = false
  })
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!active) return
      e.preventDefault()
      onGesture()
      scale(Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.04 : 0.0011)))
    },
    { passive: false },
  )
  window.addEventListener('keydown', (e) => {
    if (!active || document.querySelector('dialog[open]')) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      targetYaw += e.key === 'ArrowRight' ? 0.25 : -0.25
    else if (e.key === '+' || e.key === '=') scale(1.13)
    else if (e.key === '-') scale(0.89)
    else return
    onGesture()
  })
  return {
    init,
    resize,
    setPlayerVisible(visible) {
      playerVisible = visible
    },
    reset,
    render,
    setLetters: letters.setLetters,
    focusLetter,
    get active() {
      return active
    },
    get still() {
      return !!fallback
    },
    setTheme(id) {
      theme = id
    },
    enter() {
      init()
      active = true
      canvas.hidden = false
      walking = reduced.matches ? 0 : 1
      render(0)
    },
    exit() {
      active = false
      canvas.hidden = true
      pointers.clear()
      reset()
      zoom = 1
      yaw = targetYaw = 0
    },
  }
}
