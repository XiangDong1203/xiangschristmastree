import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const palettes = [
  ['#b4081b', '#124339', '#ebca8c', '#6a1127', '#ffb747', '#ffe4aa', '#c51921'],
  ['#173987', '#29485c', '#c8e1f1', '#145a84', '#aac9ef', '#eaf9ff', '#4575ad'],
  ['#b33357', '#622241', '#f2c793', '#73243a', '#ffbe83', '#ffe6d2', '#be3d5e'],
]

function groundShadow() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')
  const shade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  shade.addColorStop(0, '#060915fc')
  shade.addColorStop(0.51, '#080e22e5')
  shade.addColorStop(0.78, '#0a183575')
  shade.addColorStop(1, '#0a173500')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 128, 128)
  const material = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), material)
  mesh.rotation.x = -Math.PI / 2
  mesh.renderOrder = -3
  return mesh
}

function bowLoop(side) {
  const curve = new T.CubicBezierCurve3(
    new T.Vector3(0, 0.055, 0),
    new T.Vector3(side * 0.49, 0.42, 0.14),
    new T.Vector3(side * 0.48, -0.035, -0.12),
    new T.Vector3(0, 0.035, 0),
  )
  const points = []
  let prevLeft, prevRight
  for (let k = 0; k <= 16; k++) {
    const p = curve.getPoint(k / 16)
    const w = 0.036 + 0.051 * Math.sin((k / 16) * Math.PI)
    const left = [p.x, p.y + w * 0.21, p.z - w]
    const right = [p.x, p.y - w * 0.21, p.z + w]
    if (k) points.push(...prevLeft, ...prevRight, ...left, ...left, ...prevRight, ...right)
    prevLeft = left
    prevRight = right
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.computeVertexNormals()
  return geo
}

// Local coordinates keep the foil print and the highlights on the ribbons
// aligned with each parcel, even after the geometry has been batched.
function wrappingPaper(tint) {
  return new T.ShaderMaterial({
    uniforms: { tint },
    side: T.DoubleSide,
    vertexShader: `
      attribute vec4 pattern;
      attribute vec3 dye;
      varying vec4 coords;
      varying vec3 normalWorld, ink, viewRay;
      varying float height;
      void main(){
        coords = pattern;
        ink = dye;
        normalWorld = mat3(modelMatrix) * normal;
        vec4 p = modelMatrix * vec4(position,1.);
        viewRay = cameraPosition - p.xyz;
        height = position.y;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `
      uniform vec3 tint;
      varying vec4 coords;
      varying vec3 normalWorld, ink, viewRay;
      varying float height;
      float streak(float x, float w) {return exp(-x*x*w);}
      void main(){
        vec3 normal = normalize(normalWorld);
        if (!gl_FrontFacing) normal = -normal;
        vec3 V = normalize(viewRay);
        vec3 reflection = reflect(-V, normal);
        vec3 local = coords.xyz;
        float type = coords.w;
        float crosswise = min(abs(local.x), abs(local.z));
        vec2 p = vec2(local.x + local.z,local.y);
        float key = max(0.,dot(normal,normalize(vec3(-0.65,0.64,0.38))));
        float rim = max(0.,dot(normal,normalize(vec3(0.71,0.52,0.25))));
        float occlusion = 0.28 + 0.72 * smoothstep(-0.05,0.6,height);
        vec3 reflected = mix(vec3(0.09,0.13,0.24), vec3(1.,0.86,0.70), 0.5*key + 0.28*rim);
        reflected += tint * (0.24 + 0.57*rim + 0.28*key) * height;
        vec3 shade = ink * reflected;
        if(type < 3.5){
          vec2 q = vec2(p.x*0.84 + p.y, p.y - p.x*0.84) * 4.;
          vec2 tile = abs(fract(q) - vec2(0.5));
          float print = 0.;
          if(type < 0.5) {
            print = (1. - smoothstep(0.045,0.119,length(tile)));
          } else if(type < 1.5) {
            print = 0.57 * (1. - smoothstep(0.05,0.13,tile.x));
          } else if(type < 2.5) {
            print = 0.37 * (1. - smoothstep(0.01,0.069,min(tile.x,tile.y)));
          } else {
            print = (1. - smoothstep(0.05,0.22,length(tile))) * (1.-smoothstep(0.01,0.08,min(tile.x,tile.y)));
          }
          float crease = max(abs(local.y),max(abs(local.x),abs(local.z)));
          float shadow = 1. - 0.55*streak(local.y - 0.42,170.) - 0.38*streak(crosswise - 0.103,1000.);
          shade = shade * shadow + print * (reflected * 0.51 + tint * 0.31);
          shade += tint * 0.035 * streak(crease-0.474,46000.);
        } else {
          float spec = 0.71 * streak(crosswise-0.21,86.) + 1.14 * streak(crosswise-0.45,820.);
          float silk = 0.58 + 0.42 * sin(height * 9.0 + reflection.x * 5.4);
          float glint = 0.73 + max(reflection.y,0.) + 0.37 * sin(reflection.z*7.);
          shade = ink * ((0.31 + reflected) * (0.71 + spec + silk) * glint);
          shade += tint * (spec*0.12 + 0.13*silk) + vec3(1.,0.94,0.81) * pow(silk,4.)*spec*0.27;
        }
        gl_FragColor = vec4(shade*occlusion,1.);
        #include <colorspace_fragment>
      }`,
  })
}

export function makePresents(group, random, tint) {
  const shadow = groundShadow()
  shadow.scale.set(9.6, 8.55, 1)
  shadow.position.y = 0.009
  const shadows = []
  shadow.updateMatrix()
  shadows.push(shadow.matrix.clone())

  const points = [],
    normals = [],
    keys = [],
    patterns = []
  const left = bowLoop(-1),
    right = bowLoop(1)
  const rounded = new RoundedBoxGeometry(1, 1, 1, 1, 0.028)
  const transform = new T.Object3D()
  function gift(x, z, rotation, w, h, d, wrap, band) {
    const frame = new T.Object3D()
    frame.position.set(x, 0, z)
    frame.rotation.y = rotation
    frame.updateMatrix()
    function part(geo, color, x, y, z, sx, sy, sz, angle = 0) {
      transform.position.set(x, y, z)
      transform.scale.set(sx, sy, sz)
      transform.rotation.y = angle
      transform.updateMatrix()
      const geom = geo.clone().applyMatrix4(transform.matrix).applyMatrix4(frame.matrix)
      points.push(...geom.attributes.position.array)
      normals.push(...geom.attributes.normal.array)
      const local = geo.attributes.position
      for (let n = 0; n < local.count; n++) {
        keys.push(color)
        patterns.push(local.getX(n), local.getY(n), local.getZ(n), color)
      }
      geom.dispose()
    }
    const size = Math.min(w, d)
    part(rounded, wrap, 0, h * 0.46, 0, w, h * 0.9, d)
    part(rounded, wrap, 0, h * 0.925, 0, w + 0.028, h * 0.15, d + 0.028)
    part(rounded, band, 0, h / 2, 0, w + 0.047, h + 0.016, d * 0.19)
    part(rounded, band, 0, h / 2, 0, w * 0.17, h + 0.021, d + 0.047)
    part(rounded, band, 0, h + 0.068 * size, 0, size * 0.145, size * 0.124, size * 0.18)
    const angle = random() * 0.84 - 0.42
    for (const loop of [left, right])
      part(loop, band, 0, h, 0, size * 1.12, size * 1.35, size * 1.1, angle)
    const contact = shadow.clone()
    contact.position.set(x, 0.016, z)
    contact.scale.set(w * 3.6, d * 3.6, 1)
    contact.updateMatrix()
    shadows.push(contact.matrix.clone())
    contact.scale.set(w * 2.05, d * 2.05, 1)
    contact.updateMatrix()
    shadows.push(contact.matrix.clone())
  }
  gift(-2.65, 1.17, 0.32, 0.87, 0.71, 0.87, 0, 4)
  gift(-2.23, 2.09, -0.39, 0.58, 0.41, 0.61, 2, 6)
  gift(-1.32, 2.44, 0.62, 0.72, 0.68, 0.71, 1, 5)
  gift(-0.36, 2.67, -0.53, 0.99, 0.75, 0.79, 0, 4)
  gift(0.39, 3.02, 0.23, 0.52, 0.35, 0.51, 2, 6)
  gift(0.95, 2.28, -0.31, 0.82, 0.54, 0.68, 3, 5)
  gift(1.88, 1.68, 0.31, 0.75, 0.68, 0.78, 2, 6)
  gift(2.76, 1.17, -0.41, 0.74, 0.59, 0.65, 1, 4)
  gift(2.14, 2.51, -0.46, 0.72, 0.42, 0.64, 0, 4)
  for (let i = 0; i < 10; i++) {
    const angle = 1.55 + i * 0.35
    const size = 0.62 + random() * 0.26
    gift(
      Math.sin(angle) * 2.63,
      Math.cos(angle) * 2.63,
      angle + random() - 0.5,
      size,
      size * (0.67 + random() * 0.46),
      size * 0.9,
      i % 4,
      i % 4 === 2 ? 6 : (i % 2) + 4,
    )
  }
  const ground = new T.InstancedMesh(shadow.geometry, shadow.material, shadows.length)
  shadows.forEach((matrix, i) => ground.setMatrixAt(i, matrix))
  ground.renderOrder = -3
  group.add(ground)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  const colors = new T.Float32BufferAttribute(new Float32Array(points.length), 3)
  geometry.setAttribute('dye', colors)
  geometry.setAttribute('pattern', new T.Float32BufferAttribute(patterns, 4))
  const shader = wrappingPaper(tint)
  group.add(new T.Mesh(geometry, shader))
  return function setTheme(id) {
    const palette = palettes[id].map((hex) => new T.Color(hex))
    keys.forEach((key, i) => {
      const color = palette[key]
      colors.setXYZ(i, color.r, color.g, color.b)
    })
    colors.needsUpdate = true
  }
}
