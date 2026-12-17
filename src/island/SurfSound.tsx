import { useFrame } from '@react-three/fiber'
import { useWorldAudio } from '@xrift/world-components'
import { useEffect, useRef } from 'react'
import { MathUtils } from 'three'
import { inland, randomSequence } from './terrain'

// The low rolling sound precedes a lighter hiss as the wave breaks.
// The two channels use independent noise to avoid a point source in headphones.
function seaNoise(context: AudioContext, destination: AudioNode) {
  const random = randomSequence(4655)
  const source = context.createBufferSource()
  const buffer = context.createBuffer(2, context.sampleRate * 5, context.sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const samples = buffer.getChannelData(channel)
    for (let i = 0; i < samples.length; ++i) samples[i] = 2 * random() - 1
  }
  source.buffer = buffer
  source.loop = true
  const wash = context.createBiquadFilter()
  wash.type = 'lowpass'
  wash.Q.value = -0.8
  const roll = context.createBiquadFilter()
  roll.type = 'lowpass'
  roll.frequency.value = 260
  const gain = context.createGain()
  const bass = context.createGain()
  gain.gain.value = bass.gain.value = 0
  source.connect(wash).connect(gain).connect(destination)
  source.connect(roll).connect(bass).connect(destination)
  source.start()
  return {
    update(t: number, x: number, z: number) {
      const near = 1 - 0.76 * MathUtils.smoothstep(inland(x, z), 0.6, 11)
      const phase = 1.18 * t - 0.07 * x - 0.14 * z
      const foam = Math.pow(0.5 + 0.5 * Math.sin(phase), 2)
      const now = context.currentTime
      gain.gain.setTargetAtTime(near * (0.018 + 0.069 * foam), now, 0.28)
      wash.frequency.setTargetAtTime(970 + foam * 1970, now, 0.37)
      bass.gain.setTargetAtTime(near * (0.145 + 0.065 * Math.sin(phase + 1.22)), now, 0.29)
    },
    dispose() {
      source.stop()
      for (const node of [source, wash, roll, gain, bass]) node.disconnect()
    },
  }
}

export function SurfSound() {
  const { getContext, getDestination } = useWorldAudio()
  const audio = useRef<ReturnType<typeof seaNoise> | null>(null)
  useEffect(() => {
    const context = getContext()
    const sound = seaNoise(context, getDestination())
    audio.current = sound
    const unlock = () => {
      if (context.state === 'suspended') void context.resume()
    }
    window.addEventListener('pointerdown', unlock)
    return () => {
      window.removeEventListener('pointerdown', unlock)
      audio.current = null
      sound.dispose()
    }
  }, [getContext, getDestination])

  useFrame(({ camera, clock }) => {
    audio.current?.update(clock.elapsedTime, camera.position.x, camera.position.z)
  })
  return null
}
