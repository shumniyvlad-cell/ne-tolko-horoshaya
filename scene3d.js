/* ==========================================================================
   Three.js 60fps 3D Sculpture — «Раскол и Сборка»
   Фарфоровая сфера-оболочка («хорошая девочка») плавно раскрывается на две
   обсидианово-платиновые половины, открывая огранённый нефритовый кристалл.
   Ноль CSS-reflow, чистый GPU WebGL + spring damping.
   ========================================================================== */
import * as THREE from './vendor/three.module.min.js';

export function initHero3D(canvas, onStateChange) {
  if (!canvas) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, 0.08, 6.2);

  // --- Procedural Luxury Studio Environment (gives crisp specular reflections) ---
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x071418);

  const panelGeo = new THREE.PlaneGeometry(10, 6);
  const lightPanels = [
    { pos: [6, 5, 6], rot: [0, -0.7, 0], color: 0xffffff, scale: [1.1, 1.1, 1] },
    { pos: [-7, 2, 4], rot: [0, 1.0, 0], color: 0x3be0be, scale: [0.9, 1.3, 1] },
    { pos: [0, 8, -2], rot: [1.4, 0, 0], color: 0xdff2ee, scale: [1.4, 0.8, 1] },
    { pos: [0, -6, 3], rot: [-1.2, 0, 0], color: 0x0e343c, scale: [1.5, 1.0, 1] },
    { pos: [5, -2, -6], rot: [0, -2.5, 0], color: 0x76f5db, scale: [0.8, 0.8, 1] }
  ];
  lightPanels.forEach((p) => {
    const m = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: p.color, side: THREE.DoubleSide }));
    m.position.set(...p.pos);
    m.rotation.set(...p.rot);
    m.scale.set(...p.scale);
    envScene.add(m);
  });
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;
  pmrem.dispose();

  // --- Studio Lights ---
  const ambient = new THREE.AmbientLight(0xd9ebe7, 0.55);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
  keyLight.position.set(4.5, 5.5, 6);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x3be0be, 1.9);
  rimLight.position.set(-5.5, 1.5, -3.5);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0x88b4be, 0.9);
  fillLight.position.set(-3, -4, 4);
  scene.add(fillLight);

  const coreGlowLight = new THREE.PointLight(0x3be0be, 0.0, 9, 1.6);
  coreGlowLight.position.set(0, 0, 0);
  scene.add(coreGlowLight);

  // --- Master Sculpture Group ---
  const root = new THREE.Group();
  scene.add(root);

  // Colors for smooth porcelain -> petrol-obsidian morph
  const colPorcelain = new THREE.Color(0xf0efe9);
  const colObsidian = new THREE.Color(0x0b1f25);

  const shellOuterMat = new THREE.MeshPhysicalMaterial({
    color: colPorcelain.clone(),
    roughness: 0.32,
    metalness: 0.08,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
    reflectivity: 0.9,
    side: THREE.FrontSide
  });

  const shellInnerMat = new THREE.MeshStandardMaterial({
    color: 0xd4e2e5,
    roughness: 0.18,
    metalness: 0.92,
    side: THREE.BackSide
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xe6f2f0,
    roughness: 0.15,
    metalness: 0.95
  });

  function buildHemisphere(isRight) {
    const g = new THREE.Group();
    const radius = 1.46;
    // x = -R*cos(phi)*sin(theta):
    // phi in [-PI/2, +PI/2] -> cos(phi) >= 0 -> x <= 0 (left half)
    // phi in [+PI/2, 3*PI/2] -> cos(phi) <= 0 -> x >= 0 (right half)
    const phiStart = isRight ? Math.PI / 2 : -Math.PI / 2;

    // Outer sculpted shell
    const outerGeo = new THREE.SphereGeometry(radius, 64, 48, phiStart, Math.PI, 0, Math.PI);
    const outerMesh = new THREE.Mesh(outerGeo, shellOuterMat);
    g.add(outerMesh);

    // Inner metallic platinum lining
    const innerGeo = new THREE.SphereGeometry(radius * 0.93, 48, 36, phiStart, Math.PI, 0, Math.PI);
    const innerMesh = new THREE.Mesh(innerGeo, shellInnerMat);
    g.add(innerMesh);

    // Precision platinum bevel rim lying cleanly on the x=0 (YZ) cut plane
    const rimGeo = new THREE.TorusGeometry(radius * 0.965, 0.052, 24, 96);
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.rotation.y = Math.PI / 2;
    g.add(rimMesh);

    // Thin glowing emerald inner hairline accent along the cut
    const glowRimGeo = new THREE.TorusGeometry(radius * 0.93, 0.014, 12, 96);
    const glowRimMat = new THREE.MeshBasicMaterial({ color: 0x3ce0be });
    const glowRim = new THREE.Mesh(glowRimGeo, glowRimMat);
    glowRim.rotation.y = Math.PI / 2;
    g.add(glowRim);

    return g;
  }

  const leftShell = buildHemisphere(false);
  const rightShell = buildHemisphere(true);
  // Slight diagonal artistic split angle
  const shellsPivot = new THREE.Group();
  shellsPivot.rotation.z = -0.22;
  shellsPivot.add(leftShell, rightShell);
  root.add(shellsPivot);

  // --- Faceted Emerald-Jade Crystal Core ---
  const coreGroup = new THREE.Group();

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x16c9a2,
    emissive: 0x0d7c65,
    emissiveIntensity: 0.65,
    roughness: 0.08,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    flatShading: true
  });
  const crystalGeo = new THREE.OctahedronGeometry(0.84, 1);
  const crystal = new THREE.Mesh(crystalGeo, crystalMat);
  coreGroup.add(crystal);

  // Inner luminous heart
  const heartMat = new THREE.MeshBasicMaterial({
    color: 0x5ff7d8,
    transparent: true,
    opacity: 0.85
  });
  const heart = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 0), heartMat);
  coreGroup.add(heart);

  // Wireframe crystalline facets accent
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x7efbe2,
    wireframe: true,
    transparent: true,
    opacity: 0.24
  });
  const crystalWire = new THREE.Mesh(new THREE.OctahedronGeometry(0.84, 1), wireMat);
  coreGroup.add(crystalWire);

  root.add(coreGroup);

  // --- Orbital Platinum & Jade Halo Rings ---
  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(1.92, 0.012, 16, 128),
    new THREE.MeshStandardMaterial({ color: 0x9ef5e2, metalness: 0.9, roughness: 0.16, transparent: true, opacity: 0.55 })
  );
  ring1.rotation.set(1.18, 0.3, 0);

  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(2.26, 0.008, 12, 128),
    new THREE.MeshStandardMaterial({ color: 0xe4eceb, metalness: 0.92, roughness: 0.2, transparent: true, opacity: 0.35 })
  );
  ring2.rotation.set(-0.85, 0.5, 0.4);

  root.add(ring1, ring2);

  // --- Floating Luminous Micro-Particles ---
  const pCount = 180;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    const r = 1.85 + Math.random() * 2.4;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    pPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    pPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    pPos[i * 3 + 2] = r * Math.cos(phi);
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0x56f0d0,
    size: 0.032,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  // --- Interactive State (Zero-Reflow Spring Damped) ---
  let targetOpen = 0.62;   // 0 = sealed porcelain facade, 1 = fully opened obsidian + jade core
  let currentOpen = 0.52;
  let rotY = 0.22;
  let rotX = 0.12;
  let targetRotY = 0.22;
  let targetRotX = 0.12;
  let pointerHoverX = 0;
  let pointerHoverY = 0;
  let isPointerDown = false;
  let lastX = 0;
  let lastY = 0;
  let isVisible = true;

  // Direct 3D orbit drag on canvas
  canvas.addEventListener('pointerdown', (e) => {
    isPointerDown = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    pointerHoverX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    pointerHoverY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    if (!isPointerDown) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    targetRotY += dx * 0.008;
    targetRotX = Math.max(-0.65, Math.min(0.65, targetRotX + dy * 0.006));
  });
  canvas.addEventListener('pointerup', () => { isPointerDown = false; });
  canvas.addEventListener('pointercancel', () => { isPointerDown = false; });

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    camera.aspect = w / h;
    // Slightly pull camera back on narrow portrait screens so full sculpture fits beautifully
    camera.position.z = w < 640 ? 7.2 : 6.1;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Pause rendering when hero is off-screen
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      (entries) => { isVisible = entries[0].isIntersecting; },
      { threshold: 0.01 }
    ).observe(canvas);
  }

  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    if (!isVisible) return;

    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    // Silky spring damping
    currentOpen += (targetOpen - currentOpen) * Math.min(1, dt * 7.5);
    if (!isPointerDown) {
      targetRotY += dt * 0.14;
    }
    rotY += (targetRotY + pointerHoverX * 0.28 - rotY) * Math.min(1, dt * 5.5);
    rotX += (targetRotX + pointerHoverY * 0.18 - rotX) * Math.min(1, dt * 5.5);

    // Master levitation & rotation
    root.position.y = Math.sin(t * 1.15) * 0.09;
    root.rotation.y = rotY;
    root.rotation.x = rotX;

    // Split two shells cleanly apart left & right to reveal the emerald crystal
    const gap = currentOpen * 1.08;
    leftShell.position.x = -gap;
    rightShell.position.x = gap;
    leftShell.rotation.z = currentOpen * 0.22;
    rightShell.rotation.z = -currentOpen * 0.22;

    // Morph outer shell material: matte white porcelain (0) -> glossy dark petrol-obsidian (1)
    shellOuterMat.color.lerpColors(colPorcelain, colObsidian, Math.pow(currentOpen, 0.85));
    shellOuterMat.roughness = 0.34 - currentOpen * 0.21;
    shellOuterMat.metalness = 0.06 + currentOpen * 0.34;

    // Emerald crystal core grows & lights up as shell opens
    const cScale = 0.38 + currentOpen * 0.72;
    coreGroup.scale.setScalar(cScale);
    crystal.rotation.y = -t * 0.55;
    crystal.rotation.x = t * 0.28;
    crystalWire.rotation.y = t * 0.38;
    heart.scale.setScalar(0.92 + Math.sin(t * 2.8) * 0.08);

    crystalMat.emissiveIntensity = 0.18 + currentOpen * 0.85;
    coreGlowLight.intensity = currentOpen * 7.5;

    // Orbital rings expand & breathe
    const rScale = 0.82 + currentOpen * 0.32;
    ring1.scale.setScalar(rScale);
    ring2.scale.setScalar(0.86 + currentOpen * 0.28);
    ring1.rotation.z = t * 0.22;
    ring2.rotation.y = -t * 0.16;
    ring1.material.opacity = 0.18 + currentOpen * 0.52;
    ring2.material.opacity = 0.14 + currentOpen * 0.34;

    // Particles drift gently
    particles.rotation.y = t * 0.06;
    particles.rotation.x = Math.sin(t * 0.2) * 0.08;
    pMat.opacity = 0.22 + currentOpen * 0.58;

    if (onStateChange) onStateChange(currentOpen);
    renderer.render(scene, camera);
  }

  animate();

  return {
    setOpen(val) {
      targetOpen = Math.max(0, Math.min(1, val));
    },
    getOpen() {
      return targetOpen;
    }
  };
}
