import * as T from 'three'

// One texture atlas for every bough. Branches have separate, irregular sprays
// of needles, with the snow resting on the upper edge of the twigs.
function pineAtlas(random) {
  const size = 448
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size * 2
  const ctx = canvas.getContext('2d')
  ctx.lineCap = 'round'

  const ink = ['#0a2221', '#12352e', '#153e33', '#254d42', '#315a4a', '#356656', '#52826b', '#7a9b84']
  const snow = ['#58787e', '#698b93', '#7899a6', '#9ebac7', '#c9dbe3', '#e8f6ff']
  function line(x, y, dx, dy, c, weight) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + dx, y + dy)
    ctx.strokeStyle = c
    ctx.lineWidth = weight
    ctx.stroke()
  }
  function twig(x, y, dx, dy, frost, thickness) {
    const len = Math.hypot(dx, dy)
    line(x, y, dx, dy, '#243b2d', thickness)
    const step = Math.floor(len * 0.79)
    for (let i = 0; i < step; i++) {
      const p = i / step
      const width = (0.5 + random() * 0.8) * (1 - p * p * 0.61)
      const s = (i & 1 ? -1 : 1) * width * (5 + random() * 9)
      const f = 5 + random() * 12
      const u = (dx * f - dy * s) / len
      const v = (dy * f + dx * s) / len
      const iced = frost > random() && v > 0
      const shade = Math.min(7, Math.floor(random() * 5.5 + p * 1.6 + (v > 0 ? 0.6 : 0)))
      const color = iced ? snow[Math.floor(random() * 4 + p * 1.8)] : ink[shade]
      const px = x + dx * p,
        py = y + dy * p
      line(px, py, u, v, color, (iced ? 2.4 : 1.2) + random() * 1.1)
      if (iced && random() < 0.64) {
        line(px + u * 0.52, py + v * 0.68, u * 0.5, v * 0.32, snow[3 + Math.floor(random() * 3)], 2.7)
      }
    }
  }
  for (let k = 0; k < 4; k++) {
    ctx.save()
    ctx.translate(((k % 2) + 0.5) * size, (Math.floor(k / 2) + 1) * size - 5)
    ctx.scale(1, -1)
    line(0, 0, 0, 385, '#433426', 8)
    const frost = [0.018, 0.07, 0.26, 0.56][k]
    for (let i = 0; i < 23; i++) {
      const p = i / 23
      const x = 0,
        y = 9 + p * 376
      const direction = i & 1 ? 1 : -1
      const dx = direction * (146 + random() * 37) * (1 - Math.pow(p, 1.3) * 0.85)
      const dy = (50 + random() * 63) * (1 - p * 0.65)
      const localFrost = Math.max(0, frost * (random() * 2 - 0.16))
      const count = Math.round(10 - 7 * p)
      for (let j = 0; j < count; j++) {
        const a = 0.13 + ((j + random()) / count) * 0.7
        const angle = (j & 1 ? -1 : 1) * (0.43 + random() * 0.48) * direction
        const scale = (0.26 + random() * 0.16) * (1.15 - a * 0.47)
        const cos = Math.cos(angle) * scale,
          sin = Math.sin(angle) * scale
        twig(
          x + a * dx,
          y + a * dy,
          dx * cos - dy * sin,
          dx * sin + dy * cos,
          localFrost * (0.45 + random()),
          2.5,
        )
      }
      twig(x, y, dx, dy, localFrost, 4)
    }
    twig(0, 2, 0, 413, frost, 4)
    ctx.restore()
  }

  const atlas = new T.CanvasTexture(canvas)
  atlas.colorSpace = T.SRGBColorSpace
  atlas.anisotropy = 4
  return atlas
}

export function canopyRadius(y) {
  return 0.09 + 3.02 * Math.pow(T.MathUtils.clamp((8.97 - y) / 7.8, 0, 1), 0.92)
}

export function makeFir(random, bulbs, tint) {
  const points = [],
    uv = [],
    lighting = [],
    indices = []
  const rows = Array.from({ length: 20 }, () => [])
  for (const b of bulbs) {
    const row = Math.floor(b.y * 2)
    for (let n = row - 2; n <= row + 2; n++) rows[n]?.push(b)
  }
  function addPoint(x, y, z, u, v, light) {
    let warmth = 0
    for (const b of rows[Math.floor(y * 2)] ?? []) {
      const dist = (b.x - x) ** 2 + (b.y - y) ** 2 + (b.z - z) ** 2
      if (dist < 0.29) warmth += (0.29 - dist) / (1.55 + 76 * dist)
    }
    const ao = T.MathUtils.clamp((Math.hypot(x, z) / canopyRadius(y) - 0.38) * 1.5, 0.08, 1.14)
    points.push(x, y, z)
    uv.push(u, v)
    lighting.push(light * ao, Math.min(warmth, 0.88) * ao)
  }

  // Bend every spray on two axes. The curved cross section prevents the
  // foliage from vanishing when viewed along the branch.
  function spray(root, end, w, tilt, bow, value, frosted) {
    const start = points.length / 3
    const angle = Math.atan2(end.x - root.x, end.z - root.z)
    const sin = Math.sin(angle),
      cos = Math.cos(angle)
    const turn = Math.cos(tilt),
      lift = Math.sin(tilt)
    const tex = frosted ? (random() > 0.6 ? 3 : 2) : random() > 0.47 ? 1 : 0
    const slices = 4
    for (let i = 0; i <= slices; i++) {
      const q = i / slices
      const x = root.x + (end.x - root.x) * q
      const y = root.y + (end.y - root.y) * q - Math.sin(q * Math.PI) * bow
      const z = root.z + (end.z - root.z) * q
      for (let j = -1; j <= 1; j++) {
        const lateral = j * w * 0.5
        const height = lift * lateral - Math.abs(lateral) * 0.28
        addPoint(
          x + cos * lateral * turn,
          y + height,
          z - sin * lateral * turn,
          ((tex % 2) + (j + 1) / 2) / 2,
          (1 - Math.floor(tex / 2) + q) / 2,
          (0.36 + q * 0.92) * value,
        )
      }
      if (i > 0) {
        const a = start + i * 3 - 3
        indices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5)
      }
    }
  }

  const rings = 20
  for (let layer = 0; layer < rings; layer++) {
    const f = layer / rings
    const y = 1.13 + 7.92 * f
    const radius = canopyRadius(y)
    const count = Math.ceil(4 + radius * 6.8)
    const offset = random() * Math.PI * 2
    for (let n = 0; n < count; n++) {
      const theta = offset + ((n + random() * 0.45) * Math.PI * 2) / count
      const sin = Math.sin(theta),
        cos = Math.cos(theta)
      const r = radius * (1.004 + random() * 0.096)
      const rootY = y + 0.3 + random() * 0.16 - f * 0.45
      const endY = y + random() * 0.35 - 0.16 + f ** 3 * 0.14
      const scale = Math.min(1, 0.09 + r * 0.75)
      const shade = 0.64 + random() * 0.47
      const mainRoot = new T.Vector3(sin * r * 0.23, rootY, cos * r * 0.23)
      const tip = new T.Vector3(sin * r, endY, cos * r)
      spray(mainRoot, tip, 1.31 * scale, random() - 0.5, 0.16 * scale, shade, random() < 0.4)
      spray(mainRoot, tip, 0.77 * scale, 1.23 + random() * 0.7, 0.14 * scale, shade, false)
      const pairs = 2 + Math.round(r * 0.78)
      for (let j = 0; j < pairs; j++) {
        for (let sign = -1; sign <= 1; sign += 2) {
          const q = 0.28 + ((j + random() * 0.46) * 0.66) / pairs
          const along = r * q
          const root = new T.Vector3(sin * along, rootY * (1 - q) + endY * q - 0.08, cos * along)
          const length = Math.min(r * (1.07 - q), (0.52 + random() * 0.41) * scale)
          const side = (1.4 - q) * (0.38 + random() * 0.44) * sign * scale
          const up = (random() * 0.65 - 0.31) * scale + f * 0.08
          const end = new T.Vector3(
            sin * (along + length) + cos * side,
            root.y + up,
            cos * (along + length) - sin * side,
          )
          const angle = random() * 1.5 - 0.75 + sign * 0.33
          const width = (0.48 + random() * 0.38) * scale
          spray(
            root,
            end,
            width,
            angle,
            0.04 + random() * 0.09,
            shade,
            random() < (up > 0 ? 0.41 : 0.19),
          )
          if (q > 0.55) spray(root, end, width * 0.87, angle + 1.4, 0.11, shade * 0.84, false)
        }
      }
    }
  }
  for (let i = 0; i < 8; i++) {
    spray(
      new T.Vector3(0, 8.15, 0),
      new T.Vector3(Math.sin(i) * 0.17, 9.04 + random() * 0.12, Math.cos(i) * 0.17),
      0.4,
      i * 0.12,
      0,
      1,
      i % 3 === 0,
    )
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('illumination', new T.Float32BufferAttribute(lighting, 2))
  geo.setIndex(indices)
  const mat = new T.ShaderMaterial({
    uniforms: { map: { value: pineAtlas(random) }, tint },
    vertexShader: `
      attribute vec2 illumination;
      varying vec2 vUV, light;
      void main() {
        vUV = uv;
        light = illumination;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D map;
      uniform vec3 tint;
      varying vec2 vUV, light;
      void main() {
        vec4 twig = texture2D(map, vUV);
        if (twig.a < 0.57) discard;
        vec3 reflected = twig.rgb * light.x * vec3(0.31, 0.61, 0.84);
        reflected += tint * light.y * (0.023 + twig.g * 1.72);
        gl_FragColor = vec4(reflected, 1.0);
        #include <colorspace_fragment>
      }`,
    side: T.DoubleSide,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.name = 'Nordmann fir'
  return mesh
}
