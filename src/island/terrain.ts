import { palms, outcrops } from './layout.ts'
import { Float32BufferAttribute, MathUtils, PlaneGeometry, Vector3 } from 'three'

const { sin, cos, hypot } = Math

// Positive distances point inland. The two long sides have different coves.
export function inland(x: number, z: number) {
  const r = hypot(x + 0.95 * sin(z * 0.34), z * 0.74)
  return (
    12.9 -
    r +
    0.76 * cos(0.69 * x + z * 0.26) +
    0.4 * sin(z * 0.85 - x * 0.31) +
    0.18 * sin(1.28 * x + z * 1.13)
  )
}

export function height(x: number, z: number) {
  const d = inland(x, z)
  const dune = MathUtils.smoothstep(d, 1.5, 8)
  const wind = sin(1.3 * x - 0.45 * z) * cos(z * 1.58)
  const ridges = 0.012 * wind + 0.006 * sin(4 * x + sin(z)) * cos(3.4 * z)
  const mound = 0.51 + 0.3 * sin(x * 0.72 + z * 0.3) + 0.16 * cos(z) + 0.07 * wind
  return d * 0.131 + dune * mound + ridges
}

export function surfaceNormal(x: number, z: number) {
  const e = 0.08
  return new Vector3(
    height(x - e, z) - height(x + e, z),
    2 * e,
    height(x, z - e) - height(x, z + e),
  ).normalize()
}

// The ocean uses the same vertex heights as the beach. Stretch only the
// submerged outer rows to reach the horizon without a second seam.
export function makeTerrain(ocean: boolean) {
  const plane = new PlaneGeometry(56, 56, 168, 168).rotateX(-Math.PI / 2)
  const p = plane.attributes.position
  const uv = plane.attributes.uv
  function extend(v: number) {
    return v + Math.sign(v) * 490 * Math.pow(Math.max(0, Math.abs(v) - 21) / 7, 4)
  }
  for (let i = 0; i < p.count; ++i) {
    const x = ocean ? extend(p.getX(i)) : p.getX(i)
    const z = ocean ? extend(p.getZ(i)) : p.getZ(i)
    p.setXYZ(i, x, height(x, z), z)
    uv.setXY(i, x / 3.3, -z / 3.3)
  }
  if (!ocean) {
    plane.computeVertexNormals()
    // Bake soft contact shadows under the fixed grove and rocks. This
    // also keeps their bases grounded on hosts without real-time shadows.
    const colors = new Float32BufferAttribute(new Float32Array(p.count * 3), 3)
    const cover = [...outcrops, ...palms.map(([x, z]) => [x, z, 0.48])]
    for (let i = 0; i < p.count; ++i) {
      let light = 1
      for (const [x, z, r] of cover) {
        const d2 = (x - p.getX(i)) ** 2 + (z - p.getZ(i)) ** 2
        const occlusion = Math.max(0, 1 - d2 / (r * r * 3.4))
        light *= 1 - 0.57 * occlusion * occlusion
      }
      colors.setXYZ(i, light, light, light)
    }
    plane.setAttribute('color', colors)
  }
  return plane
}

// Stable layout across visits, independent of the frame rate.
export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
