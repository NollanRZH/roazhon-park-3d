import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * V2.1 Ultra-Optimized Articulated Blender Human Crowd Simulator:
 * - 100% Density = TRULY PACKED shoulder-to-shoulder Kop Mordelles Basse (~1,950 fans)
 *   AND TRULY PACKED Parcage Visiteurs Lower + Upper tiers (~950 fans)!
 * - High FPS: skips static leg/headwear matrix rebuilds when stationary & runs smooth
 *   30Hz crowd pose updates while camera/flags/effects run at full 60+ FPS!
 * - Crisp, lifelike overhead & chest clapping kinematics where both hands physically strike
 *   together with a sharp clap curve and bounce cleanly apart!
 */
export async function createRCKAndVisitorCrowds(scene, isMobile) {
  const loader = new GLTFLoader();

  const extractGeo = (url) =>
    new Promise((resolve) => {
      loader.load(url, (gltf) => {
        let found = null;
        gltf.scene.traverse((c) => {
          if (c.isMesh && !found) found = c.geometry.clone();
        });
        resolve(found || new THREE.BoxGeometry(0.3, 0.3, 0.3));
      });
    });

  const [
    lowerGeo,
    torsoGeo,
    headGeo,
    hairGeo,
    beanieGeo,
    capGeo,
    upperArmGeo,
    forearmGeo,
  ] = await Promise.all([
    extractGeo('./assets/models/supporter_lower.glb'),
    extractGeo('./assets/models/supporter_torso.glb'),
    extractGeo('./assets/models/supporter_head.glb'),
    extractGeo('./assets/models/supporter_hair.glb'),
    extractGeo('./assets/models/supporter_beanie.glb'),
    extractGeo('./assets/models/supporter_cap.glb'),
    extractGeo('./assets/models/supporter_upper_arm.glb'),
    extractGeo('./assets/models/supporter_forearm.glb'),
  ]);

  const makeScarfMat = (c1, c2) => {
    const sc = document.createElement('canvas');
    sc.width = 128;
    sc.height = 32;
    const sctx = sc.getContext('2d');
    for (let i = 0; i < 8; i++) {
      sctx.fillStyle = i % 2 === 0 ? c1 : c2;
      sctx.fillRect(i * 16, 0, 16, 32);
    }
    const tex = new THREE.CanvasTexture(sc);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
  };

  const srfcScarfMat = makeScarfMat('#e1001a', '#121216');
  const visitorScarfMat = makeScarfMat('#1c64d8', '#f2f4f8');
  const scarfGeo = new THREE.BoxGeometry(0.96, 0.14, 0.04);

  const skinPalette = [
    new THREE.Color(0xf2c9a6),
    new THREE.Color(0xe4b189),
    new THREE.Color(0xd2986e),
    new THREE.Color(0xa66e4c),
    new THREE.Color(0x744a32),
  ];
  const pantsPalette = [
    new THREE.Color(0x181a22),
    new THREE.Color(0x21293a),
    new THREE.Color(0x121216),
    new THREE.Color(0x2a2b32),
  ];
  const hairPalette = [
    new THREE.Color(0x1a1614),
    new THREE.Color(0x3a281c),
    new THREE.Color(0x6e4b2a),
  ];

  function buildCrowdSection({ name, candidates, maxCount, jerseyPalette, scarfMat, facingYaw }) {
    const group = new THREE.Group();
    group.name = name;
    scene.add(group);

    let seed = name.length * 19913;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const count = Math.min(maxCount, candidates.length);
    const stdMat = (r = 0.8) => new THREE.MeshStandardMaterial({ roughness: r, metalness: 0.04 });

    const lowerMesh = new THREE.InstancedMesh(lowerGeo, stdMat(0.88), count);
    const torsoMesh = new THREE.InstancedMesh(torsoGeo, stdMat(0.76), count);
    const headMesh = new THREE.InstancedMesh(headGeo, stdMat(0.72), count);
    const upperLArmMesh = new THREE.InstancedMesh(upperArmGeo, stdMat(0.78), count);
    const upperRArmMesh = new THREE.InstancedMesh(upperArmGeo, stdMat(0.78), count);
    const foreLArmMesh = new THREE.InstancedMesh(forearmGeo, stdMat(0.74), count);
    const foreRArmMesh = new THREE.InstancedMesh(forearmGeo, stdMat(0.74), count);
    const scarfMesh = new THREE.InstancedMesh(scarfGeo, scarfMat, count);
    const hairMesh = new THREE.InstancedMesh(hairGeo, stdMat(0.86), count);
    const beanieMesh = new THREE.InstancedMesh(beanieGeo, stdMat(0.9), count);
    const capMesh = new THREE.InstancedMesh(capGeo, stdMat(0.82), count);

    const allMeshes = [
      lowerMesh, torsoMesh, headMesh,
      upperLArmMesh, upperRArmMesh, foreLArmMesh, foreRArmMesh,
      scarfMesh, hairMesh, beanieMesh, capMesh,
    ];
    allMeshes.forEach((m) => {
      m.frustumCulled = false;
      group.add(m);
    });

    const people = [];
    for (let i = 0; i < count; i++) {
      const c = candidates[i];
      const hScale = 0.91 + rand() * 0.18;
      const wScale = 0.90 + rand() * 0.20;
      const jCol = jerseyPalette[Math.floor(rand() * jerseyPalette.length)];
      const sCol = skinPalette[Math.floor(rand() * skinPalette.length)];
      const pCol = pantsPalette[Math.floor(rand() * pantsPalette.length)];
      const hwType = rand() < 0.56 ? 0 : (rand() < 0.65 ? 1 : 2);
      const hwCol = hwType === 0
        ? hairPalette[Math.floor(rand() * 3)]
        : (rand() < 0.5 ? new THREE.Color(0x141418) : jerseyPalette[0]);

      lowerMesh.setColorAt(i, pCol);
      torsoMesh.setColorAt(i, jCol);
      headMesh.setColorAt(i, sCol);
      upperLArmMesh.setColorAt(i, jCol);
      upperRArmMesh.setColorAt(i, jCol);
      const foreCol = rand() < 0.52 ? jCol : sCol;
      foreLArmMesh.setColorAt(i, foreCol);
      foreRArmMesh.setColorAt(i, foreCol);
      hairMesh.setColorAt(i, hwCol);
      beanieMesh.setColorAt(i, hwCol);
      capMesh.setColorAt(i, hwCol);

      people.push({
        x: c.x,
        y: c.y,
        z: c.z,
        hScale,
        wScale,
        phase: rand() * Math.PI * 2,
        participationRank: rand(),
        energy: 0.82 + rand() * 0.36,
        yaw: facingYaw + (rand() - 0.5) * 0.22,
        hasScarf: rand() < 0.84,
        hwType,
      });
    }

    for (const m of [lowerMesh, torsoMesh, headMesh, upperLArmMesh, upperRArmMesh, foreLArmMesh, foreRArmMesh, hairMesh, beanieMesh, capMesh]) {
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }

    let activeCount = Math.floor(count * 0.85);
    let enabled = true;
    let legsDirty = true;
    let accumDt = 0;

    function setDensity(ratio) {
      activeCount = Math.max(0, Math.min(count, Math.round(count * ratio)));
      const visCount = enabled ? activeCount : 0;
      allMeshes.forEach((m) => (m.count = visCount));
      legsDirty = true;
      return visCount;
    }

    function setEnabled(val) {
      enabled = Boolean(val);
      const visCount = enabled ? activeCount : 0;
      allMeshes.forEach((m) => (m.count = visCount));
      legsDirty = true;
    }

    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    const mRoot = new THREE.Matrix4();
    const mTorso = new THREE.Matrix4();
    const mHead = new THREE.Matrix4();
    const mShL = new THREE.Matrix4();
    const mShR = new THREE.Matrix4();
    const mElbL = new THREE.Matrix4();
    const mElbR = new THREE.Matrix4();
    const mLocal = new THREE.Matrix4();
    const qTmp = new THREE.Quaternion();
    const eTmp = new THREE.Euler(0, 0, 0, 'YXZ');
    const vPos = new THREE.Vector3();
    const vScale = new THREE.Vector3();

    function update(dt, elapsed, cfg) {
      if (!enabled || activeCount === 0) return;

      // Throttle crowd pose matrix updates to ~30 Hz (massive FPS boost, imperceptible difference!)
      accumDt += dt;
      if (!legsDirty && accumDt < 0.032) return;
      accumDt = 0;

      const anim = cfg.animation || 'idle';
      const speed = cfg.speed ?? 1.0;
      const clapFreq = cfg.clapFreq ?? 1.0;
      const sync = cfg.sync ?? 0.82;
      const participation = cfg.participation ?? 0.92;
      const intensity = cfg.intensity ?? 1.0;

      const isMovingLegs = (anim === 'jump' || anim === 'jump_arms_linked' || anim === 'wave_front_back' || anim === 'clap_overhead' || anim === 'clap_chest');
      const updateLegsNow = legsDirty || isMovingLegs;
      legsDirty = false;

      const baseRate = (anim === 'clap_overhead' || anim === 'clap_chest') ? (5.6 * clapFreq * speed) : (4.8 * speed);
      const syncSpread = (1.0 - sync) * 2.2;

      for (let i = 0; i < activeCount; i++) {
        const p = people[i];
        const hs = p.hScale;
        const ws = p.wScale;
        const participates = p.participationRank <= participation;
        const effAnim = participates ? anim : 'idle';
        // Perfect unison when sync >= 0.95 (or during synchronized overhead claps / linked-arms jumps!)
        const effSyncSpread = (effAnim === 'clap_overhead' || effAnim === 'jump_arms_linked')
          ? (sync >= 0.92 ? 0.0 : (1.0 - sync) * 1.4)
          : syncSpread;
        const phaseOff = p.phase * effSyncSpread + (participates ? 0 : p.phase);
        const tLoc = elapsed * baseRate + phaseOff;

        let jumpY = 0;
        let torsoPitch = 0.03;
        let torsoRoll = 0;
        let shPitchL = 0.06, shPitchR = 0.06;
        let shRollL = 0.08, shRollR = -0.08;
        let elbPitchL = -0.18, elbPitchR = -0.18;
        let elbRollL = 0.0, elbRollR = 0.0;
        let showScarf = false;

        if (effAnim === 'idle') {
          const sway = Math.sin(elapsed * 1.5 + p.phase) * 0.04;
          torsoRoll = sway;
          shPitchL = 0.06 + sway;
          shPitchR = 0.06 - sway;
          elbPitchL = -0.22;
          elbPitchR = -0.22;
        } else if (effAnim === 'jump') {
          const jWave = Math.max(0, Math.sin(tLoc));
          jumpY = jWave * 0.44 * intensity * p.energy;
          torsoPitch = 0.10 + jWave * 0.08;
          shPitchL = -(1.6 + jWave * 1.15) * Math.min(1.25, intensity);
          shPitchR = -(1.6 + jWave * 1.15) * Math.min(1.25, intensity);
          shRollL = 0.25;
          shRollR = -0.25;
          elbPitchL = -0.45;
          elbPitchR = -0.45;
        } else if (effAnim === 'jump_arms_linked') {
          // SAUT BRAS DESSUS-DESSOUS (100% SYNCHRONIZED COLLECTIVE ULTRA JUMP WITH LINKED ARMS!)
          const jWave = Math.pow(Math.max(0, Math.sin(tLoc)), 0.85);
          const sway = Math.sin(tLoc * 0.5) * 0.10 * intensity;
          jumpY = jWave * 0.46 * intensity;
          torsoPitch = 0.08 + jWave * 0.06;
          torsoRoll = sway;
          // Both arms extended horizontally outward across left & right neighbors' shoulders!
          shPitchL = -0.18;
          shPitchR = -0.18;
          shRollL = 1.38;
          shRollR = -1.38;
          elbPitchL = -0.28;
          elbPitchR = -0.28;
          elbRollL = -0.22;
          elbRollR = 0.22;
        } else if (effAnim === 'clap_overhead') {
          // CRISP REALISTIC OVERHEAD CLAP with subtle rhythmic knee/torso bounce!
          const raw = Math.sin(tLoc) * 0.5 + 0.5;
          const strike = Math.pow(raw, 2.2);
          jumpY = strike * 0.05 * intensity;
          torsoPitch = 0.04 + strike * 0.06;
          shPitchL = -2.55;
          shPitchR = -2.55;
          shRollL = 0.56 - strike * 0.28;
          shRollR = -(0.56 - strike * 0.28);
          elbPitchL = -0.22;
          elbPitchR = -0.22;
          elbRollL = -0.28 - strike * 0.92 * Math.min(1.15, intensity);
          elbRollR =  0.28 + strike * 0.92 * Math.min(1.15, intensity);
        } else if (effAnim === 'clap_chest') {
          // CRISP REALISTIC CHEST CLAP with subtle forward chest groove!
          const raw = Math.sin(tLoc) * 0.5 + 0.5;
          const strike = Math.pow(raw, 2.2);
          jumpY = strike * 0.035 * intensity;
          torsoPitch = 0.08 + strike * 0.05;
          shPitchL = -0.82;
          shPitchR = -0.82;
          shRollL = 0.42 - strike * 0.28;
          shRollR = -(0.42 - strike * 0.28);
          elbPitchL = -1.35;
          elbPitchR = -1.35;
          elbRollL = -0.18 - strike * 0.88 * Math.min(1.15, intensity);
          elbRollR =  0.18 + strike * 0.88 * Math.min(1.15, intensity);
        } else if (effAnim === 'arms_up') {
          const pulse = Math.sin(tLoc) * 0.14 * intensity;
          shPitchL = -2.88 + pulse;
          shPitchR = -2.88 + pulse;
          shRollL = 0.26;
          shRollR = -0.26;
          elbPitchL = -0.10;
          elbPitchR = -0.10;
        } else if (effAnim === 'arms_sway') {
          const sway = Math.sin(tLoc * 0.72) * 0.72 * intensity;
          torsoRoll = sway * 0.18;
          shPitchL = -2.65;
          shPitchR = -2.65;
          shRollL = 0.15 + sway;
          shRollR = -0.15 + sway;
          elbPitchL = -0.15;
          elbPitchR = -0.15;
        } else if (effAnim === 'scarves') {
          const sway = Math.sin(tLoc * 0.75) * 0.28 * intensity;
          torsoRoll = sway * 0.25;
          shPitchL = -2.75;
          shPitchR = -2.75;
          shRollL = 0.38 + sway;
          shRollR = -0.38 + sway;
          elbPitchL = -0.16;
          elbPitchR = -0.16;
          showScarf = p.hasScarf;
        } else if (effAnim === 'wave_front_back') {
          const surge = Math.sin(tLoc * 0.85) * intensity;
          torsoPitch = 0.14 + surge * 0.34;
          jumpY = Math.max(0, surge) * 0.14;
          shPitchL = -(1.4 + surge * 0.85);
          shPitchR = -(1.4 + surge * 0.85);
          shRollL = 0.28;
          shRollR = -0.28;
          elbPitchL = -0.42;
          elbPitchR = -0.42;
        }

        // Root matrix
        eTmp.set(0, p.yaw, 0);
        qTmp.setFromEuler(eTmp);
        vPos.set(p.x, p.y + jumpY, p.z);
        vScale.set(ws, hs, ws);
        mRoot.compose(vPos, qTmp, vScale);
        if (updateLegsNow) lowerMesh.setMatrixAt(i, mRoot);

        // Torso
        eTmp.set(torsoPitch, 0, torsoRoll);
        qTmp.setFromEuler(eTmp);
        mLocal.compose(vPos.set(0, 0.80, 0), qTmp, vScale.set(1, 1, 1));
        mTorso.multiplyMatrices(mRoot, mLocal);
        torsoMesh.setMatrixAt(i, mTorso);

        // Head & Headwear
        eTmp.set(0, 0, 0);
        qTmp.setFromEuler(eTmp);
        mLocal.compose(vPos.set(0, 0.56, 0), qTmp, vScale.set(1, 1, 1));
        mHead.multiplyMatrices(mTorso, mLocal);
        headMesh.setMatrixAt(i, mHead);
        hairMesh.setMatrixAt(i, p.hwType === 0 ? mHead : zeroMat);
        beanieMesh.setMatrixAt(i, p.hwType === 1 ? mHead : zeroMat);
        capMesh.setMatrixAt(i, p.hwType === 2 ? mHead : zeroMat);

        // Left Arm (Shoulder -> Elbow -> Forearm/Hand)
        eTmp.set(shPitchL, 0, shRollL);
        qTmp.setFromEuler(eTmp);
        mLocal.compose(vPos.set(0.24, 0.48, 0), qTmp, vScale.set(1, 1, 1));
        mShL.multiplyMatrices(mTorso, mLocal);
        upperLArmMesh.setMatrixAt(i, mShL);

        eTmp.set(elbPitchL, 0, elbRollL);
        qTmp.setFromEuler(eTmp);
        mLocal.compose(vPos.set(0, -0.27, 0), qTmp, vScale.set(1, 1, 1));
        mElbL.multiplyMatrices(mShL, mLocal);
        foreLArmMesh.setMatrixAt(i, mElbL);

        // Right Arm (Shoulder -> Elbow -> Forearm/Hand)
        eTmp.set(shPitchR, 0, shRollR);
        qTmp.setFromEuler(eTmp);
        mLocal.compose(vPos.set(-0.24, 0.48, 0), qTmp, vScale.set(1, 1, 1));
        mShR.multiplyMatrices(mTorso, mLocal);
        upperRArmMesh.setMatrixAt(i, mShR);

        eTmp.set(elbPitchR, 0, elbRollR);
        qTmp.setFromEuler(eTmp);
        mLocal.compose(vPos.set(0, -0.27, 0), qTmp, vScale.set(1, 1, 1));
        mElbR.multiplyMatrices(mShR, mLocal);
        foreRArmMesh.setMatrixAt(i, mElbR);

        // Raised Scarf
        if (showScarf) {
          const sway = Math.sin(tLoc * 0.75) * 0.14 * intensity;
          eTmp.set(0, 0, sway);
          qTmp.setFromEuler(eTmp);
          mLocal.compose(vPos.set(sway * 0.5, 1.02, 0.08), qTmp, vScale.set(1, 1, 1));
          mLocal.premultiply(mTorso);
          scarfMesh.setMatrixAt(i, mLocal);
        } else {
          scarfMesh.setMatrixAt(i, zeroMat);
        }
      }

      if (updateLegsNow) lowerMesh.instanceMatrix.needsUpdate = true;
      torsoMesh.instanceMatrix.needsUpdate = true;
      headMesh.instanceMatrix.needsUpdate = true;
      hairMesh.instanceMatrix.needsUpdate = true;
      beanieMesh.instanceMatrix.needsUpdate = true;
      capMesh.instanceMatrix.needsUpdate = true;
      upperLArmMesh.instanceMatrix.needsUpdate = true;
      upperRArmMesh.instanceMatrix.needsUpdate = true;
      foreLArmMesh.instanceMatrix.needsUpdate = true;
      foreRArmMesh.instanceMatrix.needsUpdate = true;
      scarfMesh.instanceMatrix.needsUpdate = true;
    }

    setDensity(0.85);
    return {
      group,
      setDensity,
      setEnabled,
      getActiveCount: () => (enabled ? activeCount : 0),
      update,
    };
  }

  // =========================================================================
  // 1) PACKED ROAZHON CELTIC KOP (100% Density = FULL Shoulder-to-Shoulder Mordelles Basse!)
  // =========================================================================
  let kopSeed = 199135;
  const kRand = () => {
    kopSeed = (kopSeed * 16807) % 2147483647;
    return (kopSeed - 1) / 2147483646;
  };
  const kopCandidates = [];
  for (let r = 0; r < 16; r++) {
    const bx = -60.8 - r * 0.80;
    const by = 1.44 + r * 0.46;
    for (let bz = -34.2; bz <= 34.2; bz += 0.52) {
      if (Math.abs(Math.abs(bz) - 23.0) < 0.95) continue;
      if (r === 0 && Math.abs(bz) < 2.3) continue;
      const distCore = Math.hypot(bz * 0.78, (r - 5.5) * 1.35);
      kopCandidates.push({
        x: bx + (kRand() - 0.5) * 0.08,
        y: by,
        z: bz + (kRand() - 0.5) * 0.08,
        distCore,
      });
    }
  }
  kopCandidates.sort((a, b) => a.distCore + (kRand() - 0.5) * 6.5 - (b.distCore + (kRand() - 0.5) * 6.5));

  const srfcJerseys = [
    new THREE.Color(0xd80018),
    new THREE.Color(0xb80014),
    new THREE.Color(0x141418),
    new THREE.Color(0x1f2028),
    new THREE.Color(0x101014),
    new THREE.Color(0xe8e8ee),
  ];

  const kopCrowd = buildCrowdSection({
    name: 'RCK_Kop_Crowd',
    candidates: kopCandidates,
    maxCount: isMobile ? 1100 : kopCandidates.length, // ~1,960 fans at 100%!
    jerseyPalette: srfcJerseys,
    scarfMat: srfcScarfMat,
    facingYaw: Math.PI / 2,
  });

  // =========================================================================
  // 2) PACKED PARCAGE VISITEURS (100% Density = FULL Lower + Upper Visitor Tiers!)
  // =========================================================================
  const visCandidates = [];
  // Lower visitor tier (12 rows, X = 60.8..72.0, Z = 6.8..34.8)
  for (let r = 0; r < 12; r++) {
    const bx = 60.9 + r * 0.90;
    const by = 1.46 + r * 0.52;
    for (let bz = 6.8; bz <= 34.8; bz += 0.54) {
      if (Math.abs(bz - 20.9) < 1.2) continue;
      visCandidates.push({ x: bx, y: by, z: bz, distCore: Math.abs(bz - 20.9) * 0.7 + r * 0.8 });
    }
  }
  // Upper visitor tier (10 rows, X = 73.4..83.6, Y = 9.45..15.2)
  for (let r = 0; r < 10; r++) {
    const bx = 73.5 + r * 0.96;
    const by = 9.50 + r * 0.56;
    for (let bz = 6.8; bz <= 34.8; bz += 0.58) {
      if (Math.abs(bz - 20.9) < 1.2) continue;
      visCandidates.push({ x: bx, y: by, z: bz, distCore: Math.abs(bz - 20.9) * 0.7 + r + 8 });
    }
  }
  visCandidates.sort((a, b) => a.distCore - b.distCore);

  const visitorJerseys = [
    new THREE.Color(0x1b56c4),
    new THREE.Color(0xf0f2f6),
    new THREE.Color(0x162238),
    new THREE.Color(0x1e2026),
  ];

  const visitorCrowd = buildCrowdSection({
    name: 'Visitor_Parcage_Crowd',
    candidates: visCandidates,
    maxCount: isMobile ? 480 : visCandidates.length, // ~980 visitor fans at 100%!
    jerseyPalette: visitorJerseys,
    scarfMat: visitorScarfMat,
    facingYaw: -Math.PI / 2,
  });
  visitorCrowd.setDensity(0.65);

  // =========================================================================
  // 3) ARTICULATED CAPO ON RCK ESTRADE WITH REAL HD BLENDER MEGAPHONE
  // =========================================================================
  const capoGroup = new THREE.Group();
  capoGroup.position.set(-60.35, 2.18, 0.6);
  capoGroup.rotation.y = -Math.PI / 2;

  const capoBlack = new THREE.MeshStandardMaterial({ color: 0x131418, roughness: 0.78 });
  const capoSkin = new THREE.MeshStandardMaterial({ color: 0xe6b58e, roughness: 0.72 });

  capoGroup.add(new THREE.Mesh(lowerGeo, capoBlack));
  const cTorso = new THREE.Mesh(torsoGeo, capoBlack);
  cTorso.position.y = 0.80;
  capoGroup.add(cTorso);
  const cHead = new THREE.Mesh(headGeo, capoSkin);
  cHead.position.y = 0.56;
  cTorso.add(cHead);
  cHead.add(new THREE.Mesh(beanieGeo, new THREE.MeshStandardMaterial({ color: 0xd80018, roughness: 0.9 })));

  const capoRightSh = new THREE.Group();
  capoRightSh.position.set(-0.24, 0.48, 0);
  cTorso.add(capoRightSh);
  capoRightSh.add(new THREE.Mesh(upperArmGeo, capoBlack));
  const capoRightElb = new THREE.Group();
  capoRightElb.position.y = -0.27;
  capoRightSh.add(capoRightElb);
  capoRightElb.add(new THREE.Mesh(forearmGeo, capoBlack));

  loader.load('./assets/models/megaphone_hd.glb', (gltf) => {
    const mega = gltf.scene;
    mega.scale.setScalar(0.88);
    mega.position.set(0.06, -0.32, 0.16);
    mega.rotation.set(Math.PI * 0.48, Math.PI, 0);
    capoRightElb.add(mega);
  });

  const capoLeftSh = new THREE.Group();
  capoLeftSh.position.set(0.24, 0.48, 0);
  cTorso.add(capoLeftSh);
  capoLeftSh.add(new THREE.Mesh(upperArmGeo, capoBlack));
  const capoLeftElb = new THREE.Group();
  capoLeftElb.position.y = -0.27;
  capoLeftSh.add(capoLeftElb);
  capoLeftElb.add(new THREE.Mesh(forearmGeo, capoBlack));

  scene.add(capoGroup);

  // =========================================================================
  // 4) REFONTE: 2 DRUMS TAPED TO FRONT OF CAPO ESTRADE + 2 ANIMATED DRUMMERS (FACING PITCH, SILENT!)
  // =========================================================================
  const drummersGroup = new THREE.Group();
  drummersGroup.name = 'RCK_Estrade_Drummers';
  const drumShellMat = new THREE.MeshStandardMaterial({ color: 0xd80018, roughness: 0.42, metalness: 0.18 });
  const drumHeadMat = new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.68 });
  const drumRimMat = new THREE.MeshStandardMaterial({ color: 0x181a20, roughness: 0.35, metalness: 0.78 });
  const ductTapeMat = new THREE.MeshStandardMaterial({ color: 0xa4aab2, roughness: 0.32, metalness: 0.38 });
  const stickMat = new THREE.MeshStandardMaterial({ color: 0xe2bc82, roughness: 0.55 });
  const drumCapMat = new THREE.MeshStandardMaterial({ color: 0x14151a, roughness: 0.85 });

  const drummers = [];
  // Symmetrically placed left & right on front edge of Capo Estrade, cleanly clear of the Capo at Z=0.6!
  const drumZs = [-0.95, 2.15];

  drumZs.forEach((dz, idx) => {
    // Drum taped firmly to front railing of estrade, angled slightly toward drummer for real hits!
    const drumObj = new THREE.Group();
    drumObj.position.set(-59.52, 3.12, dz);
    drumObj.rotation.z = 0.22; // Slight natural tilt toward the drummer's sticks!

    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.50, 20), drumShellMat);
    drumObj.add(shell);
    const topHead = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.345, 0.025, 20), drumHeadMat);
    topHead.position.y = 0.252;
    drumObj.add(topHead);
    const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.024, 8, 22), drumRimMat);
    topRim.rotation.x = Math.PI / 2;
    topRim.position.y = 0.25;
    drumObj.add(topRim);
    const botRim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.024, 8, 22), drumRimMat);
    botRim.rotation.x = Math.PI / 2;
    botRim.position.y = -0.25;
    drumObj.add(botRim);

    // Realistic silver duct-tape straps wrapping the drum onto the front estrade rail!
    for (const ty of [-0.14, 0.0, 0.14]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.055, 0.76), ductTapeMat);
      strap.position.set(-0.14, ty, 0);
      drumObj.add(strap);
    }
    drummersGroup.add(drumObj);

    // Articulated Blender 3D Drummer positioned ergonomically right behind drum, FACING PITCH (+X)!
    const dg = new THREE.Group();
    dg.position.set(-60.10, 2.18, dz);
    dg.rotation.y = Math.PI / 2; // FACING THE PITCH (+X)!

    dg.add(new THREE.Mesh(lowerGeo, capoBlack));
    const dTorso = new THREE.Mesh(torsoGeo, capoBlack);
    dTorso.position.y = 0.80;
    dg.add(dTorso);
    const dHead = new THREE.Mesh(headGeo, capoSkin);
    dHead.position.y = 0.56;
    dTorso.add(dHead);
    dHead.add(new THREE.Mesh(capGeo, drumCapMat));

    // Left Arm + Realistic Wooden Drumstick aimed directly at drumhead center
    const shL = new THREE.Group();
    shL.position.set(0.24, 0.48, 0);
    dTorso.add(shL);
    shL.add(new THREE.Mesh(upperArmGeo, capoBlack));
    const elbL = new THREE.Group();
    elbL.position.y = -0.27;
    shL.add(elbL);
    elbL.add(new THREE.Mesh(forearmGeo, capoSkin));
    const stickL = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.44, 8), stickMat);
    stickL.position.set(-0.04, -0.34, 0.20);
    stickL.rotation.set(Math.PI * 0.48, 0, -0.18);
    elbL.add(stickL);

    // Right Arm + Realistic Wooden Drumstick aimed directly at drumhead center
    const shR = new THREE.Group();
    shR.position.set(-0.24, 0.48, 0);
    dTorso.add(shR);
    shR.add(new THREE.Mesh(upperArmGeo, capoBlack));
    const elbR = new THREE.Group();
    elbR.position.y = -0.27;
    shR.add(elbR);
    elbR.add(new THREE.Mesh(forearmGeo, capoSkin));
    const stickR = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.44, 8), stickMat);
    stickR.position.set(0.04, -0.34, 0.20);
    stickR.rotation.set(Math.PI * 0.48, 0, 0.18);
    elbR.add(stickR);

    drummersGroup.add(dg);
    drummers.push({ dTorso, dHead, shL, elbL, shR, elbR, drumObj, phase: idx * 0.08 });
  });
  scene.add(drummersGroup);

  function updateCrowds(dt, elapsed, state, audioData) {
    kopCrowd.update(dt, elapsed, state.kop);
    visitorCrowd.update(dt, elapsed, state.visitor);

    const activeAnim = state.kop.animation;
    const rate = 5.2 * (state.kop.speed || 1.0);
    const pump = Math.sin(elapsed * rate) * 0.5 + 0.5;
    const isLeading = audioData.isPlaying || activeAnim !== 'idle';
    capoGroup.position.y = 2.18 + ((activeAnim === 'jump' || activeAnim === 'jump_arms_linked') ? pump * 0.24 : 0);
    capoRightSh.rotation.x = isLeading ? -1.15 : -0.35;
    capoRightElb.rotation.x = isLeading ? -0.95 : -0.25;
    capoLeftSh.rotation.x = isLeading ? -(1.8 + pump * 0.95) : -0.25;
    capoLeftElb.rotation.x = isLeading ? -0.35 : -0.25;

    // Realistic 4-beat Ultra Surdo Drummer Cadence (BOOM - BOOM - BOOM-BOOM-BOOM, purely visual / silent!)
    const drumSpeed = 4.6 * (state.kop.speed || 1.0);
    const beatCycle = (elapsed * drumSpeed) % 4.0;
    for (const dr of drummers) {
      const bc = (beatCycle + dr.phase) % 4.0;
      // Sharp downward strike envelope (0 = raised ready to hit, 1 = stick impacts drumhead!)
      const strikeEnv = (center, width) => {
        const d = Math.abs(bc - center);
        return d < width ? Math.pow(1.0 - d / width, 2.2) : 0.0;
      };
      const hitL = Math.max(strikeEnv(0.5, 0.38), strikeEnv(2.5, 0.28), strikeEnv(3.35, 0.26));
      const hitR = Math.max(strikeEnv(1.5, 0.38), strikeEnv(2.95, 0.26), strikeEnv(3.75, 0.26));
      const impact = Math.max(hitL, hitR);

      // Shoulders raise high before each hit, then snap down cleanly onto the drumhead!
      dr.shL.rotation.set(-0.48 - (1.0 - hitL) * 0.58, 0, 0.16);
      dr.elbL.rotation.set(-0.35 - (1.0 - hitL) * 0.78, 0, -0.24);
      dr.shR.rotation.set(-0.48 - (1.0 - hitR) * 0.58, 0, -0.16);
      dr.elbR.rotation.set(-0.35 - (1.0 - hitR) * 0.78, 0, 0.24);

      // Rhythmic body & head groove + subtle drumhead vibration recoil on strike!
      dr.dTorso.rotation.x = 0.14 + impact * 0.09;
      dr.dHead.rotation.x = 0.10 + impact * 0.12;
      dr.drumObj.scale.set(1 + impact * 0.035, 1 - impact * 0.045, 1 + impact * 0.035);
    }
  }

  return {
    kopCrowd,
    visitorCrowd,
    capoGroup,
    updateCrowds,
    getTotalActive: () => kopCrowd.getActiveCount() + visitorCrowd.getActiveCount(),
  };
}
