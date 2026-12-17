import { useFrame } from '@react-three/fiber'
import { RigidBody, TrimeshCollider } from '@react-three/rapier'
import { useEffect, useMemo } from 'react'
import { MeshStandardMaterial, Vector2 } from 'three'
import { SUN } from '../constants'
import { makeRipples } from './ripples'
import { sky } from './sky'
import { waterFragment, waterVertex, waves } from './surf'
import { makeTerrain } from './terrain'
import { useClouds, useSurface } from './textures'

function useSurf() {
  const clouds = useClouds()
  const uniforms = useMemo(
    () => ({
      time: { value: 0 },
      sun: { value: SUN },
      clouds: { value: clouds },
      ripple: { value: makeRipples() },
    }),
    [clouds],
  )
  useFrame(({ clock }) => {
    uniforms.time.value = clock.elapsedTime
  })
  useEffect(() => () => uniforms.ripple.value.dispose(), [uniforms])
  return uniforms
}

// Keep the stock PBR material's lighting, shadow map, normal and output
// transforms. Reconstruct the high-water mark at each vertex, so wet sand
// survives the retreat even at low frame rates and on a visitor's first frame.
function useBeach(uniforms: ReturnType<typeof useSurf>) {
  const { map, normalMap } = useSurface('sand')
  return useMemo(() => {
    const material = new MeshStandardMaterial({
      vertexColors: true,
      map,
      normalMap,
      normalScale: new Vector2(0.42, 0.42),
      roughness: 0.93,
    })
    const varyings = 'varying vec3 bed; varying float highWater; varying float film;'
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = `${varyings}
        uniform float time;
        ${waves}
        ${shader.vertexShader}
      `.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        bed = position;
        highWater = swash(bed,time);
        film = highWater;
        if(abs(bed.y) < .42) {
          for(int i=1; i<=12; i++) {
            float age = float(i)*.48;
            float h = swash(bed, time-age);
            highWater = max(highWater, h - .012 * age);
            film = max(film, h - .095 * age);
          }
        }
      `,
      )
      shader.fragmentShader = `${varyings}
        uniform sampler2D ripple;
        ${sky}
        ${shader.fragmentShader}
      `
        .replace(
          '#include <map_fragment>',
          `
        #include <map_fragment>
        float mottling = texture2D(ripple, bed.xz * .049).b;
        float sand = dot(diffuseColor.rgb, vec3(.32,.52,.16));
        float grains = texture2D(map, vMapUv * 4.3).r;
        float edge = bed.y + (mottling-.5) * .041 + (grains-.28)*.068;
        float wet = smoothstep(-.058,.027,highWater - edge);
        float gloss = smoothstep(-.035,.01,film - edge);
        vec3 ivory = vec3(.83,.674,.455) * (2.42*sand+.265+grains*.57);
        vec3 damp = ivory * vec3(.14,.134,.122);
        diffuseColor.rgb = mix(ivory,damp,wet) * (.84+.31*mottling);
        float dune = smoothstep(.78,1.78,bed.y + .63 * (mottling-.5));
        diffuseColor.rgb *= mix(vec3(1.), vec3(.57,.53,.32), dune);
      `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        roughnessFactor = mix(.94,.39,wet);
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        if (gloss > 0.) {
          vec3 V = normalize(vViewPosition);
          vec3 R = inverseTransformDirection(reflect(-V, normal),viewMatrix);
          float sheen = .09 + .61 * pow(1. - max(0.,dot(V,normal)),3.);
          outgoingLight = mix(outgoingLight,skyColor(R),gloss*sheen);
        }
        #include <opaque_fragment>
      `,
        )
    }
    return material
  }, [map, normalMap, uniforms])
}

export function Shore() {
  const sand = useMemo(() => makeTerrain(false), [])
  const water = useMemo(() => makeTerrain(true), [])
  const uniforms = useSurf()
  const material = useBeach(uniforms)
  useEffect(
    () => () => {
      sand.dispose()
      water.dispose()
      material.dispose()
    },
    [sand, water, material],
  )

  return (
    <>
      <RigidBody type="fixed" colliders={false} friction={0.7}>
        <mesh geometry={sand} material={material} receiveShadow />
        <TrimeshCollider args={[sand.attributes.position.array, sand.index!.array]} />
      </RigidBody>
      <mesh geometry={water} renderOrder={1} frustumCulled={false}>
        <shaderMaterial
          vertexShader={waterVertex}
          fragmentShader={waterFragment}
          uniforms={uniforms}
          transparent
          depthWrite={false}
        />
      </mesh>
    </>
  )
}
