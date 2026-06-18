/**
 * Vision & Mission — mini carousel 2 hành tinh (cùng phong cách hero)
 */
import * as THREE from 'three';

const VISION_META = [
  { planet: 'earth', glow: '#5599ff', labelKey: 'labelEarth' },
  { planet: 'venus', glow: '#ffcc88', labelKey: 'labelVenus' },
];

const VISION_I18N = {
  vi: {
    labelEarth: 'Trái Đất · Tầm nhìn',
    labelVenus: 'Sao Kim · Sứ mệnh',
    titles: ['Tầm nhìn', 'Sứ mệnh'],
    descs: [
      'Trở thành tập đoàn công nghệ hàng đầu Đông Nam Á, dẫn dắt chuyển đổi số và phát triển bền vững trên phạm vi toàn cầu.',
      'Ứng dụng công nghệ tiên tiến — AI, IoT, Blockchain — để giải quyết các bài toán quốc gia và quốc tế về logistics, nông nghiệp, bất động sản và tuân thủ.',
    ],
  },
  en: {
    labelEarth: 'Earth · Vision',
    labelVenus: 'Venus · Mission',
    titles: ['Vision', 'Mission'],
    descs: [
      'To become Southeast Asia\'s leading technology group, driving digital transformation and sustainable development globally.',
      'Apply advanced technology — AI, IoT, Blockchain — to solve national and international challenges in logistics, agriculture, real estate and compliance.',
    ],
  },
};

function getVisionLang() {
  return localStorage.getItem('gdat-lang') || 'vi';
}

function getVisionItems() {
  const pack = VISION_I18N[getVisionLang()] || VISION_I18N.vi;
  return VISION_META.map((meta, i) => ({
    title: pack.titles[i],
    label: pack[meta.labelKey],
    desc: pack.descs[i],
    planet: meta.planet,
    glow: meta.glow,
  }));
}

function noise2(lon, lat, seed) {
  return (
    Math.sin(lon * 3.1 + seed) * 0.35 +
    Math.sin(lon * 7.3 + lat * 4.2 + seed * 2) * 0.25 +
    Math.sin(lat * 11.5 + seed * 1.7) * 0.2
  );
}

function mix(c1, c2, t) {
  return [
    c1[0] + (c2[0] - c1[0]) * t,
    c1[1] + (c2[1] - c1[1]) * t,
    c1[2] + (c2[2] - c1[2]) * t,
  ];
}

function createPlanetTexture(type) {
  const W = 512, H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const d = img.data;

  for (let y = 0; y < H; y++) {
    const lat = Math.PI / 2 - (y / H) * Math.PI;
    for (let x = 0; x < W; x++) {
      const lon = (x / W) * Math.PI * 2 - Math.PI;
      let rgb;
      if (type === 'earth') {
        const n = noise2(lon, lat, 1.2);
        const land = n > 0.05;
        rgb = land ? mix([100, 75, 40], [34, 120, 55], 0.6) : [20, 80, 160];
        if (Math.abs(lat) > 1.2) rgb = mix(rgb, [230, 240, 250], 0.85);
      } else {
        const swirl = Math.sin(lon * 3 + lat * 5 + noise2(lon, lat, 0.5) * 2) * 0.5 + 0.5;
        rgb = mix([210, 170, 90], [240, 210, 130], swirl);
      }
      const i = (y * W + x) * 4;
      d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function initVisionShowcase(wrap) {
  if (!wrap) return null;

  const titleEl = document.getElementById('visionTitle');
  const descEl = document.getElementById('visionDesc');
  const labelEl = document.getElementById('visionLabel');
  const dotsEl = document.getElementById('visionDots');
  const btnPrev = document.getElementById('visionPrev');
  const btnNext = document.getElementById('visionNext');
  const section = document.getElementById('vision');

  const COUNT = VISION_META.length;
  const RADIUS = 4.2;
  const STEP = (Math.PI * 2) / COUNT;
  const ORBIT_TILT = THREE.MathUtils.degToRad(18);
  const PLANET_LIFT = 5.5;
  const VIEW_SHIFT_Y = 0.12;
  const SCALE_MIN = 0.55;
  const SCALE_MAX = 1.1;
  const SMOOTH = 2.8;
  const AUTO_MS = 5500;

  let activeIndex = 0;
  let carouselAngle = 0;
  let targetAngle = 0;
  let autoTimer = null;
  let visible = false;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  wrap.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  const CAM_ELEV = PLANET_LIFT - 0.8;
  const CAM_LOOK_Y = PLANET_LIFT + 0.3;
  camera.position.set(0, CAM_ELEV, 12);

  scene.add(new THREE.AmbientLight(0x556688, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(5, 4, 8);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x99bbee, 0.4);
  rim.position.set(-4, 1, -3);
  scene.add(rim);

  const carouselRig = new THREE.Group();
  carouselRig.position.y = PLANET_LIFT;
  scene.add(carouselRig);

  const carousel = new THREE.Group();
  carousel.rotation.x = ORBIT_TILT;
  carouselRig.add(carousel);

  const holders = [];
  const texEarth = createPlanetTexture('earth');
  const texVenus = createPlanetTexture('venus');

  VISION_META.forEach((item, i) => {
    const a = i * STEP;
    const holder = new THREE.Group();
    holder.userData.index = i;
    holder.userData.baseAngle = a;
    holder.position.set(Math.sin(a) * RADIUS, 0, Math.cos(a) * RADIUS);

    const visual = new THREE.Group();
    holder.add(visual);

    const spinGroup = new THREE.Group();
    visual.add(spinGroup);

    const map = item.planet === 'earth' ? texEarth : texVenus;
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(1, 64, 64),
      new THREE.MeshPhongMaterial({ map, specular: 0x222222, shininess: 12 })
    );
    spinGroup.add(sphere);

    if (item.planet === 'earth') {
      const atmos = new THREE.Mesh(
        new THREE.SphereGeometry(1.04, 48, 48),
        new THREE.MeshBasicMaterial({ color: 0x4488ff, transparent: true, opacity: 0.06, side: THREE.BackSide })
      );
      visual.add(atmos);
    }

    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(1.08, 32, 32),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(item.glow),
        transparent: true,
        opacity: 0.06,
        side: THREE.BackSide,
      })
    );
    visual.add(halo);

    holder.userData.visual = visual;
    holder.userData.spinGroup = spinGroup;
    holder.userData.halo = halo;
    carousel.add(holder);
    holders.push(holder);
  });

  function snapAngle(i) { return -i * STEP; }

  function updateUI(i) {
    const d = getVisionItems()[i];
    if (titleEl) titleEl.textContent = d.title;
    if (descEl) descEl.textContent = d.desc;
    if (labelEl) labelEl.textContent = d.label;
    dotsEl?.querySelectorAll('.dot').forEach((dot, j) => dot.classList.toggle('active', j === i));
  }

  function goTo(index) {
    const next = ((index % COUNT) + COUNT) % COUNT;
    if (next === activeIndex) return;
    activeIndex = next;
    targetAngle = snapAngle(activeIndex);
    updateUI(activeIndex);
    resetAuto();
  }

  function goNext() { goTo(activeIndex + 1); }
  function goPrev() { goTo(activeIndex - 1); }

  btnNext?.addEventListener('click', goNext);
  btnPrev?.addEventListener('click', goPrev);

  VISION_META.forEach((_, i) => {
    const b = document.createElement('button');
    b.className = 'dot' + (i === 0 ? ' active' : '');
    b.addEventListener('click', () => goTo(i));
    dotsEl?.appendChild(b);
  });

  function resetAuto() {
    clearInterval(autoTimer);
    autoTimer = setInterval(() => { if (visible) goNext(); }, AUTO_MS);
  }

  function getFrontness(holder) {
    return Math.cos(holder.userData.baseAngle + carousel.rotation.y);
  }

  function damp(cur, tgt, smooth, dt) {
    return THREE.MathUtils.lerp(cur, tgt, 1 - Math.exp(-smooth * dt));
  }

  function resize() {
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    const oy = Math.round(h * VIEW_SHIFT_Y);
    camera.setViewOffset(w, h, 0, oy, w, h);
    camera.updateProjectionMatrix();
  }

  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(wrap);

  const obs = new IntersectionObserver((e) => { visible = e[0].isIntersecting; }, { threshold: 0.1 });
  if (section) obs.observe(section);

  targetAngle = snapAngle(0);
  carouselAngle = targetAngle;
  carousel.rotation.y = carouselAngle;
  updateUI(0);
  resetAuto();

  document.addEventListener('gdat-lang-change', () => updateUI(activeIndex));

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), 0.05);

    carouselAngle = damp(carouselAngle, targetAngle, SMOOTH, dt);
    carousel.rotation.y = carouselAngle;

    camera.position.y = CAM_ELEV;
    camera.lookAt(0, CAM_LOOK_Y, 0);

    holders.forEach((holder) => {
      const front = getFrontness(holder);
      const t = (front + 1) / 2;
      const scale = SCALE_MIN + (SCALE_MAX - SCALE_MIN) * Math.pow(t, 2);
      holder.userData.visual.scale.setScalar(scale);
      holder.userData.halo.material.opacity = 0.03 + t * 0.1;
      holder.userData.spinGroup.rotation.y += dt * 0.4;
    });

    renderer.render(scene, camera);
  }
  animate();

  return { dispose: () => { clearInterval(autoTimer); ro.disconnect(); obs.disconnect(); renderer.dispose(); } };
}
