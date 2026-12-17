import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Color, DoubleSide, Group, MathUtils, Mesh, Vector3 } from 'three'
import { oval, Surfaces } from './geometry'

const { cos, sin } = Math
const white = new Color('#f5f2e5')
const grey = new Color('#a0afbb')
const ink = new Color('#1b2028')

// Body points along +Z. The primaries sweep back beyond the wrist.
function makeTern() {
  const body = new Surfaces(),
    wing = new Surfaces()
  oval(body, new Vector3(), new Vector3(0.053, 0.06, 0.165), white)
  oval(body, new Vector3(0, 0.032, 0.131), new Vector3(0.044, 0.045, 0.056), white)
  oval(body, new Vector3(0, 0.052, 0.131), new Vector3(0.045, 0.031, 0.054), ink)
  oval(body, new Vector3(0, 0.032, 0.195), new Vector3(0.012, 0.013, 0.06), new Color('#c9632e'))
  for (const s of [-1, 1]) {
    body.patch(1, 2, (u, t) => {
      body.vertex(new Vector3(s * (0.05 * u + 0.04 * t), 0.008 * t, -0.09 - t * (0.061 + 0.109 * u)), white)
    })
  }
  wing.patch(3, 12, (u, t) => {
    const outer = Math.max(0, t - 0.41)
    const chord = 0.134 * (1 - t * t)
    wing.vertex(
      new Vector3(
        0.02 + 0.51 * t,
        0.065 * sin(t * 3.65) + 0.019 * sin(Math.PI * u),
        0.046 + 0.12 * t - 0.97 * outer * outer - u * chord,
      ),
      grey.clone().lerp(ink, MathUtils.smoothstep(t, 0.68, 1)),
    )
  })
  return { body: body.build(), wing: wing.build() }
}

function Tern({ offset, radius }: { offset: number; radius: number }) {
  const bird = useRef<Group>(null)
  const left = useRef<Mesh>(null),
    right = useRef<Mesh>(null)
  const { body, wing } = useMemo(makeTern, [])
  useEffect(
    () => () => {
      body.dispose()
      wing.dispose()
    },
    [body, wing],
  )
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + offset
    const angle = (t * 6.7) / radius - 1.16
    const glide = MathUtils.smoothstep(sin(t * 1.48), -0.24, 0.45)
    const flap = 0.125 + 0.47 * glide * sin(t * 20)
    left.current!.rotation.z = -flap
    right.current!.rotation.z = flap
    bird.current!.position.set(
      radius * cos(angle),
      5.1 + sin(t * 0.69) * 1.6 + offset * 0.27,
      radius * sin(angle),
    )
    bird.current!.rotation.set(-0.164 * cos(t * 0.69), -angle, 0.16 + 0.04 * sin(t), 'YXZ')
  })
  return (
    <group ref={bird}>
      <mesh geometry={body}>
        <meshLambertMaterial vertexColors side={DoubleSide} />
      </mesh>
      <mesh geometry={wing} ref={left} scale-x={-1}>
        <meshLambertMaterial vertexColors side={DoubleSide} />
      </mesh>
      <mesh geometry={wing} ref={right}>
        <meshLambertMaterial vertexColors side={DoubleSide} />
      </mesh>
    </group>
  )
}

export function Terns() {
  return (
    <>
      <Tern offset={0} radius={25} />
      <Tern offset={1.8} radius={27} />
      <Tern offset={5.4} radius={31} />
    </>
  )
}
