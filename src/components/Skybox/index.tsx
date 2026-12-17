import { BackSide } from 'three'
import { sky } from '../../island/sky'
import { useSkyShader } from '../../island/useSkyShader'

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
  const shader = useSkyShader()
  return (
    <mesh frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[1, 48, 32]} />
      <shaderMaterial
        side={BackSide}
        depthWrite={false}
        {...shader}
        vertexShader={vertex}
        fragmentShader={fragment}
      />
    </mesh>
  )
}
