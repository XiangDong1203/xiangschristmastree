import * as T from 'three'
import { makeFir } from './tree/fir.js'
import { makeGarland, makeOrnaments, makeFlames, makeStar, palettes } from './tree/decorations.js'
import { makePresents } from './tree/gifts.js'

export function createTree() {
  const group = new T.Group()
  let seed = 14363921
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const time = { value: 0 }
  const tint = { value: new T.Color() }
  const { lights, cord } = makeGarland(group, random)
  const star = makeStar(tint, time)
  const trunk = new T.Mesh(
    new T.CylinderGeometry(0.01, 0.29, 8.9, 12),
    new T.MeshBasicMaterial({ color: 0x241b1b }),
  )
  trunk.position.y = 4.45
  group.add(trunk, makeFir(random, lights, tint), star, makeFlames(lights, random, tint, time))
  const ornaments = makeOrnaments(group, random)
  const presents = makePresents(group, random, tint)
  let current = -1
  function update(t, theme = 0) {
    time.value = t
    // The dimensional star stays readable around the full turn of the tree.
    star.rotation.y = -group.rotation.y + 0.37 * Math.sin(group.rotation.y)
    if (theme !== current) {
      current = theme
      tint.value.set(palettes[theme][0])
      cord.material.color.copy(tint.value).lerp(new T.Color(0xfff8db), 0.31)
      ornaments(theme)
      presents(theme)
    }
  }
  update(0)
  return { group, update }
}
