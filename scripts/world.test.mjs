import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Mesh, Raycaster, Vector3 } from 'three'
import { SPAWN } from '../src/constants.ts'
import { height, makeTerrain } from '../src/island/terrain.ts'

test('XRift から配布用のエントリーを通じてワールドを読み込める', async () => {
  const remote = await import('../dist/remoteEntry.js')
  const loadWorld = await remote.get('./World')
  assert.equal(typeof loadWorld().World, 'function')
})

test('スポーン地点の足元が海面より高く、地面に埋まらない', () => {
  const ground = new Mesh(makeTerrain(false))
  const origin = new Vector3(...SPAWN)
  const down = new Raycaster(origin, new Vector3(0, -1, 0))
  const landing = down.intersectObject(ground)[0]
  assert.ok(landing && landing.point.y > 0 && landing.distance < 0.25)
})

test('島を一周しても潮間帯で水深計算の海底と歩行面がずれない', () => {
  const beach = new Mesh(makeTerrain(false))
  const bed = new Mesh(makeTerrain(true))
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  for (let i = 0; i < 32; i++) {
    const angle = (i * Math.PI) / 16
    const x = Math.cos(angle),
      z = Math.sin(angle)
    let inner = 0,
      outer = 25
    for (let n = 0; n < 14; ++n) {
      const r = (inner + outer) / 2
      if (height(r * x, r * z) > 0) inner = r
      else outer = r
    }
    ray.ray.origin.set(inner * x, 5, inner * z)
    const sand = ray.intersectObject(beach)[0].point
    const bottom = ray.intersectObject(bed)[0].point
    assert.ok(Math.abs(sand.y) < 0.025)
    assert.ok(sand.distanceTo(bottom) < 0.001)
  }
})
