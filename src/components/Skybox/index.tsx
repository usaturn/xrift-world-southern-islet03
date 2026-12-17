import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import { BackSide } from 'three'
import { SUN } from '../../constants'
import { sky } from '../../island/sky'
import { useClouds } from '../../island/textures'

const vertex = /* glsl */ `
  varying vec3 ray;
  void main(){
    ray = position;
    vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * ray, 1.);
    gl_Position = clip.xyww;
  }
`

const fragment = /* glsl */ `
  varying vec3 ray;
  ${sky}
  void main(){
    gl_FragColor = vec4(skyColor(ray), 1.);
    #include <colorspace_fragment>
  }
`

export function Skybox() {
  const clouds = useClouds()
  const uniforms = useMemo(
    () => ({
      clouds: { value: clouds },
      sun: { value: SUN },
      time: { value: 0 },
    }),
    [clouds],
  )
  useFrame(({ clock }) => {
    uniforms.time.value = clock.elapsedTime
  })
  return (
    <mesh frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[1, 48, 32]} />
      <shaderMaterial
        side={BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={vertex}
        fragmentShader={fragment}
      />
    </mesh>
  )
}
