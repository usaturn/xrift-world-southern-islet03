import { Vector3 } from 'three'
import { height } from './island/terrain.ts'

export const SUN = new Vector3(-0.77, 1.12, 0.48).normalize()
export const SPAWN: [number, number, number] = [8.03, height(8.03, 9.36) + 0.08, 9.36]
