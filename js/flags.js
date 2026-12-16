import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * V3 Interactive RCK Flag-Bearer & Ultra-Smooth Cloth Physics System:
 * - ONLY the 2 real user-provided RCK flags: "35 Ans RCK" & "Emblème RCK" (ZERO generic/invented flags!)
 * - Monumental XXL & Mega Kop dimensions so these 2 dominate Mordelles Basse!
 * - Full user placement panel: click directly on Mordelles Basse in 3D OR adjust Row/Z sliders
 *   to place, move, customize, or delete any flag-bearer!
 * - High-resolution 18x6 sub-stepped 3D cloth chain physics tracing real figure-8 (∞) curves!
 */
export async function createKopFlagsAndTifo(scene) {
  const flagsGroup = new THREE.Group();
  flagsGroup.name = 'RCK_V3_Interactive_Flags_And_Tifo';
  scene.add(flagsGroup);

  const texLoader = new THREE.TextureLoader();
  const MOTIFS = {
    '35ans': {
      id: '35ans',
      name: '35 Ans RCK',
      tex: texLoader.load('./assets/textures/flag_35ans_rck.jpg'),
    },
    blason: {
      id: 'blason',
      name: 'Emblème RCK',
      tex: texLoader.load('./assets/textures/flag_blason_rck.jpg'),
    },
  };
  Object.values(MOTIFS).forEach((m) => {
    m.tex.colorSpace = THREE.SRGBColorSpace;
    m.tex.anisotropy = 16;
  });

  const SIZE_PRESETS = {
    large: { label: 'Grand (4.4m)',     poleH: 6.2,  w: 4.4, h: 3.0 },
    giant: { label: 'Très Grand (5.8m)', poleH: 7.6,  w: 5.8, h: 3.9 },
    xxl:   { label: 'XXL Kop (7.2m)',    poleH: 9.0,  w: 7.2, h: 4.8 },
    mega:  { label: 'MÉGA Géant (8.6m)', poleH: 10.4, w: 8.6, h: 5.7 },
  };

  // Load sculpted Blender human parts for our visible flag-bearers!
  const gltfLoader = new GLTFLoader();
  const extractGeo = (url) =>
    new Promise((resolve) => {
      gltfLoader.load(url, (gltf) => {
        let g = null;
        gltf.scene.traverse((c) => { if (c.isMesh && !g) g = c.geometry.clone(); });
        resolve(g || new THREE.BoxGeometry(0.3, 0.3, 0.3));
      });
    });

  const [lowerGeo, torsoGeo, headGeo, beanieGeo, upperArmGeo, forearmGeo] = await Promise.all([
    extractGeo('./assets/models/supporter_lower.glb'),
    extractGeo('./assets/models/supporter_torso.glb'),
    extractGeo('./assets/models/supporter_head.glb'),
    extractGeo('./assets/models/supporter_beanie.glb'),
    extractGeo('./assets/models/supporter_upper_arm.glb'),
    extractGeo('./assets/models/supporter_forearm.glb'),
  ]);

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x16181e, roughness: 0.35, metalness: 0.78 });
  const bearerPantsMat = new THREE.MeshStandardMaterial({ color: 0x15171e, roughness: 0.88 });
  const bearerHoodieMat = new THREE.MeshStandardMaterial({ color: 0x121216, roughness: 0.8 });
  const bearerRedMat = new THREE.MeshStandardMaterial({ color: 0xd40018, roughness: 0.78 });
  const bearerSkinMat = new THREE.MeshStandardMaterial({ color: 0xe6b58e, roughness: 0.72 });

  const COLS = 18; // Ultra-smooth 17 cloth segments along width!
  const ROWS = 6;  // Smooth 5 vertical segments!

  let nextId = 1;
  const flagEntries = [];

  // Convert Mordelles Basse (row 1..16, z -32..+32) to exact 3D stand coordinates
  function standPosFromRowZ(row, z) {
    const r = THREE.MathUtils.clamp(row, 1, 16) - 1;
    const clampedZ = THREE.MathUtils.clamp(z, -32, 32);
    return {
      x: -61.0 - r * 0.80,
      y: 1.44 + r * 0.46,
      z: clampedZ,
      row: Math.round(r + 1),
    };
  }

  // Exact ray-plane intersection with Mordelles Basse terraced slope for Click-to-Place!
  const raycaster = new THREE.Raycaster();
  // Mordelles Basse slope plane: passes through (-61.0, 1.44, 0) and (-73.0, 8.34, 0)
  const standPlaneNormal = new THREE.Vector3(0.46, 0.80, 0).normalize();
  const standPlanePoint = new THREE.Vector3(-61.0, 1.44, 0);
  const mordellesPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(standPlaneNormal, standPlanePoint);
  const hitPt = new THREE.Vector3();

  function pickStandPositionFromPointer(ndcX, ndcY, camera) {
    raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
    if (!raycaster.ray.intersectPlane(mordellesPlane, hitPt)) return null;
    if (hitPt.x < -75 || hitPt.x > -59 || hitPt.z < -34 || hitPt.z > 34) return null;
    const row = THREE.MathUtils.clamp(Math.round((-61.0 - hitPt.x) / 0.80) + 1, 1, 16);
    const z = THREE.MathUtils.clamp(Number(hitPt.z.toFixed(1)), -32, 32);
    return { row, z };
  }

  function addFlagBearer({ row = 4, z = 0, motif = '35ans', sizeKey = 'xxl' } = {}) {
    const id = nextId++;
    const mInfo = MOTIFS[motif] || MOTIFS['35ans'];
    const sInfo = SIZE_PRESETS[sizeKey] || SIZE_PRESETS.xxl;
    const pos = standPosFromRowZ(row, z);

    const holderGroup = new THREE.Group();
    holderGroup.position.set(pos.x, pos.y, pos.z);

    // Sculpted Blender 3D Flag-Bearer Supporter facing +X (toward pitch!)
    const bearer = new THREE.Group();
    bearer.rotation.y = Math.PI / 2;
    bearer.add(new THREE.Mesh(lowerGeo, bearerPantsMat));
    const bTorso = new THREE.Mesh(torsoGeo, id % 2 === 0 ? bearerHoodieMat : bearerRedMat);
    bTorso.position.y = 0.80;
    bearer.add(bTorso);
    const bHead = new THREE.Mesh(headGeo, bearerSkinMat);
    bHead.position.y = 0.56;
    bTorso.add(bHead);
    bHead.add(new THREE.Mesh(beanieGeo, bearerRedMat));

    // Articulated 2-segment arms raised forward gripping the flagpole!
    const armShL = new THREE.Group();
    armShL.position.set(0.24, 0.48, 0);
    armShL.rotation.set(-1.15, 0, -0.22);
    bTorso.add(armShL);
    armShL.add(new THREE.Mesh(upperArmGeo, id % 2 === 0 ? bearerHoodieMat : bearerRedMat));
    const armElbL = new THREE.Group();
    armElbL.position.y = -0.27;
    armElbL.rotation.set(-0.55, 0, 0);
    armShL.add(armElbL);
    armElbL.add(new THREE.Mesh(forearmGeo, bearerSkinMat));

    const armShR = new THREE.Group();
    armShR.position.set(-0.24, 0.48, 0);
    armShR.rotation.set(-0.75, 0, 0.22);
    bTorso.add(armShR);
    armShR.add(new THREE.Mesh(upperArmGeo, id % 2 === 0 ? bearerHoodieMat : bearerRedMat));
    const armElbR = new THREE.Group();
    armElbR.position.y = -0.27;
    armElbR.rotation.set(-0.65, 0, 0);
    armShR.add(armElbR);
    armElbR.add(new THREE.Mesh(forearmGeo, bearerSkinMat));

    holderGroup.add(bearer);

    // Pole anchored directly between the bearer's hands!
    const pivot = new THREE.Group();
    pivot.position.set(0.32, 1.05, 0);
    holderGroup.add(pivot);

    const poleMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.054, sInfo.poleH, 10), poleMat);
    poleMesh.position.y = sInfo.poleH * 0.5;
    pivot.add(poleMesh);
    flagsGroup.add(holderGroup);

    // High-resolution world-space cloth mesh (18x6) with crisp backlit textile sheen!
    const clothGeo = new THREE.PlaneGeometry(sInfo.w, sInfo.h, COLS - 1, ROWS - 1);
    const clothMat = new THREE.MeshStandardMaterial({
      map: mInfo.tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: mInfo.tex,
      emissiveIntensity: 0.16,
      side: THREE.DoubleSide,
      roughness: 0.62,
      metalness: 0.03,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    });
    const clothMesh = new THREE.Mesh(clothGeo, clothMat);
    clothMesh.frustumCulled = false;
    flagsGroup.add(clothMesh);

    const topNodes = [];
    const botNodes = [];
    const topVel = [];
    const botVel = [];
    const segW = sInfo.w / (COLS - 1);
    for (let c = 0; c < COLS; c++) {
      topNodes.push(new THREE.Vector3(pos.x + 0.32 + c * segW, pos.y + 1.05 + sInfo.poleH - 0.06, pos.z));
      botNodes.push(new THREE.Vector3(pos.x + 0.32 + c * segW, pos.y + 1.05 + sInfo.poleH - sInfo.h - 0.06, pos.z));
      topVel.push(new THREE.Vector3());
      botVel.push(new THREE.Vector3());
    }

    const entry = {
      id,
      row: pos.row,
      z: pos.z,
      motif: mInfo.id,
      sizeKey,
      poleH: sInfo.poleH,
      w: sInfo.w,
      h: sInfo.h,
      holderGroup,
      bTorso,
      pivot,
      poleMesh,
      clothMesh,
      clothGeo,
      clothMat,
      topNodes,
      botNodes,
      topVel,
      botVel,
      phase: id * 1.45,
    };
    flagEntries.push(entry);
    return entry;
  }

  function updateFlagBearer(id, patch) {
    const f = flagEntries.find((e) => e.id === id);
    if (!f) return;
    if (patch.row !== undefined || patch.z !== undefined) {
      const pos = standPosFromRowZ(patch.row ?? f.row, patch.z ?? f.z);
      f.row = pos.row;
      f.z = pos.z;
      f.holderGroup.position.set(pos.x, pos.y, pos.z);
      // Reset cloth nodes cleanly to new position so there is zero stretching jump
      const segW = f.w / (COLS - 1);
      for (let c = 0; c < COLS; c++) {
        f.topNodes[c].set(pos.x + 0.32 + c * segW, pos.y + 1.05 + f.poleH - 0.06, pos.z);
        f.botNodes[c].set(pos.x + 0.32 + c * segW, pos.y + 1.05 + f.poleH - f.h - 0.06, pos.z);
        f.topVel[c].set(0, 0, 0);
        f.botVel[c].set(0, 0, 0);
      }
    }
    if (patch.motif && MOTIFS[patch.motif]) {
      f.motif = patch.motif;
      f.clothMat.map = MOTIFS[patch.motif].tex;
      f.clothMat.emissiveMap = MOTIFS[patch.motif].tex;
      f.clothMat.needsUpdate = true;
    }
    if (patch.sizeKey && SIZE_PRESETS[patch.sizeKey]) {
      const sInfo = SIZE_PRESETS[patch.sizeKey];
      f.sizeKey = patch.sizeKey;
      f.poleH = sInfo.poleH;
      f.w = sInfo.w;
      f.h = sInfo.h;
      f.poleMesh.geometry.dispose();
      f.poleMesh.geometry = new THREE.CylinderGeometry(0.036, 0.054, sInfo.poleH, 10);
      f.poleMesh.position.y = sInfo.poleH * 0.5;
    }
  }

  function removeFlagBearer(id) {
    const idx = flagEntries.findIndex((e) => e.id === id);
    if (idx === -1) return;
    const f = flagEntries[idx];
    flagsGroup.remove(f.holderGroup);
    flagsGroup.remove(f.clothMesh);
    f.clothGeo.dispose();
    f.clothMat.dispose();
    flagEntries.splice(idx, 1);
  }

  function clearAllFlags() {
    while (flagEntries.length > 0) removeFlagBearer(flagEntries[0].id);
  }

  function getFlagList() {
    return flagEntries.map((f) => ({
      id: f.id,
      row: f.row,
      z: f.z,
      motif: f.motif,
      motifName: MOTIFS[f.motif].name,
      sizeKey: f.sizeKey,
    }));
  }

  // Start with the 2 MONUMENTAL XXL RCK FLAGS right in the heart of Mordelles Basse!
  addFlagBearer({ row: 4, z: -5.5, motif: '35ans', sizeKey: 'xxl' });
  addFlagBearer({ row: 4, z:  5.5, motif: 'blason', sizeKey: 'xxl' });

  const vTopAttach = new THREE.Vector3();
  const vBotAttach = new THREE.Vector3();
  const vDiff = new THREE.Vector3();
  const vWind = new THREE.Vector3();
  const vRowPos = new THREE.Vector3();

  function updateFlags(dt, elapsed, state) {
    const fCfg = state.flags;
    const enabled = fCfg.enabled;
    const mode = fCfg.animation || 'figure8';
    const speed = fCfg.speed ?? 1.0;
    const amp = fCfg.amplitude ?? 1.0;
    const wind = fCfg.wind ?? 0.55;
    const globalScale = fCfg.size ?? 1.0;
    const subSteps = 2;
    const subDt = Math.min(0.032, dt) / subSteps;

    for (const f of flagEntries) {
      f.holderGroup.visible = enabled;
      f.clothMesh.visible = enabled;
      if (!enabled) continue;

      f.pivot.scale.setScalar(globalScale);

      // 1) TRUE SMOOTH ULTRA FIGURE-8 (∞) POLE TRAJECTORY + BEARER TORSO LEAN
      const w = elapsed * (2.25 * speed) + f.phase;
      let rotX = 0;
      let rotZ = -0.22;

      if (mode === 'figure8') {
        rotX = Math.sin(w) * 0.74 * amp;
        rotZ = -0.30 + Math.sin(w * 2.0) * 0.36 * amp;
      } else if (mode === 'circle') {
        rotX = Math.sin(w) * 0.70 * amp;
        rotZ = -0.32 + Math.cos(w) * 0.44 * amp;
      } else if (mode === 'sweep') {
        rotX = Math.sin(w * 0.9) * 0.68 * amp;
        rotZ = -0.25 - Math.abs(Math.sin(w * 0.9)) * 0.16 * amp;
      } else if (mode === 'energetic') {
        rotX = Math.sin(w * 1.6) * 0.80 * amp;
        rotZ = -0.32 + Math.sin(w * 3.2) * 0.38 * amp;
      } else if (mode === 'wind') {
        rotX = Math.sin(elapsed * 0.85 + f.phase) * 0.08;
        rotZ = -0.18 + Math.cos(elapsed * 0.65 + f.phase) * 0.05;
      } else { // rest
        rotX = 0;
        rotZ = -0.05;
      }

      f.pivot.rotation.x = rotX;
      f.pivot.rotation.z = rotZ;
      // Flag-bearer torso naturally leans with the pole!
      f.bTorso.rotation.z = -rotX * 0.22;
      f.bTorso.rotation.x = Math.max(0, -rotZ * 0.25);
      f.holderGroup.updateMatrixWorld(true);

      const hScaled = f.h * globalScale;
      const wScaled = f.w * globalScale;
      const segW = wScaled / (COLS - 1);

      vTopAttach.set(0, f.poleH - 0.06, 0).applyMatrix4(f.pivot.matrixWorld);
      vBotAttach.set(0, f.poleH - f.h - 0.06, 0).applyMatrix4(f.pivot.matrixWorld);

      // 2) SUB-STEPPED 3D CLOTH CHAIN SIMULATION (ultra-silky, zero stiffness!)
      const gust = 0.78 + 0.32 * Math.sin(elapsed * 1.7 + f.phase) + 0.16 * Math.cos(elapsed * 3.9 + f.phase * 2.0);
      const windStrength = (mode === 'rest' ? 0.35 : (1.8 + wind * 9.5)) * gust;
      const gravity = mode === 'rest' ? 10.5 : 3.8;

      for (let st = 0; st < subSteps; st++) {
        f.topNodes[0].copy(vTopAttach);
        f.botNodes[0].copy(vBotAttach);

        for (let c = 1; c < COLS; c++) {
          const u = c / (COLS - 1);
          const flutter = Math.sin(elapsed * (7.2 + wind * 5.2) - c * 0.65 + f.phase) * (0.85 + wind * 2.1) * u;
          const vertWave = Math.cos(elapsed * 4.8 - c * 0.55 + f.phase) * (0.55 + wind * 1.1) * u;
          vWind.set(
            windStrength * 0.95,
            -gravity + vertWave,
            windStrength * 0.32 + flutter
          );

          const tv = f.topVel[c];
          tv.addScaledVector(vWind, subDt);
          tv.multiplyScalar(0.92);
          f.topNodes[c].addScaledVector(tv, subDt);

          const bv = f.botVel[c];
          bv.addScaledVector(vWind, subDt);
          bv.z += flutter * 0.3 * subDt;
          bv.multiplyScalar(0.91);
          f.botNodes[c].addScaledVector(bv, subDt);
        }

        // 4 constraint passes for crisp, realistic non-stretching cloth
        for (let iter = 0; iter < 4; iter++) {
          for (let c = 1; c < COLS; c++) {
            vDiff.subVectors(f.topNodes[c], f.topNodes[c - 1]);
            let d = vDiff.length() || 0.001;
            f.topNodes[c].copy(f.topNodes[c - 1]).addScaledVector(vDiff, segW / d);

            vDiff.subVectors(f.botNodes[c], f.botNodes[c - 1]);
            d = vDiff.length() || 0.001;
            f.botNodes[c].copy(f.botNodes[c - 1]).addScaledVector(vDiff, segW / d);

            vDiff.subVectors(f.botNodes[c], f.topNodes[c]);
            d = vDiff.length() || 0.001;
            const corr = ((d - hScaled) * 0.5) / d;
            f.topNodes[c].addScaledVector(vDiff, corr);
            f.botNodes[c].addScaledVector(vDiff, -corr);
          }
        }
      }

      // 3) UPDATE VERTICES + REAL SHADED NORMALS
      const posAttr = f.clothGeo.attributes.position;
      for (let r = 0; r < ROWS; r++) {
        const rv = r / (ROWS - 1);
        const billow = Math.sin(rv * Math.PI) * (0.18 + wind * 0.32);
        for (let c = 0; c < COLS; c++) {
          const vIdx = r * COLS + c;
          vRowPos.lerpVectors(f.topNodes[c], f.botNodes[c], rv);
          const u = c / (COLS - 1);
          vRowPos.z += billow * u * Math.sin(elapsed * 5.8 - c * 0.55 + f.phase);
          posAttr.setXYZ(vIdx, vRowPos.x, vRowPos.y, vRowPos.z);
        }
      }
      posAttr.needsUpdate = true;
      f.clothGeo.computeVertexNormals();
    }
  }

  return {
    MOTIFS,
    SIZE_PRESETS,
    flagsGroup,
    addFlagBearer,
    updateFlagBearer,
    removeFlagBearer,
    clearAllFlags,
    getFlagList,
    pickStandPositionFromPointer,
    updateFlags,
  };
}
