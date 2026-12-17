import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Color, InstancedMesh, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import { useSurface } from './textures'
import { TAU, UP } from './geometry'
import { height, surfaceNormal } from './terrain'

const { sin, cos } = Math
const { smoothstep } = MathUtils
const red = new Color('#bc4421'),
  coral = new Color('#e96f37')
const amber = new Color('#e8a552'),
  dark = new Color('#581e16')
const pearl = new Color('#ffda9c'),
  black = new Color('#18141b')

// Each short sprint ends in a pause. Use distance as the phase for
// alternating feet, so they stop exactly when the carapace stops.
function scuttle(time: number) {
  const t = time % 13
  return (
    0.73 * smoothstep(t, 0.6, 2.15) +
    0.38 * smoothstep(t, 3, 3.75) -
    0.32 * smoothstep(t, 6, 6.8) -
    0.79 * smoothstep(t, 8.35, 10.1)
  )
}

function crabPose() {
  const matrix = new Matrix4(),
    center = new Vector3(),
    size = new Vector3()
  const axis = new Vector3(),
    rotation = new Quaternion()
  let writeColors = true
  let index = 0
  let mesh: InstancedMesh

  function part(color: Color) {
    matrix.compose(center, rotation, size)
    mesh.setMatrixAt(index, matrix)
    if (writeColors) mesh.setColorAt(index, color)
    index++
  }
  function joint(x: number, y: number, z: number, rx: number, ry: number, rz: number, color: Color) {
    center.set(x, y, z)
    rotation.identity()
    size.set(rx, ry, rz)
    part(color)
  }
  function limb(
    x: number,
    y: number,
    z: number,
    x2: number,
    y2: number,
    z2: number,
    r: number,
    color: Color,
  ) {
    axis.set(x2 - x, y2 - y, z2 - z)
    center.set((x + x2) * 0.5, (y + y2) * 0.5, (z + z2) * 0.5)
    size.set(r, axis.length() * 0.56, r * 0.84)
    rotation.setFromUnitVectors(UP, axis.normalize())
    part(color)
  }

  return (target: InstancedMesh, t: number, stride: number) => {
    mesh = target
    index = 0
    const walking = Math.min(1, Math.abs(scuttle(t + 0.03) - scuttle(t)) * 55)
    const step = (stride * TAU) / 0.11
    const y = 0.055 + 0.0025 * sin(2 * t) + 0.003 * sin(step * 2)
    joint(0, y, 0, 0.086, 0.038, 0.064, red)
    joint(0, y - 0.012, 0.012, 0.078, 0.028, 0.058, amber)
    joint(0, y + 0.014, -0.008, 0.078, 0.03, 0.055, coral)
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; ++i) {
        const phase = step + i * Math.PI + s * Math.PI * 0.5
        const lift = Math.max(0, sin(phase)) * walking
        const z = 0.028 - i * 0.018
        const toe = (0.153 + 0.038 * sin(0.3 + i)) * s + 0.022 * cos(phase)
        const knee = (0.123 + 0.022 * sin(0.4 + i)) * s + 0.011 * cos(phase)
        const bend = y + 0.021 + 0.014 * lift - i * 0.005
        limb(0.061 * s, y - 0.016, z, knee, bend, z * 2.6, 0.012, red)
        limb(knee, bend, z * 2.6, toe, 0.029 + lift * 0.02, z * 3.7, 0.009, coral)
        limb(toe, 0.029 + lift * 0.02, z * 3.7, toe - 0.008 * s, lift * 0.021, z * 4, 0.006, dark)
        joint(knee, bend, z * 2.6, 0.009, 0.01, 0.009, amber)
        joint(0.061 * s, y + 0.022, z, 0.013, 0.009, 0.012, red)
        joint(0.035 * s, y + 0.039, z, 0.003, 0.002, 0.005, amber)
      }
      // Eyes on stalks and two asymmetrical chelae with moving fingers.
      const eye = y + 0.051 + 0.003 * sin(3.3 * t + s)
      limb(0.03 * s, y + 0.011, 0.038, 0.037 * s, eye, 0.054, 0.009, amber)
      joint(0.037 * s, eye, 0.054, 0.007, 0.009, 0.007, black)
      joint(0.037 * s - 0.003, eye + 0.004, 0.061, 0.002, 0.002, 0.002, pearl)
      const grab = 0.5 + 0.5 * sin(2.8 * t + s)
      const claw = y + 0.014 * sin(2.3 * t + s) + 0.014
      const radius = s === 1 ? 0.033 : 0.026
      limb(0.057 * s, y - 0.019, 0.028, 0.113 * s, y - 0.02, 0.073, 0.019, red)
      limb(0.113 * s, y - 0.02, 0.073, 0.083 * s, claw, 0.104, 0.017, coral)
      joint(0.079 * s, claw, 0.102, radius, radius * 0.83, 0.024, coral)
      limb(0.07 * s, claw - 0.013, 0.11, 0.034 * s, claw - 0.011, 0.128, 0.008, pearl)
      limb(0.076 * s, claw + 0.011, 0.11, 0.037 * s, claw + 0.023 * grab, 0.126, 0.01, amber)
      limb(0.037 * s, claw + 0.023 * grab, 0.126, 0.031 * s, claw + 0.017 * grab - 0.004, 0.126, 0.004, dark)
    }
    mesh.count = index
    mesh.instanceMatrix.needsUpdate = true
    if (writeColors && mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true
      writeColors = false
    }
  }
}

function Crab({
  x,
  z,
  angle,
  scale,
  offset,
}: {
  x: number
  z: number
  angle: number
  scale: number
  offset: number
}) {
  const shell = useSurface('stone')
  const ref = useRef<InstancedMesh>(null)
  const pose = useMemo(crabPose, [])
  useFrame(({ clock }) => {
    const mesh = ref.current
    if (!mesh) return
    const t = clock.elapsedTime + offset
    const distance = scuttle(t)
    const px = x + cos(angle) * distance,
      pz = z - sin(angle) * distance
    mesh.position.set(px, height(px, pz) + 0.003, pz)
    mesh.quaternion.setFromUnitVectors(UP, surfaceNormal(px, pz))
    mesh.rotateY(angle + 0.064 * sin(t * 1.6))
    pose(mesh, t, distance / scale)
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 80]} scale={scale} castShadow receiveShadow>
      <sphereGeometry args={[1, 13, 9]} />
      <meshStandardMaterial {...shell} color={[2.35, 2.4, 2.5]} normalScale={[0.13, 0.13]} roughness={0.46} />
    </instancedMesh>
  )
}

export function Crabs() {
  return (
    <>
      <Crab x={8.48} z={5.8} angle={0.9} scale={1} offset={0} />
      <Crab x={11.16} z={-2.3} angle={1.8} scale={0.72} offset={4} />
      <Crab x={5.56} z={13.3} angle={0.17} scale={0.79} offset={8} />
      <Crab x={-6.4} z={-12.12} angle={2.48} scale={0.91} offset={1.5} />
    </>
  )
}
