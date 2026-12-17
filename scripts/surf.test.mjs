import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { create } from '@react-three/test-renderer'
import { getRootState } from '@react-three/fiber'
import { createElement } from 'react'
import * as remote from '../dist/remoteEntry.js'

// Use the same Three.js instance as the Node renderer, including instanceof checks.
const require = createRequire(import.meta.url)
const THREE = require('three')

// Only the browser services and physics are absent. React, Fiber's prop handling,
// the world bundle, materials and frame subscriptions run as in the host.
function silentAudio() {
  const param = { setTargetAtTime() {} }
  const node = {
    connect: (target) => target,
    disconnect() {},
    start() {},
    stop() {},
    gain: param,
    frequency: param,
    Q: param,
  }
  const context = {
    sampleRate: 1,
    currentTime: 0,
    createBuffer: () => ({ getChannelData: () => new Float32Array(5) }),
    createBufferSource: () => node,
    createBiquadFilter: () => node,
    createGain: () => node,
  }
  return { getContext: () => context, getDestination: () => node }
}

async function loadWorld() {
  const audio = silentAudio()
  const modules = {
    react: require('react'),
    'react/jsx-runtime': require('react/jsx-runtime'),
    three: THREE,
    '@react-three/fiber': require('@react-three/fiber'),
    '@react-three/rapier': { RigidBody: ({ children }) => children, TrimeshCollider: () => null },
    '@react-three/drei': {
      useTexture: (url) => (Array.isArray(url) ? url.map(() => new THREE.Texture()) : new THREE.Texture()),
    },
    '@xrift/world-components': {
      useXRift: () => ({ baseUrl: '/' }),
      useWorldAudio: () => audio,
      SpawnPoint: () => null,
    },
  }
  const shared = {}
  for (const [name, mod] of Object.entries(modules)) {
    shared[name] = { '1.0.0': { get: () => () => mod } }
  }
  remote.init(shared)
  return (await remote.get('./World'))().World
}

test('配布したワールドの水面と濡れた砂が同じ時刻で動く', async (t) => {
  const World = await loadWorld()
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  globalThis.window = new EventTarget()
  let renderer
  t.after(async () => {
    await renderer?.unmount()
    delete globalThis.window
    delete globalThis.IS_REACT_ACT_ENVIRONMENT
  })
  renderer = await create(createElement(World))

  const scene = renderer.scene.instance
  const { clock } = getRootState(scene)
  let water, beach
  const reflections = []
  scene.traverse(({ material }) => {
    if (material?.uniforms?.ripple) water = material
    else if (material?.uniforms?.time) reflections.push(material)
    if (material?.isMeshStandardMaterial) {
      const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' }
      material.onBeforeCompile(shader)
      if (shader.uniforms.ripple) beach = shader.uniforms
    }
  })
  assert.ok(water && beach)
  // advanceFrames dispatches useFrame callbacks without advancing the clock.
  for (const elapsed of [1, 3.5]) {
    clock.elapsedTime = elapsed
    await renderer.advanceFrames(1)
    assert.equal(beach.time.value, elapsed)
    assert.equal(water.uniforms.time.value, beach.time.value)
    for (const material of reflections) assert.equal(material.uniforms.time.value, elapsed)
  }
})
