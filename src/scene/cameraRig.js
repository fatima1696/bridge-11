import * as THREE from "three";
import { getShotAtTime } from "../config/shots.js";

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function createCameraRig(aspect) {
  const camera = new THREE.PerspectiveCamera(46, aspect, 0.1, 150);
  const startPos = new THREE.Vector3();
  const endPos = new THREE.Vector3();
  const startTarget = new THREE.Vector3();
  const endTarget = new THREE.Vector3();
  const currentTarget = new THREE.Vector3();

  function update(t) {
    const shot = getShotAtTime(t);
    const progress = smoothstep(shot.start, shot.end, t);

    startPos.fromArray(shot.camera.startPos);
    endPos.fromArray(shot.camera.endPos);
    camera.position.lerpVectors(startPos, endPos, progress);

    startTarget.fromArray(shot.camera.startTarget);
    endTarget.fromArray(shot.camera.endTarget);
    currentTarget.lerpVectors(startTarget, endTarget, progress);
    camera.lookAt(currentTarget);

    if (camera.fov !== shot.camera.fov) {
      camera.fov = shot.camera.fov;
      camera.updateProjectionMatrix();
    }
  }

  return { camera, update };
}
