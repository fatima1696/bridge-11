import * as THREE from "three";

export const PALETTE = {
  sky: 0xdbeafe,
  fog: 0xcbd5e1,
  thames: 0x334155,
  citySlate: 0x64748b,
  cityLight: 0x94a3b8,
  deckSteel: 0xe2e8f0,
  deckEdge: 0x1e293b,
  pierConcrete: 0x475569,
  cableSteel: 0x0f172a,
  crowdNeutral: 0x60a5fa,
  crowdSync: 0xfacc15,
  warningRed: 0xef4444,
  warningOrange: 0xf97316,
  damperGreen: 0x22c55e,
  forceCyan: 0x38bdf8,
  outline: 0x0f172a,
};

export function createToonGradient() {
  const steps = new Uint8Array([85, 165, 255]);
  const map = new THREE.DataTexture(steps, 3, 1, THREE.RedFormat);
  map.minFilter = THREE.NearestFilter;
  map.magFilter = THREE.NearestFilter;
  map.generateMipmaps = false;
  map.needsUpdate = true;
  return map;
}
