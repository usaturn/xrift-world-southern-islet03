import { RigidBody, TrimeshCollider } from '@react-three/rapier'
import { useEffect, useMemo } from 'react'
import { Color, MathUtils, Vector3 } from 'three'
import { direction, Surfaces, TAU, UP } from './geometry'
import { height, randomSequence } from './terrain'
import { useSurface } from './textures'
import { outcrops } from './layout'

function makeRocks() {
  const rand = randomSequence(722)
  const boulders = new Surfaces()
  const shingle = new Surfaces()
  function rock(x: number, z: number, r: number) {
    const large = r > 0.27
    const batch = large ? boulders : shingle
    const ground = height(x, z)
    const tint = new Color('#6b6255').lerp(new Color('#d1c6ae'), rand())
    const shift = rand() * TAU
    const scale = new Vector3(1, 0.29 + rand() * 0.59, 0.65 + rand() * 0.6).multiplyScalar(r)
    const tilt = 0.45 * (rand() - 0.5)
    const segments = large ? 18 : 7
    batch.patch(segments, large ? 11 : 4, (u, v) => {
      const theta = u * TAU
      const a = (v - 0.5) * Math.PI
      const p = direction(theta).multiplyScalar(Math.cos(a))
      p.y = Math.sin(a)
      // Erosion cuts the same planes across neighbouring rings.
      const noise =
        0.13 * Math.sin(4 * p.x + shift) * Math.cos(4 * p.z) + 0.065 * Math.sin(8 * p.z + shift + 7 * p.y)
      p.multiplyScalar(1 + noise)
      p.y = Math.min(p.y, 0.72 + 0.09 * Math.sin(5 * p.x + shift)) + tilt * p.x
      p.x = Math.min(p.x, 0.84 - p.y * 0.19)
      p.multiply(scale).applyAxisAngle(UP, shift)
      p.set(x + p.x, ground + p.y - 0.065 * r, z + p.z)
      const wet = MathUtils.smoothstep(p.y, 0, 0.32)
      const color = tint.clone().multiplyScalar((0.46 + 0.56 * wet) * (0.64 + 0.42 * v))
      batch.vertex(p, color, u * (large ? 2 : 1), v)
    })
  }
  for (const [x, z, r] of outcrops) {
    rock(x, z, r)
    for (let i = 0; i < 14; i++) {
      const offset = direction(rand() * TAU).multiplyScalar(r * (0.45 + rand() * 1.59))
      rock(x + offset.x, z + offset.z, r * (i < 4 ? 0.26 + rand() * 0.39 : 0.055 + rand() * 0.13))
    }
  }
  return { boulders: boulders.build(), shingle: shingle.build() }
}

export function Rocks() {
  const stone = useSurface('stone')
  const { boulders, shingle } = useMemo(makeRocks, [])
  useEffect(
    () => () => {
      boulders.dispose()
      shingle.dispose()
    },
    [boulders, shingle],
  )
  return (
    <RigidBody type="fixed" colliders={false}>
      {[boulders, shingle].map((geometry) => (
        <mesh key={geometry.uuid} geometry={geometry} castShadow receiveShadow>
          <meshStandardMaterial vertexColors {...stone} roughness={0.9} />
        </mesh>
      ))}
      <TrimeshCollider args={[boulders.attributes.position.array, boulders.index!.array]} />
    </RigidBody>
  )
}
