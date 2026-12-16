import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/**
 * 9 Immersive Stadium Camera Presets + Smooth Transitions +
 * First-Person Walk Mode (ZQSD/WASD + Touch D-Pad) + Smooth Cinematic Auto-Tour!
 */
export function createCameraController(camera, domElement) {
  const controls = new OrbitControls(camera, domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minDistance = 2.0;
  controls.maxDistance = 260;

  const PRESETS = {
    kop_core: {
      label: 'Noyau du RCK | Mordelles Basse',
      pos: new THREE.Vector3(-64.5, 4.6, 2.2),
      target: new THREE.Vector3(-35.0, 2.5, 0.0),
    },
    capo: {
      label: 'Estrade du Capo | Face au Kop',
      pos: new THREE.Vector3(-58.8, 3.6, 0.6),
      target: new THREE.Vector3(-68.0, 4.8, 0.6),
    },
    pitch: {
      label: 'Pelouse | Face à la Mordelles',
      pos: new THREE.Vector3(-24.0, 2.4, 8.0),
      target: new THREE.Vector3(-66.0, 6.2, 0.0),
    },
    mordelles_high: {
      label: 'Tribune Mordelles Haute',
      pos: new THREE.Vector3(-79.0, 15.6, -12.0),
      target: new THREE.Vector3(0.0, 1.5, 0.0),
    },
    visitor: {
      label: 'Parcage Visiteurs | Ville de Rennes',
      pos: new THREE.Vector3(69.5, 9.8, 18.0),
      target: new THREE.Vector3(-55.0, 4.0, 0.0),
    },
    super_u: {
      label: 'Tribune Super U (Lorient)',
      pos: new THREE.Vector3(0.0, 15.8, -56.0),
      target: new THREE.Vector3(-25.0, 2.5, 6.0),
    },
    vilaine: {
      label: 'Tribune Vilaine',
      pos: new THREE.Vector3(0.0, 13.5, 54.0),
      target: new THREE.Vector3(-25.0, 3.5, -6.0),
    },
    aerial: {
      label: 'Caméra Aérienne Libre | Roazhon Park',
      pos: new THREE.Vector3(96.0, 62.0, 86.0),
      target: new THREE.Vector3(-8.0, 4.0, 0.0),
    },
    concourse: {
      label: 'Coursives & Vomitoire | Mordelles',
      pos: new THREE.Vector3(-76.5, 3.8, -16.5),
      target: new THREE.Vector3(-52.0, 3.2, -10.0),
    },
    entrance: {
      label: 'Entrée Extérieure & Parvis ROAZHON PARK',
      pos: new THREE.Vector3(-124.0, 9.5, -24.0),
      target: new THREE.Vector3(-82.0, 12.0, 0.0),
    },
  };

  let activePreset = 'kop_core';
  let transitionActive = false;
  let transTime = 0;
  const transDur = 1.15;
  const fromPos = new THREE.Vector3();
  const fromTarget = new THREE.Vector3();
  const toPos = new THREE.Vector3();
  const toTarget = new THREE.Vector3();

  let cinematicMode = false;
  let cinematicT = 0;

  let fpsMode = false;
  const keys = { fwd: false, back: false, left: false, right: false, up: false, down: false };
  let fpsYaw = 0;
  let fpsPitch = 0;
  let draggingFps = false;
  let lastPtrX = 0;
  let lastPtrY = 0;

  // Set initial camera immediately
  camera.position.copy(PRESETS.kop_core.pos);
  controls.target.copy(PRESETS.kop_core.target);
  controls.update();

  function goToPreset(id) {
    const p = PRESETS[id];
    if (!p) return null;
    activePreset = id;
    cinematicMode = false;
    if (fpsMode) setFpsMode(false);
    fromPos.copy(camera.position);
    fromTarget.copy(controls.target);
    toPos.copy(p.pos);
    toTarget.copy(p.target);
    transTime = 0;
    transitionActive = true;
    return p.label;
  }

  function setCinematicMode(enabled) {
    cinematicMode = enabled;
    if (enabled && fpsMode) setFpsMode(false);
    controls.enabled = !enabled && !fpsMode;
  }

  function setFpsMode(enabled) {
    fpsMode = enabled;
    if (enabled) {
      cinematicMode = false;
      transitionActive = false;
      controls.enabled = false;
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      fpsYaw = Math.atan2(-dir.x, -dir.z);
      fpsPitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.95, 0.95));
    } else {
      controls.enabled = true;
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      controls.target.copy(camera.position).addScaledVector(fwd, 18);
    }
  }

  function setMobileDir(dir, pressed) {
    if (dir in keys) keys[dir] = pressed;
  }

  // Keyboard bindings (AZERTY ZQSD + QWERTY WASD)
  window.addEventListener('keydown', (e) => {
    if (!fpsMode) return;
    const k = e.key.toLowerCase();
    if (k === 'w' || k === 'z' || k === 'arrowup') keys.fwd = true;
    if (k === 's' || k === 'arrowdown') keys.back = true;
    if (k === 'a' || k === 'q' || k === 'arrowleft') keys.left = true;
    if (k === 'd' || k === 'arrowright') keys.right = true;
    if (k === ' ') keys.up = true;
    if (k === 'shift') keys.down = true;
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'w' || k === 'z' || k === 'arrowup') keys.fwd = false;
    if (k === 's' || k === 'arrowdown') keys.back = false;
    if (k === 'a' || k === 'q' || k === 'arrowleft') keys.left = false;
    if (k === 'd' || k === 'arrowright') keys.right = false;
    if (k === ' ') keys.up = false;
    if (k === 'shift') keys.down = false;
  });

  // Drag-to-look in FPS mode (works cleanly on both mouse & mobile touch!)
  domElement.addEventListener('pointerdown', (e) => {
    if (!fpsMode) return;
    draggingFps = true;
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
  });
  window.addEventListener('pointermove', (e) => {
    if (!fpsMode || !draggingFps) return;
    const dx = e.clientX - lastPtrX;
    const dy = e.clientY - lastPtrY;
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
    fpsYaw -= dx * 0.0045;
    fpsPitch = THREE.MathUtils.clamp(fpsPitch - dy * 0.0045, -1.25, 1.25);
  });
  window.addEventListener('pointerup', () => {
    draggingFps = false;
  });

  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const moveFwd = new THREE.Vector3();
  const moveRight = new THREE.Vector3();

  function updateCameras(dt) {
    if (transitionActive) {
      transTime += dt;
      const u = Math.min(1, transTime / transDur);
      const ease = u * u * (3 - 2 * u);
      camera.position.lerpVectors(fromPos, toPos, ease);
      controls.target.lerpVectors(fromTarget, toTarget, ease);
      controls.update();
      if (u >= 1) transitionActive = false;
      return;
    }

    if (cinematicMode) {
      cinematicT += dt * 0.16;
      const phase = cinematicT % 3;
      if (phase < 1) {
        // Dramatic Kop & Pitch sweeping crane
        const u = phase;
        const ang = -0.6 + u * 1.2;
        camera.position.set(-28 + Math.cos(ang) * 14, 4.5 + Math.sin(u * Math.PI) * 8, Math.sin(ang) * 26);
        camera.lookAt(-64, 5.0, 0);
      } else if (phase < 2) {
        // High bowl orbit revealing all 4 stands
        const u = phase - 1;
        const ang = u * Math.PI * 1.1;
        camera.position.set(Math.cos(ang) * 85, 34 + Math.sin(u * Math.PI) * 18, Math.sin(ang) * 75);
        camera.lookAt(-12, 4.0, 0);
      } else {
        // Low heroic pitch sweep toward Mordelles Kop
        const u = phase - 2;
        camera.position.set(15 - u * 45, 2.6 + u * 2.5, -18 + u * 36);
        camera.lookAt(-64, 5.5, 0);
      }
      return;
    }

    if (fpsMode) {
      euler.set(fpsPitch, fpsYaw, 0);
      camera.quaternion.setFromEuler(euler);
      const speed = 13.5 * dt;
      camera.getWorldDirection(moveFwd);
      moveRight.crossVectors(moveFwd, camera.up).normalize();
      if (keys.fwd) camera.position.addScaledVector(moveFwd, speed);
      if (keys.back) camera.position.addScaledVector(moveFwd, -speed);
      if (keys.right) camera.position.addScaledVector(moveRight, speed);
      if (keys.left) camera.position.addScaledVector(moveRight, -speed);
      if (keys.up) camera.position.y += speed * 0.7;
      if (keys.down) camera.position.y -= speed * 0.7;
      // Clean FPS boundary & floor collision clamping (prevents falling under pitch or clipping out of world!)
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -145, 135);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, -110, 110);
      const minFloorY = (Math.abs(camera.position.x) < 57 && Math.abs(camera.position.z) < 38) ? 1.75 : 1.65;
      camera.position.y = THREE.MathUtils.clamp(camera.position.y, minFloorY, 95);
      return;
    }

    controls.update();
  }

  return {
    PRESETS,
    goToPreset,
    setCinematicMode,
    setFpsMode,
    setMobileDir,
    isCinematic: () => cinematicMode,
    isFps: () => fpsMode,
    getActivePreset: () => activePreset,
    updateCameras,
  };
}
