import * as T from 'three'
import { canopyRadius } from './fir.js'

const TAU = Math.PI * 2
// Premultiplied blending keeps the background photograph visible through
// each glow, including on transparent WebGL canvases.
const bloom = {
  transparent: true,
  depthWrite: false,
  blending: T.CustomBlending,
  blendSrc: T.OneFactor,
  blendDst: T.OneFactor,
  blendSrcAlpha: T.OneFactor,
  blendDstAlpha: T.OneMinusSrcAlphaFactor,
}
export const palettes = [
  ['#ff9b27', '#ea061c', '#ffaf36', '#990518', '#ffda89', '#026652'],
  ['#74cfff', '#0061b4', '#cbf3ff', '#308cc4', '#f2f9ff', '#8474c7'],
  ['#ff926b', '#f45378', '#fbb470', '#be134a', '#ffe8cb', '#d4818e'],
]

export function makeGarland(target, random) {
  const lights = []
  const turns = 7.35
  const path = []
  const samples = 950
  for (let i = 0; i <= samples; i++) {
    const p = i / samples
    const angle = p * turns * TAU + 1.07
    const y =
      1.34 + 7.51 * p + (1 - p * 0.72) * (0.104 * Math.sin(angle * 4.4) + 0.05 * Math.cos(angle * 6.7))
    const r = canopyRadius(y) * 1.016 + 0.08 + 0.05 * Math.sin(angle * 6)
    path.push(new T.Vector3(Math.sin(angle) * r, y, Math.cos(angle) * r))
  }
  const curve = new T.CatmullRomCurve3(path)
  curve.arcLengthDivisions = samples
  const cord = new T.Mesh(
    new T.TubeGeometry(curve, samples, 0.011, 4, false),
    new T.MeshBasicMaterial({ color: 0xffc56a }),
  )
  target.add(cord)
  const count = Math.round(curve.getLength() / 0.16)
  for (let i = 0; i <= count; i++) {
    const b = curve.getPointAt(i / count)
    b.size = (i % 3 === 0 ? 1.18 : 0.87) * (0.75 + 0.38 * random())
    b.sparkle = random() < 0.13
    lights.push(b)
    if (random() < 0.63) {
      const c = b.clone()
      c.x += (random() - 0.5) * 0.18
      c.z += (random() - 0.5) * 0.16
      c.y += (random() - 0.5) * 0.22
      c.size = 0.26 + 0.26 * random()
      lights.push(c)
    }
  }
  for (let i = 0; i < 525; i++) {
    const y = 8.98 - 8.04 * Math.sqrt(random())
    const angle = random() * TAU
    const r = canopyRadius(y) * (0.86 + random() * 0.21)
    const b = new T.Vector3(Math.sin(angle) * r, y, Math.cos(angle) * r)
    b.size = random() * 0.79 + 0.42
    b.sparkle = random() < 0.22
    lights.push(b)
  }
  return { lights, cord }
}

// One draw call for the bulbs and the warm, pulsing glow around them.
export function makeFlames(lights, random, tint, time) {
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geo.setIndex([0, 1, 2, 2, 3, 0])
  const centers = [],
    data = []
  for (const b of lights) {
    centers.push(b.x, b.y, b.z)
    data.push(b.size, random() * 6.28, 0.9 + random() * 2.3, b.sparkle ? 1 : 0)
  }
  geo.instanceCount = lights.length
  geo.setAttribute('center', new T.InstancedBufferAttribute(new Float32Array(centers), 3))
  geo.setAttribute('data', new T.InstancedBufferAttribute(new Float32Array(data), 4))
  const mat = new T.ShaderMaterial({
    uniforms: { time, tint },
    vertexShader: `
      attribute vec3 center;
      attribute vec4 data;
      uniform float time;
      varying vec2 coord;
      varying float brightness, glint;
      void main(){
        vec4 mv = modelViewMatrix * vec4(center,1.);
        coord = position.xy;
        brightness = 0.72 + 0.26 * sin(time * data.z + data.y) + 0.12 * sin(time * 4.3 - data.y * 3.);
        glint = data.w * pow(max(0., brightness), 5.);
        mv.xy += coord * data.x * (0.33 + brightness * 0.095);
        mv.z += 0.04;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 tint;
      varying vec2 coord;
      varying float brightness, glint;
      void main(){
        float radius = length(coord);
        if (radius > 1.) discard;
        vec3 warm = pow(tint, vec3(0.48));
        float core = 1.0 - smoothstep(0.037, 0.108, radius);
        float halo = exp(-radius * 8.0) + 0.16 * exp(-radius * 3.6) - 0.005;
        vec2 axis = abs(coord);
        float rays = exp(-min(axis.x, axis.y) * 83. - radius * 4.) * glint;
        vec3 rgb = (warm * (halo + rays) + vec3(1.05,0.93,0.75) * core) * brightness;
        gl_FragColor = vec4(rgb, max(max(rgb.r,rgb.g),rgb.b));
      }`,
    ...bloom,
    toneMapped: false,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  return mesh
}

export function makeOrnaments(target, random) {
  const pieces = []
  for (let i = 0; i < 1400 && pieces.length < 188; i++) {
    const y = 8.79 - 7.53 * Math.sqrt(random())
    const small = pieces.length > 108
    const size = (0.51 + (8.8 - y) / 17) * (small ? 0.068 + random() * 0.069 : 0.141 + random() * 0.105)
    const angle = random() * TAU
    const r = canopyRadius(y) * (1.027 + random() * 0.046) + size * 0.4
    const point = new T.Vector3(Math.sin(angle) * r, y, Math.cos(angle) * r)
    if (pieces.some((p) => p.point.distanceTo(point) < size + p.size + (small ? 0.13 : 0.27))) continue
    const weight = random()
    const color = weight < 0.3 ? 0 : weight < 0.63 ? 1 : weight < 0.78 ? 2 : weight < 0.95 ? 3 : 4
    pieces.push({ point, size, color })
  }
  // Analytic environment reflections on lacquer: dark evergreens at the
  // horizon, moonlit snow below, strings of lights and warm cabin windows.
  const mat = new T.ShaderMaterial({
    vertexShader: `
      varying vec3 n, eye, color;
      varying vec2 tex;
      void main() {
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.);
        n = normalize(mat3(modelMatrix * instanceMatrix) * normal);
        eye = cameraPosition - wp.xyz;
        color = instanceColor;
        tex = uv;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      varying vec3 n, eye, color;
      varying vec2 tex;
      float highlight(vec3 dir, vec3 light, float width) {
        return pow(max(dot(dir,normalize(light)),0.), width);
      }
      void main(){
        vec3 N = normalize(n);
        vec3 V = normalize(eye);
        vec3 R = reflect(-V,N);
        vec3 base = color;
        float facing = max(0.,dot(V,N));
        float key = max(0.,dot(N,normalize(vec3(-0.55,0.74,0.55))));
        float trees = -0.58 + 0.03 * sin(8. * R.x) * cos(7. * R.z);
        float snow = (1. - smoothstep(trees-0.20,trees+0.37,R.y)) * smoothstep(-0.6,0.9,R.z);
        vec3 clearcoat = vec3(0.1,0.21,0.44) * max(R.y,0.) + vec3(0.19,0.26,0.49) * snow;
        float band = 1.-smoothstep(0.0,0.009,abs(abs(tex.y - 0.5) - 0.078));
        if (base.r > 0.72 && base.g > 0.25) base += vec3(0.32,0.24,0.1) * band;
        vec3 albedo = base * (0.071 + key * key * 0.81 + 0.138 * snow + 0.06 * max(0.,R.y));
        float edge = pow(1.-facing,2.6);
        vec3 glow = vec3(1.,0.56,0.18) * (highlight(R,vec3(-0.86,0.28,0.42),21.) * 0.75
          + highlight(R,vec3(0.87,-0.35,0.18),48.) * 0.88);
        vec3 spec = vec3(1.,0.92,0.76) * (highlight(R,vec3(-0.82,0.47,0.43),360.) * 4.
          + highlight(R,vec3(-0.55,0.62,0.6),148.) * 1.8
          + highlight(R,vec3(0.85,-0.39,0.14),390.) * 3.2
          + highlight(R,vec3(-0.23,0.24,-0.94),64.) * 2.2)
          + vec3(0.58,0.8,1.0) * highlight(R,vec3(0.29,0.52,-0.71),170.) * 1.8;
        vec3 result = albedo + clearcoat * (0.037 + edge * 0.64 + base * 0.31) + glow + spec + edge * vec3(0.35,0.21,0.07);
        if (base.g > 0.25) {
          vec2 cell = floor(tex * vec2(112.,56.));
          float glitter = fract(sin(dot(cell,vec2(12.9898,78.233))) * 43758.5453);
          result += (glitter * 0.33 - 0.09 + pow(glitter,12.)*1.21) * base * (0.26 + 0.74*key);
        }
        gl_FragColor = vec4(result,1.);
        #include <colorspace_fragment>
      }`,
  })
  const balls = new T.InstancedMesh(new T.SphereGeometry(1, 20, 14), mat, pieces.length)
  const brass = new T.MeshPhongMaterial({
    color: 0xf6c061,
    emissive: 0x572308,
    shininess: 40,
    flatShading: true,
  })
  const caps = new T.InstancedMesh(new T.CylinderGeometry(0.2, 0.26, 0.24, 10), brass, pieces.length)
  const loops = new T.InstancedMesh(new T.TorusGeometry(0.137, 0.029, 4, 12), brass, pieces.length)
  const hooks = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 4), brass, pieces.length)
  const vertical = new T.Vector3(0, 1, 0)
  const dummy = new T.Object3D()
  pieces.forEach(({ point, size }, index) => {
    dummy.position.copy(point)
    dummy.rotation.y = random() * TAU
    dummy.scale.setScalar(size)
    dummy.updateMatrix()
    balls.setMatrixAt(index, dummy.matrix)
    dummy.position.y += size * 1.055
    dummy.updateMatrix()
    caps.setMatrixAt(index, dummy.matrix)
    dummy.position.y += size * 0.2
    dummy.updateMatrix()
    loops.setMatrixAt(index, dummy.matrix)
    const thread = new T.Vector3(-point.x * 0.14, size * 0.86, -point.z * 0.14)
    dummy.position.addScaledVector(thread, 0.5)
    dummy.scale.set(0.005, thread.length(), 0.005)
    dummy.quaternion.setFromUnitVectors(vertical, thread.normalize())
    dummy.updateMatrix()
    hooks.setMatrixAt(index, dummy.matrix)
  })
  target.add(balls, caps, loops, hooks)
  return function setTheme(id) {
    pieces.forEach(({ color }, index) => balls.setColorAt(index, new T.Color(palettes[id][1 + color])))
    balls.instanceColor.needsUpdate = true
  }
}

export function makeStar(tint, time) {
  const group = new T.Group()
  group.position.y = 9.42
  const points = [],
    color = []
  const center = [0, 0, 0.21]
  const rim = Array.from({ length: 10 }, (_, i) => {
    const angle = (Math.PI * i) / 5
    const radius = i % 2 === 0 ? 0.58 : 0.25
    return [Math.sin(angle) * radius, Math.cos(angle) * radius, 0]
  })
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i],
      b = rim[(i + 1) % 10]
    points.push(...center, ...a, ...b)
    const val = i % 2 ? 0.7 : 1
    color.push(1, 1, 0.94, val, 0.64 * val, 0.16 * val, val, 0.85 * val, 0.33 * val)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  const star = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  group.add(star)
  const halo = new T.Mesh(
    new T.PlaneGeometry(3.6, 3.6),
    new T.ShaderMaterial({
      uniforms: { tint, time },
      vertexShader: `
      varying vec2 coord;
      void main(){
        coord = uv * 2. - 1.;
        vec4 mv = modelViewMatrix * vec4(0.,0.,0.,1.);
        mv.xyz += vec3(position.xy,0.35);
        gl_Position = projectionMatrix * mv;
      }`,
      fragmentShader: `
      varying vec2 coord;
      uniform vec3 tint;
      uniform float time;
      void main(){
        float r = length(coord);
        float th = atan(coord.y,coord.x);
        float flicker = 0.93 + 0.07*sin(time*3.);
        float streak = pow(max(0.,sin(th*5.)),12.) * exp(-6.7*r);
        float shafts = pow(abs(sin(th*19. + time*0.08)),14.) * 0.12 * exp(-4.8*r);
        float rays = 0.58 * exp(-abs(coord.y)*120. - r*4.) + 0.48 * exp(-abs(coord.x)*112. - r*4.5);
        vec3 light = pow(tint,vec3(0.51))*(rays + streak + shafts + 0.8*exp(-4.8*r) + 0.67*exp(-12.*r));
        gl_FragColor = vec4(light*flicker, max(max(light.r,light.g),light.b));
      }`,
      ...bloom,
    }),
  )
  halo.renderOrder = 4
  group.add(halo)
  return group
}
