import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { ShaderMaterial } from 'three'
import { SUN } from '../constants'
import { useClouds } from './textures'

export function useSkyShader() {
  const clouds = useClouds()
  const ref = useRef<ShaderMaterial>(null)
  const uniforms = useMemo(
    () => ({
      time: { value: 0 },
      clouds: { value: clouds },
      sun: { value: SUN },
    }),
    [clouds],
  )

  useFrame(({ clock }) => {
    // The beach uses the original uniform via onBeforeCompile. Fiber 9.6+
    // copies uniform entries into ShaderMaterial, so update the live one too.
    uniforms.time.value = clock.elapsedTime
    if (ref.current) ref.current.uniforms.time.value = clock.elapsedTime
  })

  return { ref, uniforms }
}
