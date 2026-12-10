import * as THREE from "three";
import { PALETTE, createToonGradient } from "./palette.js";
import { getShotAtTime } from "../config/shots.js";

function addOutline(mesh, threshold = 22) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, threshold);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: PALETTE.outline }),
  );
  mesh.add(line);
  return line;
}

function seededRandom(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function createBridgeScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.sky);
  scene.fog = new THREE.Fog(PALETTE.fog, 28, 75);

  const gradientMap = createToonGradient();
  const toon = (color, opts = {}) =>
    new THREE.MeshToonMaterial({ color, gradientMap, ...opts });

  // Lighting: directional sun + hemisphere fill
  const hemi = new THREE.HemisphereLight(0xffffff, 0x475569, 0.9);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfffbeb, 2.2);
  sun.position.set(14, 22, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -22;
  sun.shadow.camera.right = 22;
  sun.shadow.camera.top = 18;
  sun.shadow.camera.bottom = -18;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 65;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  // River Thames
  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    toon(PALETTE.thames),
  );
  river.rotation.x = -Math.PI / 2;
  river.position.y = -2.2;
  river.receiveShadow = true;
  scene.add(river);

  // Stylized London Skyline (St. Paul's dome + Tate Modern chimney for scale)
  const skyline = new THREE.Group();
  const northBank = new THREE.Mesh(
    new THREE.BoxGeometry(80, 2.4, 16),
    toon(PALETTE.citySlate),
  );
  northBank.position.set(0, -1.1, -24);
  skyline.add(northBank);

  const stPaulsBase = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.8, 3.2, 16),
    toon(PALETTE.cityLight),
  );
  stPaulsBase.position.set(-6, 1.6, -24);
  addOutline(stPaulsBase);
  skyline.add(stPaulsBase);

  const stPaulsDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.5, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    toon(PALETTE.cityLight),
  );
  stPaulsDome.position.set(-6, 3.2, -24);
  skyline.add(stPaulsDome);

  const tateBlock = new THREE.Mesh(
    new THREE.BoxGeometry(9, 3.2, 4),
    toon(PALETTE.citySlate),
  );
  tateBlock.position.set(8, 0.5, 24);
  addOutline(tateBlock);
  skyline.add(tateBlock);

  const tateChimney = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 6.2, 1.1),
    toon(PALETTE.cityLight),
  );
  tateChimney.position.set(8, 2.2, 24);
  addOutline(tateChimney);
  skyline.add(tateChimney);

  scene.add(skyline);

  // Fixed Y-Shaped River Piers
  const piers = new THREE.Group();
  const pierMat = toon(PALETTE.pierConcrete);
  for (const zPos of [-7.5, 7.5]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.2, 1.2), pierMat);
    base.position.set(0, -0.9, zPos);
    base.castShadow = true;
    base.receiveShadow = true;
    addOutline(base);
    piers.add(base);

    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.6, 0.7), pierMat);
      arm.position.set(side * 0.9, 0.9, zPos);
      arm.rotation.z = -side * 0.45;
      arm.castShadow = true;
      addOutline(arm);
      piers.add(arm);
    }
  }
  scene.add(piers);

  // Dynamic Bridge Deck Group (sways laterally along X)
  const deckGroup = new THREE.Group();
  scene.add(deckGroup);

  const deckMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.28, 34),
    toon(PALETTE.deckSteel),
  );
  deckMesh.position.y = 1.2;
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  addOutline(deckMesh);
  deckGroup.add(deckMesh);

  // Side edge beams + handrails
  const edgeMat = toon(PALETTE.deckEdge);
  for (const side of [-1, 1]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 34), edgeMat);
    beam.position.set(side * 1.32, 1.22, 0);
    addOutline(beam);
    deckGroup.add(beam);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 34), edgeMat);
    rail.position.set(side * 1.26, 1.85, 0);
    deckGroup.add(rail);
  }

  // Lateral catenary suspension cables
  const cableMat = new THREE.MeshBasicMaterial({ color: PALETTE.cableSteel });
  for (const side of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 32; i++) {
      const t = i / 32;
      const z = -16.5 + t * 33;
      const sag = Math.cos((z / 16.5) * Math.PI * 1.5) * 0.45 + 1.15;
      pts.push(new THREE.Vector3(side * 1.55, sag, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.045, 6, false), cableMat);
    deckGroup.add(cable);
  }

  // Under-deck Viscous & Tuned-Mass Dampers (revealed in Beat 6+)
  const damperGroup = new THREE.Group();
  damperGroup.visible = false;
  deckGroup.add(damperGroup);

  const damperCylMat = toon(PALETTE.damperGreen);
  const damperBraceMat = toon(PALETTE.crowdSync);
  const damperPistons = [];

  for (let i = -3; i <= 3; i++) {
    const z = i * 3.6;
    const housing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 1.1, 12),
      damperCylMat,
    );
    housing.rotation.z = Math.PI / 2;
    housing.position.set(0, 0.85, z);
    addOutline(housing);
    damperGroup.add(housing);

    const piston = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 0.9, 10),
      damperBraceMat,
    );
    piston.rotation.z = Math.PI / 2;
    piston.position.set(0.35, 0.85, z);
    addOutline(piston);
    damperGroup.add(piston);
    damperPistons.push(piston);
  }

  // Force / Resonance Concentric Rings (cyan & red)
  const forceGroup = new THREE.Group();
  deckGroup.add(forceGroup);

  const ringGeom = new THREE.RingGeometry(0.9, 1.05, 32);
  const rings = [];
  for (let i = 0; i < 4; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: PALETTE.forceCyan,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
    });
    const ring = new THREE.Mesh(ringGeom, mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 1.42, (i - 1.5) * 4.5);
    forceGroup.add(ring);
    rings.push(ring);
  }

  // Crowd Pedestrians (grouped for independent lateral stance & phase-locking)
  const crowdGroup = new THREE.Group();
  deckGroup.add(crowdGroup);

  const maxCrowd = 220;
  const bodyGeom = new THREE.CapsuleGeometry(0.11, 0.32, 4, 8);
  const headGeom = new THREE.SphereGeometry(0.09, 8, 8);
  const people = [];

  for (let i = 0; i < maxCrowd; i++) {
    const pGroup = new THREE.Group();
    const bodyMat = toon(PALETTE.crowdNeutral);
    const body = new THREE.Mesh(bodyGeom, bodyMat);
    body.position.y = 0.34;
    body.castShadow = true;

    const head = new THREE.Mesh(headGeom, toon(0xfef3c7));
    head.position.y = 0.66;
    head.castShadow = true;

    pGroup.add(body, head);
    crowdGroup.add(pGroup);

    people.push({
      group: pGroup,
      bodyMat,
      laneX: (seededRandom(i * 3 + 1) - 0.5) * 1.9,
      baseZ: (seededRandom(i * 3 + 2) - 0.5) * 30,
      phase: seededRandom(i * 3 + 3) * Math.PI * 2,
      speed: 0.9 + seededRandom(i * 7) * 0.45,
      dir: i % 2 === 0 ? 1 : -1,
    });
  }

  const swayFrequency = 0.9 * Math.PI * 2; // ~0.9 Hz lateral mode
  const neutralColor = new THREE.Color(PALETTE.crowdNeutral);
  const syncColor = new THREE.Color(PALETTE.crowdSync);
  const dangerColor = new THREE.Color(PALETTE.warningRed);

  function update(t) {
    const shot = getShotAtTime(t);
    const { crowdCount, swayAmplitude, syncRatio, dampersVisible, damperActive, showForces } =
      shot.sim;

    // Lateral deck sway (smoothly evaluated as pure function of time t)
    const deckSway = Math.sin(t * swayFrequency) * swayAmplitude;
    deckGroup.position.x = deckSway;
    deckGroup.rotation.z = -deckSway * 0.04;

    // Damper cutaway visibility & piston counter-motion
    damperGroup.visible = dampersVisible;
    if (dampersVisible) {
      for (let i = 0; i < damperPistons.length; i++) {
        const piston = damperPistons[i];
        piston.position.x = damperActive ? -deckSway * 1.6 : 0.35;
      }
    }

    // Force / resonance rings
    forceGroup.visible = showForces;
    if (showForces) {
      for (let i = 0; i < rings.length; i++) {
        const pulse = (t * 1.4 + i * 0.25) % 1;
        const ring = rings[i];
        ring.scale.setScalar(0.6 + pulse * 1.6);
        ring.material.opacity = (1 - pulse) * 0.75;
        ring.material.color.setHex(
          damperActive ? PALETTE.damperGreen : syncRatio > 0.6 ? PALETTE.warningRed : PALETTE.forceCyan,
        );
      }
    }

    // Crowd motion: blend individual random phases into locked lateral sway
    const lockedPhase = t * swayFrequency;
    for (let i = 0; i < people.length; i++) {
      const p = people[i];
      p.group.visible = i < crowdCount;
      if (!p.group.visible) continue;

      const zOffset = ((p.baseZ + p.dir * p.speed * t + 16) % 32) - 16;
      const individualStep = Math.sin(t * 5.6 + p.phase);
      const syncedStep = Math.sin(lockedPhase);
      const blendedStep = THREE.MathUtils.lerp(individualStep, syncedStep, syncRatio);

      // Feet widen & lateral waddle increases as syncRatio grows
      const waddleAmp = 0.04 + syncRatio * 0.14;
      p.group.position.set(p.laneX + blendedStep * waddleAmp, 1.34 + Math.abs(blendedStep) * 0.04, zOffset);
      p.group.rotation.z = -blendedStep * (0.04 + syncRatio * 0.16);

      // Color-code synchronized walkers from neutral blue -> yellow -> red
      if (syncRatio > 0.7) {
        p.bodyMat.color.copy(syncColor).lerp(dangerColor, (syncRatio - 0.7) / 0.3);
      } else {
        p.bodyMat.color.copy(neutralColor).lerp(syncColor, syncRatio / 0.7);
      }
    }
  }

  return { scene, update };
}
