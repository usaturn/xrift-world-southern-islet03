import { useTexture } from '@react-three/drei'
import { useXRift } from '@xrift/world-components'
import { RepeatWrapping, SRGBColorSpace } from 'three'

export function useSurface(name: string) {
  const { baseUrl } = useXRift()
  const [map, normalMap] = useTexture([baseUrl + name + '.jpg', baseUrl + name + '-normal.jpg'])
  for (const texture of [map, normalMap]) {
    texture.wrapS = texture.wrapT = RepeatWrapping
    texture.anisotropy = 4
  }
  map.colorSpace = SRGBColorSpace
  return { map, normalMap }
}

export function useClouds() {
  const { baseUrl } = useXRift()
  const clouds = useTexture(baseUrl + 'clouds.jpg')
  clouds.colorSpace = SRGBColorSpace
  clouds.wrapS = RepeatWrapping
  return clouds
}
