import { useFrame } from '@react-three/fiber'
import { RigidBody, TrimeshCollider } from '@react-three/rapier'
import { useEffect, useMemo } from 'react'
import { Color, DoubleSide, MeshDepthMaterial, MeshLambertMaterial, RGBADepthPacking } from 'three'
import { direction, Surfaces, TAU } from './geometry'
import { makeGrove } from './palms'
import { palms } from './layout'
import { height, randomSequence } from './terrain'
import { useSurface } from './textures'

// Fleshy, folded leaves with a raised midrib, interspersed with tufts of grass.
function undergrowth() {
  const batch = new Surfaces()
  const rand = randomSequence(2459)
  const clusters = [...palms, [-0.6, -6], [2.4, 2.3], [-4, 1], [-5.9, 7.2], [5, -1.1]]
  for (const [x, z] of clusters) {
    for (let i = 0; i < 22; i++) {
      const center = direction(TAU * rand()).multiplyScalar(0.35 + 2.36 * rand())
      center.x += x
      center.z += z
      center.y = height(center.x, center.z) - 0.055
      if (center.y < 0.57) continue
      const grass = i > 6
      const size = grass ? 0.19 + 0.37 * rand() : 0.46 + 0.81 * rand()
      const base = grass ? new Color('#a6aa42') : new Color('#377029')
      base.lerp(new Color(grass ? '#b38331' : '#80af39'), rand() * 0.69)
      const count = grass ? 14 : 11
      for (let j = 0; j < count; ++j) {
        const angle = TAU * rand()
        const radial = direction(angle),
          across = direction(angle + Math.PI * 0.5)
        const length = size * (0.6 + 0.6 * rand())
        const bend = 0.21 + 0.98 * rand()
        const twist = rand() - 0.5
        const width = length * (grass ? 0.027 : 0.064 + 0.066 * rand())
        const tint = base.clone().multiplyScalar(0.45 + 0.74 * rand())
        batch.patch(grass ? 1 : 4, grass ? 2 : 6, (u, t) => {
          const side = u * 2 - 1
          const profile = grass ? 1 - t * t : Math.pow(Math.sin(Math.PI * t), 0.79)
          const point = center
            .clone()
            .addScaledVector(radial, length * bend * t)
            .addScaledVector(across, (side * profile + twist * t * t) * width)
          point.y +=
            length * t * (1 - bend * t * 0.89) + width * profile * (twist * side * t - 0.36 * Math.abs(side))
          batch.vertex(
            point,
            tint.clone().multiplyScalar((0.3 + t * 0.88) * (u === 0.5 ? 1.18 : 0.9)),
            grass ? 0.08 * t * t : 2 + u,
            grass ? t * 0.13 : t,
          )
        })
      }
    }
  }
  return batch.build()
}

function windMaterials() {
  const time = { value: 0 }
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })
  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide })
  // Animate the depth pass as well so the shadows follow the leaf tips.
  for (const m of [material, depth]) {
    m.onBeforeCompile = (shader) => {
      shader.uniforms.windTime = time
      shader.vertexShader =
        'uniform float windTime; varying vec2 leafUv;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          leafUv = uv;
          vec2 weights = uv.x < 2. ? uv : vec2(.14 * uv.y * uv.y, .16 * uv.y);
          float wave = windTime * 1.64 - position.x * .7 + position.z * .42;
          float gust = .58 + .4 * sin(wave * .42 + position.y);
          float sway = gust * (.17 * sin(wave) + .068 * sin(1.72 * wave));
          float flutter = .046 * sin(wave * 2.75 + position.y * 3.) * weights.y;
          transformed.xz += vec2(1., -.53) * (weights.x * sway + flutter);
          transformed.y += .48 * weights.x * sway + flutter;
        `,
        )
      if (m === material) {
        shader.fragmentShader =
          'varying vec2 leafUv;\n' +
          shader.fragmentShader.replace(
            '#include <color_fragment>',
            /* glsl */ `
            #include <color_fragment>
            if(leafUv.x >= 2.) {
              float rib = abs(leafUv.x-2.5)*2.;
              float arc = leafUv.y - rib*.14 + .053*rib*rib;
              float vein = .5+.5*sin(arc*157.);
              float stripe = pow(vein,7.) * (1.-smoothstep(.0,.02,fwidth(arc)));
              diffuseColor.rgb *= .93 + .1*vein + .23*stripe;
              diffuseColor.rgb += vec3(.15,.16,.025) * (1.-smoothstep(.0,.029,rib));
            }
          `,
          )
      }
    }
  }
  return { time, material, depth }
}

export function Vegetation() {
  const bark = useSurface('palm')
  const grove = useMemo(makeGrove, [])
  const shrubs = useMemo(undergrowth, [])
  const wind = useMemo(windMaterials, [])
  useEffect(
    () => () => {
      grove.trunks.dispose()
      grove.coconuts.dispose()
      grove.canopy.dispose()
      shrubs.dispose()
      wind.material.dispose()
      wind.depth.dispose()
    },
    [grove, shrubs, wind],
  )
  useFrame(({ clock }) => {
    wind.time.value = clock.elapsedTime
  })

  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <mesh geometry={grove.trunks} castShadow receiveShadow>
          <meshStandardMaterial {...bark} vertexColors roughness={0.93} />
        </mesh>
        <TrimeshCollider args={[grove.trunks.attributes.position.array, grove.trunks.index!.array]} />
      </RigidBody>
      <mesh geometry={grove.coconuts} castShadow receiveShadow>
        <meshStandardMaterial {...bark} vertexColors color={[2, 2, 2]} roughness={0.69} />
      </mesh>
      {[grove.canopy, shrubs].map((geometry) => (
        <mesh
          key={geometry.uuid}
          geometry={geometry}
          castShadow
          receiveShadow
          material={wind.material}
          customDepthMaterial={wind.depth}
        />
      ))}
    </>
  )
}
