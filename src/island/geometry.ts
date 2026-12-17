import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'

// Parametric surfaces share one draw call per material. The two coordinates
// in uv are also used as flex and flutter weights on untextured foliage.
export class Surfaces {
  private points: number[] = []
  private colors: number[] = []
  private uv: number[] = []
  private faces: number[] = []

  vertex(point: Vector3, tint: Color, u = 0, v = 0) {
    this.points.push(point.x, point.y, point.z)
    this.colors.push(tint.r, tint.g, tint.b)
    this.uv.push(u, v)
  }

  patch(cols: number, rows: number, sample: (u: number, v: number) => void) {
    const start = this.points.length / 3
    for (let y = 0; y <= rows; ++y) {
      for (let x = 0; x <= cols; ++x) {
        sample(x / cols, y / rows)
        if (x === cols || y === rows) continue
        const a = start + x + y * (cols + 1)
        const b = a + cols + 1
        this.faces.push(a, b, a + 1, a + 1, b, b + 1)
      }
    }
  }

  build() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.points, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    geometry.setAttribute('uv', new Float32BufferAttribute(this.uv, 2))
    geometry.setIndex(this.faces)
    geometry.computeVertexNormals()
    return geometry
  }
}

export const TAU = 2 * Math.PI
export const UP = new Vector3(0, 1, 0)

export function direction(angle: number) {
  return new Vector3(Math.cos(angle), 0, Math.sin(angle))
}

export function oval(batch: Surfaces, center: Vector3, size: Vector3, tint: Color, segments = 10) {
  batch.patch(segments, 7, (u, v) => {
    const a = (v - 0.5) * Math.PI
    const p = direction(TAU * u).multiplyScalar(Math.cos(a))
    p.y = Math.sin(a)
    batch.vertex(p.multiply(size).add(center), tint, u, v)
  })
}
