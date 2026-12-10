import * as THREE from "three";
import "./ui/styles.css";
import { VIDEO_CONFIG } from "./config/shots.js";
import { createBridgeScene } from "./scene/bridgeScene.js";
import { createCameraRig } from "./scene/cameraRig.js";
import { createOverlay } from "./ui/overlay.js";

const params = new URLSearchParams(window.location.search);
const isRenderMode = params.get("render") === "1";
if (isRenderMode) {
  document.body.classList.add("render-mode");
}

const stageEl = document.getElementById("stage");
const canvas = document.getElementById("scene-canvas");

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: isRenderMode,
});
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const { scene, update: updateScene } = createBridgeScene();
const { camera, update: updateCamera } = createCameraRig(
  VIDEO_CONFIG.width / VIDEO_CONFIG.height,
);
const overlay = createOverlay();

function resize() {
  const width = isRenderMode ? VIDEO_CONFIG.width : stageEl.clientWidth;
  const height = isRenderMode ? VIDEO_CONFIG.height : stageEl.clientHeight;
  renderer.setPixelRatio(isRenderMode ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

resize();
window.addEventListener("resize", resize);

let currentTime = 0;
let isPlaying = !isRenderMode;

function renderAt(t) {
  currentTime = Math.max(0, Math.min(VIDEO_CONFIG.duration, t));
  updateScene(currentTime);
  updateCamera(currentTime);
  overlay.update(currentTime);
  renderer.render(scene, camera);
}

// Deterministic timeline API for headless Playwright frame capture
window.__VIDEO_TIMELINE__ = {
  duration: VIDEO_CONFIG.duration,
  fps: VIDEO_CONFIG.fps,
  seek(t) {
    isPlaying = false;
    renderAt(t);
  },
};

const playBtn = document.getElementById("play-toggle");
const scrubber = document.getElementById("timeline-scrubber");

if (playBtn) {
  playBtn.addEventListener("click", () => {
    isPlaying = !isPlaying;
    playBtn.textContent = isPlaying ? "Pause" : "Play";
  });
}

if (scrubber) {
  scrubber.addEventListener("input", (e) => {
    isPlaying = false;
    if (playBtn) playBtn.textContent = "Play";
    renderAt(parseFloat(e.target.value));
  });
}

const timer = new THREE.Timer();
timer.connect(document);

if (isRenderMode) {
  renderAt(0);
} else {
  renderer.setAnimationLoop(() => {
    timer.update();
    if (isPlaying) {
      currentTime = (currentTime + timer.getDelta()) % VIDEO_CONFIG.duration;
    }
    renderAt(currentTime);
  });
}
