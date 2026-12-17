import { Skybox } from './components/Skybox'
import { SPAWN, SUN } from './constants'
import { Crabs } from './island/Crabs'
import { Rocks } from './island/Rocks'
import { Shore } from './island/Shore'
import { Strandline } from './island/Strandline'
import { SurfSound } from './island/SurfSound'
import { Terns } from './island/Terns'
import { Vegetation } from './island/Vegetation'
import { SpawnPoint } from '@xrift/world-components'

export interface WorldProps {
  position?: [number, number, number]
  scale?: number
}

export function World({ position = [0, 0, 0], scale = 1 }: WorldProps) {
  return (
    <group position={position} scale={scale}>
      <Skybox />
      <hemisphereLight args={['#d6efff', '#f6cf99', 1.39]} />
      <directionalLight
        position={SUN.clone().multiplyScalar(36)}
        color="#fff4df"
        intensity={2.72}
        castShadow
        shadow-mapSize={[1536, 1536]}
        shadow-bias={-0.00017}
        shadow-normalBias={0.018}
        shadow-radius={1.6}
        shadow-camera-near={4}
        shadow-camera-far={68}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-bottom={-20}
        shadow-camera-top={20}
      />
      <Shore />
      <SurfSound />
      <Vegetation />
      <Rocks />
      <Strandline />
      <Crabs />
      <Terns />
      {/* Keep the XRift spawn registration without the preview cylinder. */}
      <group visible={false}>
        <SpawnPoint position={SPAWN} />
      </group>
    </group>
  )
}
