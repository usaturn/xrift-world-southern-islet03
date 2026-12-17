/**
 * 開発環境用エントリーポイント
 *
 * ローカル開発時（npm run dev）に使用されます。
 * 本番ビルド（npm run build）では使用されません。
 */

import { XRiftProvider } from '@xrift/world-components'
import { DevEnvironment, type CameraConfig, type PhysicsConfig } from '@xrift/world-components/dev'
import { useBeforePhysicsStep } from '@react-three/rapier'
import { SPAWN } from './constants'
import { createRoot } from 'react-dom/client'
import { World } from './World'
import xriftConfig from '../xrift.json'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Root element not found')

const worldConfig = xriftConfig.world as {
  physics?: PhysicsConfig
  camera?: CameraConfig
  outputBufferType?: string
}

// The preview uses variable physics steps. A slow shader compilation or a
// dropped frame can otherwise carry the player through the thin beach mesh.
function PreviewCollisions() {
  useBeforePhysicsStep((world) => {
    world.forEachRigidBody((body) => {
      if (body.isDynamic() && !body.isCcdEnabled()) body.enableCcd(true)
    })
  })
  return null
}

createRoot(rootElement).render(
  <XRiftProvider baseUrl="/">
    <DevEnvironment
      moveSpeed={3.2}
      spawnPosition={[SPAWN[0], SPAWN[1] + 0.8, SPAWN[2]]}
      physicsConfig={worldConfig.physics}
      camera={{ ...worldConfig.camera, fov: 64 }}
      outputBufferType={worldConfig.outputBufferType}
    >
      <PreviewCollisions />
      <World />
    </DevEnvironment>
  </XRiftProvider>,
)
