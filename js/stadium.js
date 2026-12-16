import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * Loads our independent Web-exported Roazhon Park GLB architecture and enhances it
 * with tactile procedural PBR concrete/metal bump maps, photorealistic mowed grass pitch,
 * HD Ligue 1 goals & fine nets, animated illuminated pitch-side LED boards, glazed dugouts,
 * glowing ROAZHON PARK facade sign, and 18 roof floodlight banks with volumetric lens halos!
 */
export async function loadRoazhonParkStadium(scene, onProgress) {
  const loader = new GLTFLoader();
  const stadiumGroup = new THREE.Group();
  stadiumGroup.name = 'RoazhonParkStadium';
  scene.add(stadiumGroup);

  const concreteBump = createConcreteNoiseTexture();

  const modelFiles = [
    { file: 'pitch.glb', label: 'Pelouse & Terrain', shadow: false, bump: false },
    { file: 'stand_mordelles.glb', label: 'Tribune Mordelles (Kop RCK)', shadow: true, bump: true },
    { file: 'stand_lorient.glb', label: 'Tribune Super U (Lorient)', shadow: true, bump: true },
    { file: 'stand_vilaine.glb', label: 'Tribune Vilaine', shadow: true, bump: true },
    { file: 'stand_rennes.glb', label: 'Tribune Ville de Rennes & Parcage', shadow: true, bump: true },
    { file: 'parcage_visiteurs_v2.glb', label: 'Parcage Visiteurs V2 (Verre & Acier)', shadow: false, bump: false },
    { file: 'corners_and_drums.glb', label: 'Quatre Virages & Tambours', shadow: true, bump: true },
    { file: 'corner_access.glb', label: 'Accès & Coursives', shadow: false, bump: true },
    { file: 'exterior_site.glb', label: 'Parvis & Abords', shadow: false, bump: true },
    { file: 'capo_estrade.glb', label: 'Estrade du Capo RCK', shadow: true, bump: false },
    { file: 'seats_mordelles.glb', label: 'Sièges Mordelles', shadow: false, bump: false, isSeats: true },
    { file: 'seats_lorient.glb', label: 'Sièges Super U', shadow: false, bump: false, isSeats: true },
    { file: 'seats_vilaine.glb', label: 'Sièges Vilaine', shadow: false, bump: false, isSeats: true },
    { file: 'seats_rennes.glb', label: 'Sièges Ville de Rennes', shadow: false, bump: false, isSeats: true },
  ];

  let loadedCount = 0;
  const loadOne = (item) =>
    new Promise((resolve) => {
      loader.load(
        `./assets/models/${item.file}`,
        (gltf) => {
          const obj = gltf.scene;
          obj.name = item.file.replace('.glb', '');
          obj.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = item.shadow;
              child.receiveShadow = !item.isSeats;
              if (child.material) {
                if (child.material.roughness !== undefined) {
                  child.material.roughness = Math.min(0.92, Math.max(0.28, child.material.roughness));
                }
                if (item.bump && child.material.isMeshStandardMaterial && !child.material.bumpMap) {
                  child.material.bumpMap = concreteBump;
                  child.material.bumpScale = 0.04;
                }
                child.material.envMapIntensity = 0.85;
              }
            }
          });
          stadiumGroup.add(obj);
          loadedCount++;
          onProgress?.(loadedCount / modelFiles.length, item.label);
          resolve(obj);
        },
        undefined,
        (err) => {
          console.warn(`Could not load ${item.file}:`, err);
          loadedCount++;
          onProgress?.(loadedCount / modelFiles.length, item.label);
          resolve(null);
        }
      );
    });

  for (let i = 0; i < modelFiles.length; i += 3) {
    await Promise.all(modelFiles.slice(i, i + 3).map(loadOne));
  }

  // ENHANCE 1: Photorealistic Mowed Grass Pitch Overlay
  const pitchTex = createMowedPitchTexture();
  const pitchMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(105, 68),
    new THREE.MeshStandardMaterial({
      map: pitchTex,
      roughness: 0.86,
      metalness: 0.02,
    })
  );
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.position.set(0, 0.06, 0);
  pitchMesh.receiveShadow = true;
  stadiumGroup.add(pitchMesh);

  // ENHANCE 2: HD Ligue 1 Goals & Fine Tensioned Nets at X = ±52.5m
  stadiumGroup.add(buildHDGoals());

  // ENHANCE 3: 4 SRFC Corner Flags
  stadiumGroup.add(buildCornerFlags());

  // ENHANCE 4: Pro Glazed Team Dugouts (Vilaine South touchline)
  stadiumGroup.add(buildGlazedDugouts());

  // ENHANCE 5: Animated Illuminated LED Pitch-Side Advertising Boards
  const ledController = buildAnimatedLEDBoards();
  stadiumGroup.add(ledController.group);

  // ENHANCE 6: Roof Floodlight Visual Banks + Volumetric Lens Halos
  const { optics: floodOptics, halos: floodHalos } = buildRoofFloodlightOptics(stadiumGroup);

  // ENHANCE 7: Glowing Exterior ROAZHON PARK Facade Sign & Red Architectural Roofline
  const facadeGlow = buildExteriorRoazhonSign(stadiumGroup);

  return {
    stadiumGroup,
    updateStadium(dt, elapsed, beatEnergy) {
      ledController.update(dt, elapsed, beatEnergy);
    },
    setFloodOpticsGlow(enabled) {
      floodOptics.forEach((m) => {
        m.material.emissiveIntensity = enabled ? 2.8 : 0.08;
      });
      floodHalos.forEach((sp) => {
        sp.visible = enabled;
      });
      facadeGlow.forEach((m) => {
        m.material.emissiveIntensity = enabled ? 1.8 : 0.25;
      });
    },
  };
}

function createConcreteNoiseTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6500; i++) {
    const v = 105 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

function createMowedPitchTexture() {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 1326;
  const ctx = c.getContext('2d');

  const stripes = 18;
  const sw = c.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#245c1f' : '#2e6f26';
    ctx.fillRect(i * sw, 0, sw + 1, c.height);
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.055)';
  for (let i = 0; i < 18000; i++) {
    ctx.fillRect(Math.random() * c.width, Math.random() * c.height, 2, 2);
  }

  const px = (mx) => ((mx + 52.5) / 105) * c.width;
  const py = (my) => ((my + 34) / 68) * c.height;
  ctx.strokeStyle = 'rgba(248, 250, 248, 0.94)';
  ctx.lineWidth = 4.5;

  ctx.strokeRect(px(-52.5) + 4, py(-34) + 4, c.width - 8, c.height - 8);
  ctx.beginPath();
  ctx.moveTo(px(0), py(-34));
  ctx.lineTo(px(0), py(34));
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(px(0), py(0), (9.15 / 105) * c.width, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(px(0), py(0), 6, 0, Math.PI * 2);
  ctx.fill();

  for (const s of [-1, 1]) {
    const x0 = s === -1 ? px(-52.5) : px(52.5 - 16.5);
    const pw = (16.5 / 105) * c.width;
    const ph = (40.32 / 68) * c.height;
    ctx.strokeRect(x0, py(-20.16), pw, ph);

    const gx0 = s === -1 ? px(-52.5) : px(52.5 - 5.5);
    const gw = (5.5 / 105) * c.width;
    const gh = (18.32 / 68) * c.height;
    ctx.strokeRect(gx0, py(-9.16), gw, gh);

    ctx.beginPath();
    ctx.arc(px(s * (52.5 - 11)), py(0), 5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

function buildHDGoals() {
  const grp = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.25, metalness: 0.45 });
  const stanchionMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.4, metalness: 0.7 });

  const nc = document.createElement('canvas');
  nc.width = 128;
  nc.height = 128;
  const nctx = nc.getContext('2d');
  nctx.strokeStyle = 'rgba(240, 244, 248, 0.85)';
  nctx.lineWidth = 3;
  for (let i = 0; i <= 128; i += 16) {
    nctx.beginPath(); nctx.moveTo(i, 0); nctx.lineTo(i, 128); nctx.stroke();
    nctx.beginPath(); nctx.moveTo(0, i); nctx.lineTo(128, i); nctx.stroke();
  }
  const netTex = new THREE.CanvasTexture(nc);
  netTex.wrapS = netTex.wrapT = THREE.RepeatWrapping;
  netTex.repeat.set(7, 2.5);
  const netMat = new THREE.MeshBasicMaterial({
    map: netTex,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  for (const side of [-1, 1]) {
    const g = new THREE.Group();
    const gx = side * 52.5;
    const depth = side * 2.2;
    for (const pz of [-3.66, 3.66]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 2.44, 12), postMat);
      post.position.set(gx, 1.22, pz);
      post.castShadow = true;
      g.add(post);

      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.44, 8), stanchionMat);
      st.position.set(gx + depth, 1.22, pz);
      g.add(st);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 7.45, 12), postMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(gx, 2.44, 0);
    bar.castShadow = true;
    g.add(bar);

    const backNet = new THREE.Mesh(new THREE.PlaneGeometry(7.32, 2.44), netMat);
    backNet.rotation.y = Math.PI / 2;
    backNet.position.set(gx + depth, 1.22, 0);
    g.add(backNet);

    const topNet = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 7.32), netMat);
    topNet.rotation.x = Math.PI / 2;
    topNet.position.set(gx + depth * 0.5, 2.44, 0);
    g.add(topNet);

    for (const pz of [-3.66, 3.66]) {
      const sNet = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.44), netMat);
      sNet.position.set(gx + depth * 0.5, 1.22, pz);
      g.add(sNet);
    }
    grp.add(g);
  }
  return grp;
}

function buildCornerFlags() {
  const grp = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.4 });
  const flagMat = new THREE.MeshStandardMaterial({ color: 0xe1001a, side: THREE.DoubleSide, roughness: 0.6 });
  for (const sx of [-52.5, 52.5]) {
    for (const sz of [-34, 34]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.55, 8), poleMat);
      pole.position.set(sx, 0.78, sz);
      grp.add(pole);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), flagMat);
      cloth.position.set(sx + (sx < 0 ? 0.21 : -0.21), 1.38, sz);
      grp.add(cloth);
    }
  }
  return grp;
}

function buildGlazedDugouts() {
  const grp = new THREE.Group();
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xaad4ff,
    roughness: 0.1,
    metalness: 0.05,
    transmission: 0.65,
    transparent: true,
    opacity: 0.45,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x16181e, roughness: 0.4, metalness: 0.7 });
  const seatRed = new THREE.MeshStandardMaterial({ color: 0xd80018, roughness: 0.45 });

  for (const bx of [-16, 16]) {
    const dg = new THREE.Group();
    dg.position.set(bx, 0, 37.6);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.12, 2.1), glassMat);
    canopy.position.set(0, 2.25, 0);
    dg.add(canopy);
    const back = new THREE.Mesh(new THREE.BoxGeometry(10.5, 2.2, 0.08), glassMat);
    back.position.set(0, 1.1, 1.0);
    dg.add(back);
    const base = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.16, 2.2), frameMat);
    base.position.set(0, 0.08, 0);
    dg.add(base);
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.95, 0.55), seatRed);
      s.position.set(-4.0 + i * 1.15, 0.62, 0.45);
      dg.add(s);
    }
    grp.add(dg);
  }
  return grp;
}

function buildAnimatedLEDBoards() {
  const grp = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c80016';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#0e0e12';
  ctx.fillRect(0, 0, c.width, 14);
  ctx.fillRect(0, c.height - 14, c.width, 14);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 58px Montserrat, Arial, sans-serif';
  ctx.textBaseline = 'middle';
  const msg = 'ROAZHON PARK  •  ROAZHON CELTIC KOP 1991  •  TOUT DONNER POUR LE STADE RENNAIS  •  ';
  ctx.fillText(msg + msg, 20, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex,
    emissiveIntensity: 1.0,
    roughness: 0.3,
  });

  const configs = [
    { pos: [-56.8, 0.58, 0], rotY: Math.PI / 2, len: 68 },
    { pos: [56.8, 0.58, 0], rotY: -Math.PI / 2, len: 68 },
    { pos: [0, 0.58, -37.2], rotY: 0, len: 106 },
    { pos: [0, 0.58, 37.2], rotY: Math.PI, len: 106 },
  ];
  for (const cfg of configs) {
    const board = new THREE.Mesh(new THREE.PlaneGeometry(cfg.len, 1.05), mat);
    board.position.set(...cfg.pos);
    board.rotation.y = cfg.rotY;
    grp.add(board);
  }

  return {
    group: grp,
    update(dt, _elapsed, beatEnergy) {
      tex.offset.x += dt * 0.085;
      mat.emissiveIntensity = 0.88 + beatEnergy * 0.6;
    },
  };
}

function buildRoofFloodlightOptics(parent) {
  const optics = [];
  const halos = [];

  // Soft volumetric lens-flare halo sprite texture
  const hc = document.createElement('canvas');
  hc.width = 128;
  hc.height = 128;
  const hctx = hc.getContext('2d');
  const hGrad = hctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  hGrad.addColorStop(0, 'rgba(255,255,255,0.85)');
  hGrad.addColorStop(0.3, 'rgba(220,235,255,0.28)');
  hGrad.addColorStop(1, 'rgba(200,220,255,0)');
  hctx.fillStyle = hGrad;
  hctx.fillRect(0, 0, 128, 128);
  const haloTex = new THREE.CanvasTexture(hc);

  const geo = new THREE.BoxGeometry(3.4, 0.85, 0.45);
  const positions = [
    [-45, 23.5, -39.2, 0], [-30, 23.5, -39.2, 0], [-15, 23.5, -39.2, 0], [0, 23.5, -39.2, 0],
    [15, 23.5, -39.2, 0], [30, 23.5, -39.2, 0], [45, 23.5, -39.2, 0],
    [-36, 17.7, 39.2, Math.PI], [-18, 17.7, 39.2, Math.PI], [0, 17.7, 39.2, Math.PI],
    [18, 17.7, 39.2, Math.PI], [36, 17.7, 39.2, Math.PI],
    [-59.2, 19.6, -20, Math.PI / 2], [-59.2, 19.6, 0, Math.PI / 2], [-59.2, 19.6, 20, Math.PI / 2],
    [59.2, 19.6, -20, -Math.PI / 2], [59.2, 19.6, 0, -Math.PI / 2], [59.2, 19.6, 20, -Math.PI / 2],
  ];
  for (const [x, y, z, ry] of positions) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0xf8fbff),
      emissiveIntensity: 2.6,
      roughness: 0.2,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    parent.add(m);
    optics.push(m);

    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    sp.position.set(x, y, z);
    sp.scale.set(9.5, 9.5, 1);
    parent.add(sp);
    halos.push(sp);
  }
  return { optics, halos };
}

function buildExteriorRoazhonSign(parent) {
  const glowMeshes = [];
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0e0e14';
  ctx.fillRect(0, 0, 1024, 192);
  ctx.fillStyle = '#e1001a';
  ctx.fillRect(0, 0, 1024, 12);
  ctx.fillRect(0, 180, 1024, 12);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 104px Montserrat, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ROAZHON PARK', 512, 98);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex,
    emissiveIntensity: 1.8,
    roughness: 0.3,
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(34, 6.2), mat);
  sign.position.set(-90.2, 12.0, 0);
  sign.rotation.y = -Math.PI / 2;
  parent.add(sign);
  glowMeshes.push(sign);

  // Subtle crimson LED architectural roofline strip along West Mordelles facade
  const stripMat = new THREE.MeshStandardMaterial({
    color: 0xe1001a,
    emissive: new THREE.Color(0xe1001a),
    emissiveIntensity: 1.8,
  });
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.45, 76), stripMat);
  strip.position.set(-90.0, 20.6, 0);
  parent.add(strip);
  glowMeshes.push(strip);

  return glowMeshes;
}
