import * as THREE from 'three';

/**
 * Creates the core Three.js Renderer, Scene, Sky Dome, Environment Terrain,
 * Drifting Clouds, Rennes Horizon Silhouette, and Day/Sunset/Night Lighting Rig.
 */
export function createStadiumScene(container) {
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth < 768;

  const renderer = new THREE.WebGLRenderer({
    antialias: !isMobile,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.25 : 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b1020, 0.0018);

  const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.25, 1600);
  camera.position.set(-64.5, 4.8, 0.5);

  // 1) Procedural Gradient Sky Dome with Stars at Night
  const skyGeo = new THREE.SphereGeometry(750, 32, 20);
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(0x050914) },
    uHorizonColor: { value: new THREE.Color(0x16223a) },
    uBottomColor: { value: new THREE.Color(0x090d16) },
    uStarIntensity: { value: 0.9 },
    uTime: { value: 0 },
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      uniform float uStarIntensity;
      uniform float uTime;
      varying vec3 vWorldPos;
      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = dir.y;
        vec3 col = h >= 0.0
          ? mix(uHorizonColor, uTopColor, pow(clamp(h, 0.0, 1.0), 0.55))
          : mix(uHorizonColor, uBottomColor, clamp(-h * 3.0, 0.0, 1.0));
        if (h > 0.08 && uStarIntensity > 0.05) {
          vec3 grid = floor(dir * 260.0);
          float s = hash(grid);
          if (s > 0.9965) {
            float twinkle = 0.65 + 0.35 * sin(uTime * 2.5 + s * 60.0);
            col += vec3(0.92, 0.95, 1.0) * twinkle * uStarIntensity * smoothstep(0.08, 0.35, h);
          }
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // 2) Drifting Volumetric Cloud Ring
  const cloudGroup = new THREE.Group();
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = 128;
  cloudCanvas.height = 128;
  const cctx = cloudCanvas.getContext('2d');
  const grad = cctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(255,255,255,0.45)');
  grad.addColorStop(0.5, 'rgba(220,230,255,0.18)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  cctx.fillStyle = grad;
  cctx.fillRect(0, 0, 128, 128);
  const cloudTex = new THREE.CanvasTexture(cloudCanvas);
  const cloudMat = new THREE.SpriteMaterial({
    map: cloudTex,
    color: 0x3b4868,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  for (let i = 0; i < 28; i++) {
    const sp = new THREE.Sprite(cloudMat);
    const ang = (i / 28) * Math.PI * 2 + Math.random() * 0.2;
    const rad = 260 + Math.random() * 240;
    sp.position.set(Math.cos(ang) * rad, 110 + Math.random() * 65, Math.sin(ang) * rad);
    const sc = 95 + Math.random() * 110;
    sp.scale.set(sc * 1.9, sc * 0.7, 1);
    cloudGroup.add(sp);
  }
  scene.add(cloudGroup);

  // 3) Ground Surroundings + Rennes Urban Horizon & Trees (Stadium never floats in void!)
  const envGroup = new THREE.Group();
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x1d261c,
    roughness: 0.94,
    metalness: 0.02,
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(720, 48), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.35;
  ground.receiveShadow = true;
  envGroup.add(ground);

  // Route de Lorient asphalt strip (North side, Z = -86m) + Parvis West Plaza
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x22252b, roughness: 0.88 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(520, 18), asphaltMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, -0.22, -92);
  road.receiveShadow = true;
  envGroup.add(road);

  const parvis = new THREE.Mesh(
    new THREE.PlaneGeometry(58, 130),
    new THREE.MeshStandardMaterial({ color: 0x383b42, roughness: 0.85 })
  );
  parvis.rotation.x = -Math.PI / 2;
  parvis.position.set(-116, -0.18, 0);
  parvis.receiveShadow = true;
  envGroup.add(parvis);

  // Animated La Vilaine River (South side, Z = +92m)
  const riverMat = new THREE.MeshStandardMaterial({
    color: 0x102a38,
    roughness: 0.16,
    metalness: 0.65,
  });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(680, 34), riverMat);
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, -0.20, 102);
  envGroup.add(river);

  // Distant Rennes Urban Skyline & Instanced Trees around the stadium perimeter
  const bldgGeo = new THREE.BoxGeometry(1, 1, 1);
  const bldgMat = new THREE.MeshStandardMaterial({ color: 0x262932, roughness: 0.85, metalness: 0.1 });
  const bldgMesh = new THREE.InstancedMesh(bldgGeo, bldgMat, 90);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 90; i++) {
    const ang = (i / 90) * Math.PI * 2;
    const dist = 175 + (i % 5) * 42 + Math.random() * 25;
    const w = 14 + Math.random() * 18;
    const h = 8 + Math.random() * 22;
    const d = 12 + Math.random() * 16;
    dummy.position.set(Math.cos(ang) * dist, h * 0.5 - 0.3, Math.sin(ang) * dist);
    dummy.rotation.set(0, ang + Math.random() * 0.4, 0);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    bldgMesh.setMatrixAt(i, dummy.matrix);
  }
  envGroup.add(bldgMesh);

  // Instanced Trees along La Vilaine & Route de Lorient
  const treeCanopy = new THREE.InstancedMesh(
    new THREE.ConeGeometry(3.2, 8.5, 7),
    new THREE.MeshStandardMaterial({ color: 0x1b3b22, roughness: 0.9 }),
    120
  );
  for (let i = 0; i < 120; i++) {
    const side = i < 60 ? 1 : -1;
    const x = -220 + (i % 60) * 7.5 + (Math.random() - 0.5) * 2.5;
    const z = side === 1 ? (82 + Math.random() * 7) : (-78 - Math.random() * 6);
    const sc = 0.75 + Math.random() * 0.65;
    dummy.position.set(x, 4.5 * sc, z);
    dummy.rotation.set(0, Math.random() * 6, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    treeCanopy.setMatrixAt(i, dummy.matrix);
  }
  envGroup.add(treeCanopy);
  scene.add(envGroup);

  // 4) Lighting Rig (Sun/Moon + Hemisphere + 8 Stadium Roof Floodlights)
  const hemiLight = new THREE.HemisphereLight(0x8aa8e8, 0x1a1e26, 0.45);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xd8e6ff, 0.75);
  sunLight.position.set(-70, 95, -60);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 320;
  sunLight.shadow.camera.left = -110;
  sunLight.shadow.camera.right = 110;
  sunLight.shadow.camera.top = 110;
  sunLight.shadow.camera.bottom = -110;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Stadium Night Floodlights mounted at exact roof heights illuminating pitch & Kop!
  const stadiumFloods = [];
  const floodCoords = [
    [-35, 24.5, -39, -20, 0, 5],
    [ 35, 24.5, -39,  20, 0, 5],
    [-35, 18.5,  39, -20, 0, -5],
    [ 35, 18.5,  39,  20, 0, -5],
    [-59, 20.5,   0, -15, 0, 0],
    [ 59, 20.5,   0,  15, 0, 0],
  ];
  for (const [fx, fy, fz, tx, ty, tz] of floodCoords) {
    const sl = new THREE.SpotLight(0xf6f9ff, 1800, 170, Math.PI * 0.42, 0.55, 1.35);
    sl.position.set(fx, fy, fz);
    sl.target.position.set(tx, ty, tz);
    scene.add(sl);
    scene.add(sl.target);
    stadiumFloods.push(sl);
  }

  // Warm Kop ambient fill light so the RCK supporters & flags read crisply at night
  const kopLight = new THREE.PointLight(0xffebe8, 95, 58, 1.5);
  kopLight.position.set(-56, 13, 0);
  scene.add(kopLight);

  const TIME_PRESETS = {
    day: {
      top: 0x2b6cb8,
      horizon: 0xa4c8ec,
      bottom: 0x5c7a62,
      fog: 0x9abbe0,
      fogDensity: 0.0011,
      stars: 0.0,
      cloudCol: 0xffffff,
      cloudOp: 0.55,
      hemiSky: 0xdbeeff,
      hemiGnd: 0x3b4d38,
      hemiInt: 1.05,
      sunCol: 0xfff8ea,
      sunInt: 2.35,
      sunPos: [-65, 115, -55],
      floodInt: 0,
      kopInt: 12,
      exposure: 1.05,
    },
    sunset: {
      top: 0x1d254f,
      horizon: 0xe86c3a,
      bottom: 0x291a1e,
      fog: 0x6b3a3a,
      fogDensity: 0.0015,
      stars: 0.25,
      cloudCol: 0xff9f6e,
      cloudOp: 0.45,
      hemiSky: 0xffad82,
      hemiGnd: 0x2c1d24,
      hemiInt: 0.78,
      sunCol: 0xff8040,
      sunInt: 1.95,
      sunPos: [-130, 32, -45],
      floodInt: 360,
      kopInt: 38,
      exposure: 1.02,
    },
    night: {
      top: 0x050914,
      horizon: 0x152036,
      bottom: 0x080c14,
      fog: 0x0b101e,
      fogDensity: 0.0016,
      stars: 0.95,
      cloudCol: 0x324062,
      cloudOp: 0.28,
      hemiSky: 0x5d78b8,
      hemiGnd: 0x161922,
      hemiInt: 0.52,
      sunCol: 0x9cb8f0,
      sunInt: 0.42,
      sunPos: [-50, 95, -50],
      floodInt: 680,
      kopInt: 62,
      exposure: 1.0,
    },
  };

  let currentTimeMode = 'night';
  function setTimeOfDay(mode) {
    const p = TIME_PRESETS[mode] || TIME_PRESETS.night;
    currentTimeMode = mode;
    skyUniforms.uTopColor.value.setHex(p.top);
    skyUniforms.uHorizonColor.value.setHex(p.horizon);
    skyUniforms.uBottomColor.value.setHex(p.bottom);
    skyUniforms.uStarIntensity.value = p.stars;
    scene.fog.color.setHex(p.fog);
    scene.fog.density = p.fogDensity;
    cloudMat.color.setHex(p.cloudCol);
    cloudMat.opacity = p.cloudOp;
    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGnd);
    hemiLight.intensity = p.hemiInt;
    sunLight.color.setHex(p.sunCol);
    sunLight.intensity = p.sunInt;
    sunLight.position.set(...p.sunPos);
    stadiumFloods.forEach((sl) => (sl.intensity = p.floodInt));
    kopLight.intensity = p.kopInt;
    renderer.toneMappingExposure = p.exposure;
    renderer.shadowMap.needsUpdate = true;
  }

  setTimeOfDay('night');

  function setQuality(level) {
    if (level === 'mobile') {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.0));
      renderer.shadowMap.enabled = false;
      sunLight.castShadow = false;
    } else if (level === 'high') {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.shadowMap.enabled = true;
      sunLight.castShadow = true;
      renderer.shadowMap.needsUpdate = true;
    } else {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.0));
      renderer.shadowMap.enabled = true;
      sunLight.castShadow = true;
      renderer.shadowMap.needsUpdate = true;
    }
  }

  function updateEnvironment(dt, elapsed) {
    skyUniforms.uTime.value = elapsed;
    cloudGroup.rotation.y += dt * 0.004;
    // Subtle water shimmer on La Vilaine
    riverMat.roughness = 0.14 + 0.05 * Math.sin(elapsed * 1.4);
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  return {
    renderer,
    scene,
    camera,
    stadiumFloods,
    kopLight,
    setTimeOfDay,
    getTimeOfDay: () => currentTimeMode,
    setQuality,
    updateEnvironment,
    isMobile,
  };
}
