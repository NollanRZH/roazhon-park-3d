import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * V2 Stadium Atmosphere VFX & European Opening-Ceremony DMX Light Show:
 * - Progressive volumetric Smoke with full customization (zone, count, color, glow intensity,
 *   duration, smoke density, wind direction)
 * - Supporter Torches with flickering flare + rising ember sparks
 * - Confetti Cannon
 * - 26 real Blender 3D DMX Moving-Head Projectors (dmx_projector.glb) mounted on exact roof lips
 *   with soft-edge slender volumetric beam shaders, 4 choreographed sequences, optional audio sync,
 *   anti-flicker reduced-flash option, and Virtual Stadium Fireworks with particle bursts & smoke!
 */
export async function createStadiumEffects(scene, isMobile) {
  const fxGroup = new THREE.Group();
  fxGroup.name = 'Stadium_V2_VFX_And_DMX';
  scene.add(fxGroup);

  // Soft radial cloud texture for smoke & sparks
  const smokeCanvas = document.createElement('canvas');
  smokeCanvas.width = 128;
  smokeCanvas.height = 128;
  const sctx = smokeCanvas.getContext('2d');
  const sGrad = sctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  sGrad.addColorStop(0, 'rgba(255,255,255,0.82)');
  sGrad.addColorStop(0.45, 'rgba(255,255,255,0.36)');
  sGrad.addColorStop(1, 'rgba(255,255,255,0)');
  sctx.fillStyle = sGrad;
  sctx.fillRect(0, 0, 128, 128);
  const smokeTex = new THREE.CanvasTexture(smokeCanvas);

  // =========================================================================
  // 1) PROGRESSIVE CUSTOMIZABLE SMOKE SYSTEM
  // =========================================================================
  const SMOKE_POOL = isMobile ? 110 : 220;
  const allSmokeZones = {
    core: [
      new THREE.Vector3(-62.6, 2.5, -8),
      new THREE.Vector3(-63.2, 2.9, -2),
      new THREE.Vector3(-63.2, 2.9,  3),
      new THREE.Vector3(-62.6, 2.5,  9),
      new THREE.Vector3(-66.5, 4.9, -4),
      new THREE.Vector3(-66.5, 4.9,  5),
    ],
    wings: [
      new THREE.Vector3(-62.8, 2.6, -24),
      new THREE.Vector3(-64.5, 3.6, -18),
      new THREE.Vector3(-64.5, 3.6,  18),
      new THREE.Vector3(-62.8, 2.6,  24),
    ],
    all: [
      new THREE.Vector3(-62.6, 2.5, -22),
      new THREE.Vector3(-62.8, 2.6, -12),
      new THREE.Vector3(-63.2, 2.9,  -3),
      new THREE.Vector3(-63.2, 2.9,   4),
      new THREE.Vector3(-62.8, 2.6,  13),
      new THREE.Vector3(-62.6, 2.5,  22),
      new THREE.Vector3(-67.0, 5.2,  -7),
      new THREE.Vector3(-67.0, 5.2,   8),
    ],
  };

  const smokeSprites = [];
  for (let i = 0; i < SMOKE_POOL; i++) {
    const mat = new THREE.SpriteMaterial({
      map: smokeTex,
      color: 0xe61028,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.visible = false;
    fxGroup.add(sp);
    smokeSprites.push({
      sprite: sp,
      origin: new THREE.Vector3(-63, 3, 0),
      age: Math.random() * 5.0,
      life: 3.8 + Math.random() * 2.4,
      rise: 1.3 + Math.random() * 1.1,
      spreadX: (Math.random() - 0.5) * 0.8,
      spreadZ: (Math.random() - 0.5) * 0.8,
    });
  }

  // Dynamic crimson PointLights illuminating surrounding supporters during Smoke & Craquages!
  const kopGlowLights = [];
  for (const [gx, gy, gz] of [
    [-62.8, 4.2, -20],
    [-63.2, 4.4, -10],
    [-63.5, 4.6,   0],
    [-63.2, 4.4,  10],
    [-62.8, 4.2,  20],
  ]) {
    const pl = new THREE.PointLight(0xff1228, 0, 36, 1.45);
    pl.position.set(gx, gy, gz);
    fxGroup.add(pl);
    kopGlowLights.push(pl);
  }

  // =========================================================================
  // 2) ULTRA-REALISTIC PYRO / CRAQUAGE TORCHES (White-Hot Core + Red Halo + Pyro Smoke + Sparks!)
  // =========================================================================
  // Crisp star-flare texture for the incandescent magnesium core of real ultra flares
  const flareCanvas = document.createElement('canvas');
  flareCanvas.width = 128;
  flareCanvas.height = 128;
  const fctx = flareCanvas.getContext('2d');
  const fGrad = fctx.createRadialGradient(64, 64, 1, 64, 64, 60);
  fGrad.addColorStop(0.0, 'rgba(255,255,245,1.0)');
  fGrad.addColorStop(0.18, 'rgba(255,220,180,0.95)');
  fGrad.addColorStop(0.45, 'rgba(255,30,50,0.55)');
  fGrad.addColorStop(1.0, 'rgba(255,0,20,0.0)');
  fctx.fillStyle = fGrad;
  fctx.fillRect(0, 0, 128, 128);
  // Subtle horizontal & vertical star rays
  fctx.strokeStyle = 'rgba(255,245,220,0.85)';
  fctx.lineWidth = 3;
  fctx.beginPath(); fctx.moveTo(14, 64); fctx.lineTo(114, 64); fctx.stroke();
  fctx.beginPath(); fctx.moveTo(64, 18); fctx.lineTo(64, 110); fctx.stroke();
  const flareTex = new THREE.CanvasTexture(flareCanvas);

  // 18 Realistic Craquage Flare Positions across Mordelles Basse (front rail, RCK core & mid-rows!)
  const torchPositions = [
    [-61.5, 3.0, -24.0], [-61.8, 3.1, -18.5], [-62.0, 3.2, -13.0], [-62.2, 3.3, -7.8],
    [-62.4, 3.4,  -3.2], [-62.4, 3.4,   3.5], [-62.2, 3.3,   8.2], [-62.0, 3.2, 13.5],
    [-61.8, 3.1,  19.0], [-61.5, 3.0,  24.5],
    [-65.4, 5.2, -16.0], [-65.8, 5.4,  -9.5], [-66.2, 5.6,  -2.5], [-66.2, 5.6,  3.5],
    [-65.8, 5.4,  10.0], [-65.4, 5.2,  16.5],
    [-69.0, 7.2,  -6.0], [-69.0, 7.2,   6.5],
  ];

  const torchNodes = [];
  const pyroSmokePool = [];
  const PYRO_SMOKE_PER_TORCH = isMobile ? 3 : 6;

  for (let i = 0; i < torchPositions.length; i++) {
    const tp = torchPositions[i];
    // 1) White-hot incandescent star core
    const core = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: flareTex,
        color: 0xffffff,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 1.0,
        depthWrite: false,
      })
    );
    core.position.set(tp[0], tp[1], tp[2]);
    core.visible = false;
    fxGroup.add(core);

    // 2) Vivid crimson atmospheric bloom halo around the flare
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: smokeTex,
        color: 0xff162e,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      })
    );
    halo.position.set(tp[0], tp[1], tp[2]);
    halo.visible = false;
    fxGroup.add(halo);

    // 3) Dedicated luminous red-tinted pyro smoke rising directly from this flare tip!
    for (let s = 0; s < PYRO_SMOKE_PER_TORCH; s++) {
      const pSm = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: smokeTex,
          color: 0xff3b4d,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      );
      pSm.visible = false;
      fxGroup.add(pSm);
      pyroSmokePool.push({
        sprite: pSm,
        ox: tp[0], oy: tp[1] + 0.15, oz: tp[2],
        age: (s / PYRO_SMOKE_PER_TORCH) * 2.8 + Math.random() * 0.4,
        life: 2.2 + Math.random() * 1.1,
        rise: 2.0 + Math.random() * 1.1,
      });
    }

    torchNodes.push({ core, halo, pos: tp, phase: i * 1.37 });
  }

  // 4) Incandescent Pyro Spark Shower (spraying golden/red embers from every active torch!)
  const SPARK_COUNT = isMobile ? 120 : 260;
  const sparkGeo = new THREE.BufferGeometry();
  const sparkPos = new Float32Array(SPARK_COUNT * 3);
  const sparkCol = new Float32Array(SPARK_COUNT * 3);
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
  const sparkPoints = new THREE.Points(
    sparkGeo,
    new THREE.PointsMaterial({
      size: 0.34,
      map: flareTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  sparkPoints.frustumCulled = false;
  sparkPoints.visible = false;
  fxGroup.add(sparkPoints);

  const sparks = [];
  for (let i = 0; i < SPARK_COUNT; i++) {
    const tp = torchPositions[i % torchPositions.length];
    sparks.push({
      ox: tp[0], oy: tp[1], oz: tp[2],
      x: tp[0], y: tp[1], z: tp[2],
      vx: (Math.random() - 0.5) * 2.4,
      vy: 1.8 + Math.random() * 2.8,
      vz: (Math.random() - 0.5) * 2.4,
      age: Math.random() * 0.9,
      life: 0.45 + Math.random() * 0.55,
    });
  }

  // =========================================================================
  // 3) CONFETTI CANNON
  // =========================================================================
  const CONFETTI_COUNT = isMobile ? 160 : 320;
  const confGeo = new THREE.PlaneGeometry(0.24, 0.16);
  const confMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const confMesh = new THREE.InstancedMesh(confGeo, confMat, CONFETTI_COUNT);
  confMesh.frustumCulled = false;
  confMesh.visible = false;
  const confColors = [new THREE.Color(0xe1001a), new THREE.Color(0xffffff), new THREE.Color(0x16161c)];
  const confData = [];
  for (let i = 0; i < CONFETTI_COUNT; i++) {
    confMesh.setColorAt(i, confColors[i % 3]);
    confData.push({
      x: -60 - Math.random() * 14,
      y: 6 + Math.random() * 14,
      z: (Math.random() - 0.5) * 44,
      vy: 1.5 + Math.random() * 1.4,
      phase: Math.random() * 6.28,
    });
  }
  if (confMesh.instanceColor) confMesh.instanceColor.needsUpdate = true;
  fxGroup.add(confMesh);

  // =========================================================================
  // 4) EUROPEAN STADIUM DMX LIGHT SHOW (26 Real Blender 3D Moving-Head Projectors!)
  // =========================================================================
  const dmxGroup = new THREE.Group();
  dmxGroup.visible = false;
  fxGroup.add(dmxGroup);

  const gltfLoader = new GLTFLoader();
  let dmxProto = null;
  try {
    const gltf = await new Promise((res, rej) =>
      gltfLoader.load('./assets/models/dmx_projector.glb', res, undefined, rej)
    );
    dmxProto = gltf.scene;
  } catch (e) {
    console.warn('DMX projector GLB fallback:', e);
  }

  // Soft-edge volumetric beam shader (slender, semi-transparent, fades gracefully along length & edges!)
  const beamVS = `
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vViewDir;
    void main() {
      vUv = uv;
      vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
      vNormal = normalize(normalMatrix * normal);
      vViewDir = normalize(-mvPos.xyz);
      gl_Position = projectionMatrix * mvPos;
    }
  `;
  const beamFS = `
    uniform vec3 uColor;
    uniform float uOpacity;
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vViewDir;
    void main() {
      // Soft cylindrical edge falloff + longitudinal fade toward floor
      float edge = pow(abs(dot(vNormal, vViewDir)), 1.45);
      float lengthFade = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
      float alpha = edge * lengthFade * uOpacity;
      gl_FragColor = vec4(uColor, alpha);
    }
  `;

  const bowlConeGeo = new THREE.CylinderGeometry(0.18, 2.3, 62, 14, 1, true);
  bowlConeGeo.translate(0, -31, 0);
  const skyConeGeo = new THREE.CylinderGeometry(0.26, 3.6, 125, 14, 1, true);
  skyConeGeo.translate(0, -62.5, 0);

  const beamMounts = [
    // Super U / Lorient (North roof, Y=23.5, Z=-39.2) | 7 bowl DMX
    { pos: [-45, 23.5, -39.2], stand: 'Lorient', sky: false },
    { pos: [-30, 23.5, -39.2], stand: 'Lorient', sky: false },
    { pos: [-15, 23.5, -39.2], stand: 'Lorient', sky: false },
    { pos: [  0, 23.5, -39.2], stand: 'Lorient', sky: false },
    { pos: [ 15, 23.5, -39.2], stand: 'Lorient', sky: false },
    { pos: [ 30, 23.5, -39.2], stand: 'Lorient', sky: false },
    { pos: [ 45, 23.5, -39.2], stand: 'Lorient', sky: false },
    // Vilaine (South roof, Y=17.7, Z=39.2) | 5 bowl DMX
    { pos: [-36, 17.7, 39.2], stand: 'Vilaine', sky: false },
    { pos: [-18, 17.7, 39.2], stand: 'Vilaine', sky: false },
    { pos: [  0, 17.7, 39.2], stand: 'Vilaine', sky: false },
    { pos: [ 18, 17.7, 39.2], stand: 'Vilaine', sky: false },
    { pos: [ 36, 17.7, 39.2], stand: 'Vilaine', sky: false },
    // Mordelles (West, X=-59.2, Y=19.6) | 5 bowl DMX
    { pos: [-59.2, 19.6, -26], stand: 'Mordelles', sky: false },
    { pos: [-59.2, 19.6, -13], stand: 'Mordelles', sky: false },
    { pos: [-59.2, 19.6,   0], stand: 'Mordelles', sky: false },
    { pos: [-59.2, 19.6,  13], stand: 'Mordelles', sky: false },
    { pos: [-59.2, 19.6,  26], stand: 'Mordelles', sky: false },
    // Ville de Rennes (East, X=59.2, Y=19.6) | 5 bowl DMX
    { pos: [59.2, 19.6, -26], stand: 'Rennes', sky: false },
    { pos: [59.2, 19.6, -13], stand: 'Rennes', sky: false },
    { pos: [59.2, 19.6,   0], stand: 'Rennes', sky: false },
    { pos: [59.2, 19.6,  13], stand: 'Rennes', sky: false },
    { pos: [59.2, 19.6,  26], stand: 'Rennes', sky: false },
    // 4 Corner Roof Sky-Searchlights (Y=20.0)
    { pos: [-60, 20.0, -40], stand: 'Sky', sky: true },
    { pos: [ 60, 20.0, -40], stand: 'Sky', sky: true },
    { pos: [-60, 20.0,  40], stand: 'Sky', sky: true },
    { pos: [ 60, 20.0,  40], stand: 'Sky', sky: true },
  ];

  const dmxBeams = [];
  beamMounts.forEach((m, idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(...m.pos);

    if (dmxProto) {
      const fixture = dmxProto.clone();
      fixture.scale.setScalar(1.35);
      pivot.add(fixture);
    }

    const uniforms = {
      uColor: { value: new THREE.Color(idx % 2 === 0 ? 0xe1001a : 0xffffff) },
      uOpacity: { value: 0.16 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: beamVS,
      fragmentShader: beamFS,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const cone = new THREE.Mesh(m.sky ? skyConeGeo : bowlConeGeo, mat);
    pivot.add(cone);
    dmxGroup.add(pivot);

    dmxBeams.push({
      pivot,
      cone,
      uniforms,
      origin: new THREE.Vector3(...m.pos),
      stand: m.stand,
      isSky: m.sky,
      idx,
    });
  });

  // =========================================================================
  // 5) VIRTUAL STADIUM FIREWORKS (Particle Starbursts + Wispy Smoke!)
  // =========================================================================
  const fwGroup = new THREE.Group();
  fxGroup.add(fwGroup);
  const fwParticles = [];
  const FW_MAX = isMobile ? 160 : 320;
  const fwGeo = new THREE.BufferGeometry();
  const fwPositions = new Float32Array(FW_MAX * 3);
  const fwColors = new Float32Array(FW_MAX * 3);
  fwGeo.setAttribute('position', new THREE.BufferAttribute(fwPositions, 3));
  fwGeo.setAttribute('color', new THREE.BufferAttribute(fwColors, 3));
  const fwMat = new THREE.PointsMaterial({
    size: 1.35,
    map: smokeTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const fwPoints = new THREE.Points(fwGeo, fwMat);
  fwPoints.frustumCulled = false;
  fwGroup.add(fwPoints);

  for (let i = 0; i < FW_MAX; i++) {
    fwParticles.push({ active: false, x: 0, y: -500, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 1, r: 1, g: 1, b: 1 });
  }

  let fwSpawnTimer = 0;
  const fwOrigins = [
    [-42, 32, -45], [-15, 32, -45], [15, 32, -45], [42, 32, -45],
    [-64, 24, -30], [-64, 24, 30], [64, 24, -30], [64, 24, 30],
  ];
  const fwPalette = [
    [1.0, 0.12, 0.22], // SRFC Red
    [1.0, 0.98, 0.96], // Pure White
    [1.0, 0.82, 0.32], // Warm Gold
  ];

  function spawnFireworkBurst() {
    const orig = fwOrigins[Math.floor(Math.random() * fwOrigins.length)];
    const cx = orig[0] + (Math.random() - 0.5) * 14;
    const cy = orig[1] + 22 + Math.random() * 20;
    const cz = orig[2] + (Math.random() - 0.5) * 12;
    const col = fwPalette[Math.floor(Math.random() * fwPalette.length)];
    let spawned = 0;
    for (let i = 0; i < FW_MAX && spawned < 52; i++) {
      const p = fwParticles[i];
      if (!p.active) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = 12 + Math.random() * 14;
        p.active = true;
        p.x = cx; p.y = cy; p.z = cz;
        p.vx = Math.sin(phi) * Math.cos(theta) * spd;
        p.vy = Math.cos(phi) * spd;
        p.vz = Math.sin(phi) * Math.sin(theta) * spd;
        p.age = 0;
        p.life = 1.4 + Math.random() * 0.9;
        p.r = col[0]; p.g = col[1]; p.b = col[2];
        spawned++;
      }
    }
  }

  const dummy = new THREE.Object3D();
  const targetVec = new THREE.Vector3();
  const upAxis = new THREE.Vector3(0, -1, 0);
  const dirVec = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const RED_COL = new THREE.Color(0xe1001a);
  const WHITE_COL = new THREE.Color(0xf4f7ff);

  let reduceVfx = false;
  let smokeBuild = 0;
  let showClock = 0;

  function setReduceVfx(val) {
    reduceVfx = Boolean(val);
  }

  function updateEffects(dt, elapsed, state, audioData) {
    const sm = state.smoke;
    const ls = state.lightshow;
    const beat = audioData.beat;

    // 1) Progressive Smoke Update
    smokeBuild += ((sm.enabled ? 1 : 0) - smokeBuild) * Math.min(1, dt * 0.8);
    const zoneList = allSmokeZones[sm.zone] || allSmokeZones.core;
    const maxSprites = Math.floor(SMOKE_POOL * (sm.quantity ?? 0.65) * (reduceVfx ? 0.45 : 1.0));
    const windRad = THREE.MathUtils.degToRad(sm.windDir ?? 25);
    const windX = Math.cos(windRad) * 1.45;
    const windZ = Math.sin(windRad) * 1.45;
    const lifeScale = sm.duration ?? 1.0;
    const densityOp = (sm.density ?? 0.55) * 0.46 * smokeBuild;

    for (let i = 0; i < SMOKE_POOL; i++) {
      const s = smokeSprites[i];
      if (smokeBuild < 0.02 || i >= maxSprites) {
        s.sprite.visible = false;
        continue;
      }
      s.age += dt;
      const effLife = s.life * lifeScale;
      if (s.age >= effLife) {
        s.age = 0;
        const src = zoneList[i % zoneList.length];
        s.origin.copy(src);
        // Pick color per mode
        if (sm.color === 'red') s.sprite.material.color.setHex(0xe61028);
        else if (sm.color === 'white') s.sprite.material.color.setHex(0xf2f4f8);
        else if (sm.color === 'black') s.sprite.material.color.setHex(0x1e1f24);
        else s.sprite.material.color.setHex(i % 2 === 0 ? 0xe61028 : 0xf2f4f8);
      }
      const u = s.age / effLife;
      s.sprite.visible = true;
      s.sprite.position.set(
        s.origin.x + (windX + s.spreadX) * s.age + Math.sin(elapsed * 0.8 + i) * 0.45,
        s.origin.y + s.rise * s.age,
        s.origin.z + (windZ + s.spreadZ) * s.age
      );
      const sc = 1.6 + u * 7.2;
      s.sprite.scale.set(sc, sc, 1);
      s.sprite.material.opacity = u < 0.2 ? (u / 0.2) * densityOp : (1 - u) * densityOp;
    }

    // Dynamic Red Glow on Supporters (Smoke + Craquage Torches)
    const glowTarget = (sm.enabled ? 52 * (sm.intensity ?? 0.75) : 0) + (state.torches ? 125 : 0);
    for (let i = 0; i < kopGlowLights.length; i++) {
      const flk = 0.78 + 0.22 * Math.sin(elapsed * 24 + i * 2.7) * Math.cos(elapsed * 11 + i);
      kopGlowLights[i].intensity += (glowTarget * flk - kopGlowLights[i].intensity) * Math.min(1, dt * 9);
    }

    // 2) Ultra-Realistic Craquage Torches (Core + Halo + Pyro Smoke + Sparks!)
    const torchesOn = state.torches;
    for (let i = 0; i < torchNodes.length; i++) {
      const tn = torchNodes[i];
      tn.core.visible = torchesOn;
      tn.halo.visible = torchesOn;
      if (torchesOn) {
        const flk = 0.80 + 0.25 * Math.sin(elapsed * 29 + tn.phase) + 0.15 * Math.cos(elapsed * 43 + tn.phase * 1.7);
        const coreSc = 1.45 * flk;
        const haloSc = 3.8 * flk;
        tn.core.scale.set(coreSc, coreSc, 1);
        tn.halo.scale.set(haloSc, haloSc, 1);
      }
    }

    // Pyro Smoke billowing straight from each active flare tip
    for (let i = 0; i < pyroSmokePool.length; i++) {
      const ps = pyroSmokePool[i];
      if (!torchesOn || (reduceVfx && i % 2 === 1)) {
        ps.sprite.visible = false;
        continue;
      }
      ps.age += dt;
      if (ps.age >= ps.life) ps.age = 0;
      const u = ps.age / ps.life;
      ps.sprite.visible = true;
      ps.sprite.position.set(
        ps.ox + windX * 0.75 * ps.age + Math.sin(elapsed * 2.0 + i) * 0.25,
        ps.oy + ps.rise * ps.age,
        ps.oz + windZ * 0.75 * ps.age
      );
      const sc = 0.85 + u * 4.4;
      ps.sprite.scale.set(sc, sc, 1);
      // Bright crimson-orange near the flame, fading into soft illuminated smoke higher up
      ps.sprite.material.color.setRGB(1.0, 0.18 + u * 0.42, 0.22 + u * 0.44);
      ps.sprite.material.opacity = u < 0.15 ? (u / 0.15) * 0.48 : (1 - u) * 0.48;
    }

    // Spraying incandescent flare sparks
    sparkPoints.visible = torchesOn;
    if (torchesOn) {
      for (let i = 0; i < SPARK_COUNT; i++) {
        const sp = sparks[i];
        sp.age += dt;
        if (sp.age >= sp.life) {
          sp.age = 0;
          sp.x = sp.ox; sp.y = sp.oy; sp.z = sp.oz;
          sp.vx = (Math.random() - 0.5) * 2.8 + windX * 0.4;
          sp.vy = 1.6 + Math.random() * 3.0;
          sp.vz = (Math.random() - 0.5) * 2.8 + windZ * 0.4;
        } else {
          sp.vy -= 7.8 * dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.z += sp.vz * dt;
        }
        const fade = 1 - sp.age / sp.life;
        sparkPos[i * 3] = sp.x;
        sparkPos[i * 3 + 1] = sp.y;
        sparkPos[i * 3 + 2] = sp.z;
        sparkCol[i * 3] = 1.0 * fade;
        sparkCol[i * 3 + 1] = (0.75 * fade + 0.15) * fade;
        sparkCol[i * 3 + 2] = 0.25 * fade * fade;
      }
      sparkGeo.attributes.position.needsUpdate = true;
      sparkGeo.attributes.color.needsUpdate = true;
    }

    // 3) Confetti
    confMesh.visible = state.confetti;
    if (state.confetti) {
      const maxConf = reduceVfx ? Math.floor(CONFETTI_COUNT * 0.45) : CONFETTI_COUNT;
      confMesh.count = maxConf;
      for (let i = 0; i < maxConf; i++) {
        const c = confData[i];
        c.y -= c.vy * dt;
        c.x += windX * 0.5 * dt + Math.sin(elapsed * 2.2 + c.phase) * 0.5 * dt;
        c.z += windZ * 0.5 * dt;
        if (c.y < 1.2) {
          c.y = 14 + Math.random() * 6;
          c.x = -61 - Math.random() * 12;
          c.z = (Math.random() - 0.5) * 42;
        }
        dummy.position.set(c.x, c.y, c.z);
        dummy.rotation.set(elapsed * 3.5 + c.phase, elapsed * 2.4 + c.phase, c.phase);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        confMesh.setMatrixAt(i, dummy.matrix);
      }
      confMesh.instanceMatrix.needsUpdate = true;
    }

    // 4) European Stadium DMX Light Show (4 Choreographies!)
    dmxGroup.visible = ls.enabled;
    if (ls.enabled) {
      showClock += dt * (ls.speed ?? 1.0);
      const seq = ls.sequence || 'opening';
      const baseOp = (ls.intensity ?? 0.75) * (ls.reduceFlash ? 0.14 : 0.22);
      const beatBoost = (ls.audioSync && audioData.isPlaying && !ls.reduceFlash) ? beat * 0.08 : 0;
      const palette = ls.color || 'red_white';

      const cycle = showClock % 16.0;
      const beatStep = Math.floor(showClock * 1.6);

      for (const b of dmxBeams) {
        let on = true;
        if (seq === 'opening') {
          // Progressive stand-by-stand reveal: Mordelles -> Lorient -> Rennes -> Vilaine -> All 360!
          if (b.stand === 'Mordelles') on = cycle >= 0.5;
          else if (b.stand === 'Lorient') on = cycle >= 3.2;
          else if (b.stand === 'Rennes') on = cycle >= 6.0;
          else if (b.stand === 'Vilaine') on = cycle >= 8.5;
          else if (b.isSky) on = cycle >= 3.2;
        }

        b.cone.visible = on;
        if (!on) continue;

        // Color selection
        if (palette === 'red') b.uniforms.uColor.value.copy(RED_COL);
        else if (palette === 'white') b.uniforms.uColor.value.copy(WHITE_COL);
        else {
          const isRed = ls.reduceFlash ? (b.idx % 2 === 0) : ((b.idx + beatStep) % 2 === 0);
          b.uniforms.uColor.value.copy(isRed ? RED_COL : WHITE_COL);
        }

        b.uniforms.uOpacity.value = baseOp + beatBoost;

        // Beam choreography target
        if (b.isSky) {
          const ang = showClock * 0.85 + b.idx * 1.5;
          targetVec.set(Math.cos(ang) * 55, 130, Math.sin(ang) * 55);
        } else if (seq === 'sweep') {
          // Synchronized smooth pendulum sweep across pitch & stands
          const dir = b.idx % 2 === 0 ? 1 : -1;
          const sw = Math.sin(showClock * 1.3 + b.idx * 0.35) * 32 * dir;
          targetVec.set(sw, 0.5, Math.cos(showClock * 0.9 + b.idx * 0.4) * 20);
        } else if (seq === 'pulse') {
          // Converging figure-8 fans
          const t = showClock * 1.5 + b.idx * 0.42;
          targetVec.set(Math.sin(t) * 35, 1.0, Math.sin(t * 2.0) * 20);
        } else {
          // Opening & Finale: 360-degree rotating stadium crown
          const spin = showClock * 1.45 + b.idx * 0.38;
          const rad = 24 + 14 * Math.sin(showClock * 0.9);
          targetVec.set(Math.cos(spin) * rad, 0.5, Math.sin(spin) * (rad * 0.72));
        }

        dirVec.subVectors(targetVec, b.origin).normalize();
        quat.setFromUnitVectors(upAxis, dirVec);
        b.pivot.quaternion.copy(quat);
      }
    } else {
      showClock = 0;
    }

    // 5) Virtual Stadium Fireworks!
    const fwActive = ls.fireworks || (ls.enabled && ls.sequence === 'finale');
    if (fwActive) {
      fwSpawnTimer += dt;
      if (fwSpawnTimer >= (reduceVfx ? 1.5 : 0.75)) {
        fwSpawnTimer = 0;
        spawnFireworkBurst();
      }
    }
    let anyFw = false;
    for (let i = 0; i < FW_MAX; i++) {
      const p = fwParticles[i];
      if (!p.active) {
        fwPositions[i * 3 + 1] = -500;
        continue;
      }
      anyFw = true;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        fwPositions[i * 3 + 1] = -500;
        continue;
      }
      p.vy -= 12.5 * dt; // realistic gravity arc
      p.vx *= 1 - 0.85 * dt;
      p.vz *= 1 - 0.85 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const fade = 1 - p.age / p.life;
      fwPositions[i * 3] = p.x;
      fwPositions[i * 3 + 1] = p.y;
      fwPositions[i * 3 + 2] = p.z;
      fwColors[i * 3] = p.r * fade;
      fwColors[i * 3 + 1] = p.g * fade;
      fwColors[i * 3 + 2] = p.b * fade;
    }
    if (anyFw || fwActive) {
      fwGeo.attributes.position.needsUpdate = true;
      fwGeo.attributes.color.needsUpdate = true;
    }
  }

  return {
    fxGroup,
    setReduceVfx,
    updateEffects,
  };
}
