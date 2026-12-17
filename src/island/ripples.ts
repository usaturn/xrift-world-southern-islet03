import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three'
import { randomSequence } from './terrain'

// A seamless height field. RG store the surface slopes, B the foam density
// and A a smoother field whose contours become threads of foam and light.
export function makeRipples() {
  const size = 256
  const count = size * size
  const random = randomSequence(111)
  const field = new Float32Array(count)
  const data = new Uint8ClampedArray(count * 4)
  const ease = (v: number) => v * v * (3 - 2 * v)
  const index = (x: number, y: number) => (y & 255) * size + (x & 255)
  for (let n = 8; n <= size; n *= 2) {
    const lattice = Float32Array.from({ length: n * n }, () => random() - 0.5)
    const sample = (x: number, y: number) => lattice[(y % n) * n + (x % n)]
    for (let i = 0; i < count; i++) {
      const x = ((i % size) * n) / size
      const y = (Math.floor(i / size) * n) / size
      const u = Math.floor(x),
        v = Math.floor(y)
      const a = ease(x - u),
        b = ease(y - v)
      const low = sample(u, v) * (1 - a) + sample(u + 1, v) * a
      const high = sample(u, v + 1) * (1 - a) + sample(u + 1, v + 1) * a
      field[i] += (low * (1 - b) + high * b) * Math.pow(8 / n, 0.71)
      if (n === 32) data[4 * i + 3] = 128 + field[i] * 205
    }
  }
  for (let i = 0; i < count; i++) {
    const x = i % size,
      y = Math.floor(i / size)
    data[i * 4] = 128 + 516 * (field[index(x + 1, y)] - field[index(x - 1, y)])
    data[i * 4 + 1] = 128 + 516 * (field[index(x, y + 1)] - field[index(x, y - 1)])
    data[i * 4 + 2] = 128 + field[i] * 185
  }
  const texture = new DataTexture(new Uint8Array(data.buffer), size, size)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}
