import * as THREE from 'three';
import { createStadiumScene } from './scene.js?v=7';
import { loadRoazhonParkStadium } from './stadium.js?v=7';
import { createRCKAndVisitorCrowds } from './crowd.js?v=7';
import { createKopFlagsAndTifo } from './flags.js?v=7';
import { createStadiumEffects } from './effects.js?v=7';
import { createSpatialAudioEngine } from './audio.js?v=7';
import { createCameraController } from './cameras.js?v=7';
import { initUI } from './ui.js?v=7';

async function bootstrap() {
  const container = document.getElementById('canvas-container');
  const loaderScreen = document.getElementById('loading-screen');
  const loaderBar = document.getElementById('loader-bar');
  const loaderStatus = document.getElementById('loader-status');
  const loaderPct = document.getElementById('loader-pct');

  const setLoadProgress = (ratio, text) => {
    const pct = Math.min(100, Math.round(ratio * 100));
    loaderBar.style.width = `${pct}%`;
    loaderPct.textContent = `${pct}%`;
    if (text) loaderStatus.textContent = text;
  };

  setLoadProgress(0.04, 'Initialisation du moteur WebGL V2...');
  const sceneRig = createStadiumScene(container);
  const { renderer, scene, camera } = sceneRig;

  const stadium = await loadRoazhonParkStadium(scene, (r, label) => {
    setLoadProgress(0.06 + r * 0.68, `Chargement : ${label}...`);
  });
  renderer.shadowMap.needsUpdate = true;

  setLoadProgress(0.78, 'Déploiement des supporters 3D Blender (Kop & Parcage)...');
  const crowds = await createRCKAndVisitorCrowds(scene, sceneRig.isMobile);

  setLoadProgress(0.88, 'Installation des drapeaux RCK XXL et projecteurs DMX...');
  const flags = await createKopFlagsAndTifo(scene);
  const effects = await createStadiumEffects(scene, sceneRig.isMobile);
  const audio = createSpatialAudioEngine();
  const cameras = createCameraController(camera, renderer.domElement);

  // 100% Independent V2 Atmosphere State
  const state = {
    timeOfDay: 'night',
    kop: {
      autoMode: false,
      animation: 'clap_overhead',
      density: 0.85,
      speed: 1.0,
      clapFreq: 1.0,
      sync: 1.0,
      participation: 0.92,
      intensity: 1.0,
    },
    visitor: {
      enabled: true,
      animation: 'scarves',
      density: 0.65,
      speed: 1.0,
      clapFreq: 1.0,
      sync: 0.78,
      participation: 0.88,
      intensity: 1.0,
    },
    flags: {
      enabled: true,
      animation: 'figure8',
      speed: 1.0,
      amplitude: 1.0,
      wind: 0.55,
      size: 1.0,
      count: 22,
      motifs: {
        '35ans': true,
        blason: true,
        bzh: true,
        checker: true,
        kop: true,
        srfc: true,
      },
    },
    smoke: {
      enabled: false,
      zone: 'core',
      color: 'red_white',
      quantity: 0.65,
      density: 0.55,
      intensity: 0.75,
      duration: 1.0,
      windDir: 25,
    },
    torches: false,
    confetti: false,
    lightshow: {
      enabled: false,
      fireworks: false,
      sequence: 'opening',
      color: 'red_white',
      speed: 1.0,
      intensity: 0.75,
      audioSync: true,
      reduceFlash: false,
    },
  };

  const ui = initUI({ state, audio, cameras, sceneRig, stadium, crowds, flags, effects });
  setLoadProgress(1.0, 'Roazhon Park V2 prêt !');
  setTimeout(() => loaderScreen.classList.add('fade-out'), 350);

  // Optional Kop Auto-Mode (cycles ONLY Kop animations when enabled, never touches flags/audio/smoke!)
  const AUTO_ANIMS = ['clap_overhead', 'jump_arms_linked', 'jump', 'scarves', 'arms_sway', 'clap_chest', 'wave_front_back'];
  let autoIdx = 0;
  let autoTimer = 0;

  const clock = new THREE.Clock();
  let fpsFrames = 0;
  let fpsAccum = 0;
  let currentFps = 60;

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const elapsed = clock.elapsedTime;

    if (state.kop.autoMode) {
      autoTimer += dt;
      if (autoTimer >= 9.0) {
        autoTimer = 0;
        autoIdx = (autoIdx + 1) % AUTO_ANIMS.length;
        state.kop.animation = AUTO_ANIMS[autoIdx];
        ui.syncAllControls();
      }
    }

    cameras.updateCameras(dt);
    const audioData = audio.updateAudio(camera, dt);
    sceneRig.updateEnvironment(dt, elapsed);
    stadium.updateStadium(dt, elapsed, audioData.beat);
    crowds.updateCrowds(dt, elapsed, state, audioData);
    flags.updateFlags(dt, elapsed, state);
    effects.updateEffects(dt, elapsed, state, audioData);

    renderer.render(scene, camera);

    fpsFrames++;
    fpsAccum += dt;
    if (fpsAccum >= 0.25) {
      currentFps = fpsFrames / fpsAccum;
      fpsFrames = 0;
      fpsAccum = 0;
      ui.updateHud(currentFps, audioData.bands);
    }
  }

  animate();
}

bootstrap().catch((err) => {
  console.error('Roazhon Park V2 bootstrap error:', err);
  const st = document.getElementById('loader-status');
  if (st) st.textContent = `Erreur : ${err.message}`;
});
