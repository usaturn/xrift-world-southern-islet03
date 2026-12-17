import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { Color, DoubleSide, Quaternion, Vector2, Vector3 } from 'three'
import { SUN } from '../constants'
import { direction, oval, Surfaces, TAU, UP } from './geometry'
import { sky } from './sky'
import { height, randomSequence, surfaceNormal } from './terrain'
import { useClouds, useSurface } from './textures'

const { sin, cos } = Math

function shellsAndPebbles() {
  const pieces = new Surfaces()
  const rand = randomSequence(209)
  function shell(x: number, z: number, size: number, spiral: boolean) {
    const center = new Vector3(x, height(x, z) + 0.003, z)
    const tilt = new Quaternion().setFromUnitVectors(UP, surfaceNormal(x, z))
    const face = rand() * TAU
    const pale = new Color('#fff1ce')
    const band = new Color(spiral ? '#904631' : '#d66b51').lerp(pale, rand() * 0.7)
    function place(p: Vector3, tint: Color) {
      p.multiplyScalar(size).applyAxisAngle(UP, face).applyQuaternion(tilt).add(center)
      pieces.vertex(p, tint)
    }
    if (spiral) {
      // A widening tube coiled about its long axis, with a flared mouth.
      pieces.patch(10, 42, (u, v) => {
        const theta = TAU * (v * 2.84 + 0.08)
        const radius = 0.015 + 0.24 * v * v
        const r = radius * (0.83 + 0.39 * cos(TAU * u) + 0.28 * Math.pow(v, 24))
        const p = new Vector3(v - 0.5 + sin(TAU * u) * radius, r * cos(theta) + 0.177, r * sin(theta))
        const pattern = Math.pow(Math.abs(cos(v * 72 + sin(u * 23))), 5)
        place(p, pale.clone().lerp(band, pattern))
      })
    } else {
      pieces.patch(40, 5, (u, v) => {
        const rib = cos(TAU * u * 10)
        const p = direction((u - 0.5) * 1.95).multiplyScalar((0.13 + v * 0.87) * (1 + rib * 0.021))
        p.x -= 0.51
        p.y = (0.135 + 0.078 * sin(u * Math.PI) + rib * 0.027) * sin(Math.PI * v) + 0.013 * sin(Math.PI * u)
        place(p, pale.clone().lerp(band, (0.58 + 0.29 * rib) * (0.71 + 0.29 * cos(v * 13))))
      })
    }
  }

  // A few larger shells by the landing, with loose clusters along the last tide.
  shell(7.72, 6.67, 0.173, false)
  shell(7.9, 6.83, 0.118, true)
  shell(7.56, 6.49, 0.09, false)
  shell(8.1, 5.17, 0.132, true)
  for (let i = 0; i < 1180; ++i) {
    const x = (rand() - 0.5) * 28,
      z = (rand() - 0.5) * 36
    const y = height(x, z)
    if (y < 0.088 || y > 0.51 + 0.18 * sin(x + z)) continue
    if (rand() < 0.205) {
      shell(x, z, 0.045 + 0.094 * rand(), rand() < 0.41)
    } else {
      const r = 0.009 + 0.038 * rand()
      oval(
        pieces,
        new Vector3(x, y, z),
        new Vector3(r, 0.53 * r, r * 0.86),
        new Color('#694839').lerp(new Color('#f5e7c5'), rand()),
        6,
      )
    }
  }
  const husks = new Surfaces()
  for (const [x, z] of [
    [5.3, 5.33],
    [5.59, 5.23],
    [6.6, -3.52],
    [-7, 2.2],
    [2, 10.33],
  ]) {
    const pos = new Vector3(x, height(x, z) + 0.113, z)
    oval(husks, pos, new Vector3(0.146, 0.132, 0.156), new Color('#b77d43').multiplyScalar(1.6), 15)
    for (let i = 0; i < 3; ++i) {
      const eye = pos.clone().addScaledVector(direction((i * TAU) / 3), 0.029)
      eye.y += 0.128
      oval(husks, eye, new Vector3(0.011, 0.006, 0.009), new Color('#3c1f0e'), 6)
    }
  }
  return { pieces: pieces.build(), husks: husks.build() }
}

const bottleProfile = [
  [0, 0.006],
  [0.032, 0.005],
  [0.038, 0.001],
  [0.043, 0.002],
  [0.046, 0.009],
  [0.046, 0.179],
  [0.045, 0.188],
  [0.042, 0.197],
  [0.023, 0.227],
  [0.018, 0.239],
  [0.016, 0.288],
  [0.019, 0.29],
  [0.019, 0.304],
  [0.017, 0.307],
  [0.012, 0.307],
  [0.012, 0.274],
].map(([r, h]) => new Vector2(r, h))

const glassVertex = /* glsl */ `
  varying vec3 eye;
  varying vec3 n;
  void main() {
    vec4 world = modelMatrix * vec4(position,1.);
    eye = cameraPosition - world.xyz;
    n = mat3(modelMatrix)*normal;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const glassFragment = /* glsl */ `
  ${sky}
  varying vec3 eye;
  varying vec3 n;
  void main() {
    vec3 V = normalize(eye);
    vec3 N = normalize(n);
    vec3 R = reflect(-V,N);
    float f = pow(max(0.,1.-abs(dot(V,N))),3.);
    vec3 reflection = R.y>0. ? skyColor(R) : vec3(.49,.374,.23);
    vec3 bottle = vec3(.004,.144,.11) * (.29+.88*abs(N.y));
    vec3 color = mix(bottle,reflection,.09+.88*f);
    float sparkle = pow(max(0.,dot(R,sun)),220.);
    color += sparkle*2.2;
    gl_FragColor = vec4(color,min(1.,.48+.57*f+sparkle));
    #include <colorspace_fragment>
  }
`

function Bottle({ x, z, angle }: { x: number; z: number; angle: number }) {
  const clouds = useClouds()
  const uniforms = useMemo(
    () => ({
      clouds: { value: clouds },
      time: { value: 0 },
      sun: { value: SUN },
    }),
    [clouds],
  )
  useFrame(({ clock }) => {
    uniforms.time.value = clock.elapsedTime
  })
  const tilt = new Quaternion().setFromUnitVectors(UP, surfaceNormal(x, z))
  return (
    <group position={[x, height(x, z), z]} quaternion={tilt}>
      <group rotation-y={angle}>
        <group position={[-0.15, 0.042, 0]} rotation-z={-1.58}>
          <mesh castShadow renderOrder={2}>
            <latheGeometry args={[bottleProfile, 32]} />
            <shaderMaterial
              transparent
              side={DoubleSide}
              depthWrite={false}
              vertexShader={glassVertex}
              fragmentShader={glassFragment}
              uniforms={uniforms}
            />
          </mesh>
          <mesh position-y={0.302}>
            <cylinderGeometry args={[0.014, 0.012, 0.034, 18]} />
            <meshStandardMaterial color="#aa7543" roughness={0.87} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

export function Strandline() {
  const { pieces, husks } = useMemo(shellsAndPebbles, [])
  const fibers = useSurface('palm')
  useEffect(
    () => () => {
      pieces.dispose()
      husks.dispose()
    },
    [pieces, husks],
  )
  return (
    <>
      <mesh geometry={husks} castShadow receiveShadow>
        <meshStandardMaterial {...fibers} vertexColors roughness={0.91} />
      </mesh>
      <mesh geometry={pieces} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.54} side={DoubleSide} />
      </mesh>
      <Bottle x={7.13} z={6.64} angle={0.71} />
      <Bottle x={-3.7} z={-12.63} angle={-1.27} />
    </>
  )
}
