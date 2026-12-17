import { Color, Vector3 } from 'three'
import { direction, oval, Surfaces, TAU, UP } from './geometry'
import { height, randomSequence } from './terrain'
import { palms } from './layout'

function palmAxis([x, z, h, dx, dz]: number[], t: number) {
  const lean = t * (1.65 - 0.65 * t)
  return new Vector3(x + lean * dx, height(x, z) - 0.18 + h * t, z + lean * dz)
}

type Random = () => number

function trunk(wood: Surfaces, palm: number[], random: Random) {
  const girth = 0.143 + random() * 0.058
  const offset = random()
  wood.patch(16, Math.floor(12 * palm[2]), (u, t) => {
    const theta = u * TAU
    const ring = t * palm[2] * 5.1 + 0.12 * Math.sin(3 * theta + t * 17)
    const scar = Math.cos(TAU * ring)
    const radius =
      girth *
      (1.12 -
        0.38 * t +
        0.87 * Math.exp(-t * 19) +
        0.035 * scar +
        0.15 * Math.pow(t, 21) +
        0.035 * Math.sin(5 * theta + 2 * ring))
    const p = palmAxis(palm, t).addScaledVector(direction(theta), radius)
    const tone = new Color('#d5ba99').multiplyScalar(0.91 + 0.13 * scar - 0.42 * Math.exp(-t * 12))
    wood.vertex(p, tone, u + offset, t * palm[2] * 0.57 + 0.009 * Math.sin(theta * 3 + t * 8))
  })
}

function frond(batch: Surfaces, crown: Vector3, angle: number, age: number, length: number, rand: Random) {
  const axis = direction(angle)
  const side = direction(angle + Math.PI / 2)
  const start = 1.51 - 1.76 * age + (rand() - 0.5) * 0.32
  const curve = 0.94 + 0.65 * rand()
  const curl = (rand() - 0.5) * 0.64
  const dead = age > 0.905
  const color = dead ? new Color('#9c672d') : new Color('#96b727').lerp(new Color('#305817'), age)
  color.multiplyScalar(0.65 + 0.64 * rand())
  function stem(t: number) {
    const a = start - t * curve
    const p = crown.clone().addScaledVector(axis, (length * (Math.sin(start) - Math.sin(a))) / curve)
    p.y += (length * (Math.cos(a) - Math.cos(start))) / curve
    return p.addScaledVector(side, curl * t * t)
  }
  const rachis = color.clone().lerp(new Color('#c3a352'), 0.34)
  batch.patch(4, 13, (u, t) => {
    const a = start - t * curve
    const normal = axis.clone().multiplyScalar(-Math.sin(a)).addScaledVector(UP, Math.cos(a))
    const r = 0.066 * (1 - t) + 0.005
    const p = stem(t)
      .addScaledVector(side, Math.cos(TAU * u) * r)
      .addScaledVector(normal, Math.sin(TAU * u) * r)
    batch.vertex(p, rachis, t * t)
  })

  // Independent pinnae along both sides. Fold from the rachis towards
  // the tip and vary the spacing to leave wind-torn gaps in old fronds.
  const count = Math.floor(length * 9.4)
  for (const sign of [-1, 1]) {
    for (let i = 0; i < count; ++i) {
      if (rand() < (dead ? 0.36 : 0.047)) continue
      const t = 0.075 + (0.9 * (i + 0.65 * rand())) / count
      const a = start - curve * t
      const tangent = axis.clone().multiplyScalar(Math.cos(a)).addScaledVector(UP, Math.sin(a))
      const root = stem(t)
      const span = length * (0.115 + 0.09 * rand()) * Math.pow(Math.sin(Math.PI * t), 0.57)
      const fall = (0.45 + 0.45 * age + rand() * 0.44) * span
      const sweep = (0.16 + 0.82 * t + 0.18 * rand()) * span
      const twist = 0.12 * (rand() - 0.5)
      const shade = color.clone().multiplyScalar(0.58 + rand() * 0.74)
      batch.patch(1, 2, (u, v) => {
        const width = (length / count) * (0.95 + 0.16 * Math.sin(v * Math.PI)) * (1 - v * v * 0.97)
        const p = root
          .clone()
          .addScaledVector(side, sign * (0.013 + span * (v - 0.31 * v * v)))
          .addScaledVector(tangent, sweep * v + (u - 0.5) * width)
        p.y += 0.23 * span * v - fall * v * v + twist * v * (u - 0.5)
        batch.vertex(p, shade.clone().multiplyScalar(0.7 + 0.46 * v + 0.11 * u), t * t, v * span)
      })
    }
  }
}

export function makeGrove() {
  const random = randomSequence(983)
  const wood = new Surfaces(),
    leaves = new Surfaces(),
    fruit = new Surfaces()
  for (const palm of palms) {
    trunk(wood, palm, random)
    const top = palmAxis(palm, 1)
    const rotation = random() * TAU
    for (let i = 0; i < 23; ++i) {
      const age = i / 22
      const size =
        palm[5] * (0.83 + random() * 0.23) * (1 - 0.33 * Math.pow(1 - age, 6) - 0.33 * Math.pow(age, 8))
      frond(leaves, top, rotation + i * 2.4 + 0.23 * random(), age, size, random)
    }
    for (let i = 0; i < 9; ++i) {
      const center = top.clone().addScaledVector(direction(rotation + 2.4 * i), 0.26 + random() * 0.16)
      center.y -= 0.09 + 0.44 * random()
      oval(
        fruit,
        center,
        new Vector3(0.135, 0.173, 0.13),
        new Color('#96a033').lerp(new Color('#643b14'), random()),
      )
    }
  }
  return { trunks: wood.build(), canopy: leaves.build(), coconuts: fruit.build() }
}
