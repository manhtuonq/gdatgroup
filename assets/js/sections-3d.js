/**
 * Nền Three.js nhẹ + panel nội dung 3D (CSS depth — không WebGL per card)
 */
import * as THREE from 'three';

const IS_MOBILE = window.matchMedia('(max-width: 768px)').matches;
const CAN_HOVER = window.matchMedia('(hover: hover)').matches;

export function initSectionsScroll3D(container, scrollRoot) {
  if (!container || !scrollRoot) return null;

  const renderer = new THREE.WebGLRenderer({
    antialias: !IS_MOBILE,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, IS_MOBILE ? 1.25 : 1.5));
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x02020a, 0.032);

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 120);
  camera.position.set(0, 2, 14);

  const world = new THREE.Group();
  scene.add(world);

  const N = IS_MOBILE ? 900 : 1600;
  const positions = new Float32Array(N * 3);
  const colors = new Float32Array(N * 3);
  const c1 = new THREE.Color(0x22c55e);
  const c2 = new THREE.Color(0x4488ff);
  for (let i = 0; i < N; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 90;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 120;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 70;
    const col = c1.clone().lerp(c2, Math.random());
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
    size: IS_MOBILE ? 0.09 : 0.075,
    vertexColors: true,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
    sizeAttenuation: true,
  }));
  world.add(particles);

  const grid = new THREE.GridHelper(80, 40, 0x22c55e, 0x0d1a28);
  grid.position.y = -18;
  grid.material.opacity = 0.2;
  grid.material.transparent = true;
  world.add(grid);

  const floaters = [];
  const count = IS_MOBILE ? 5 : 8;
  const shapes = [
    () => new THREE.IcosahedronGeometry(1, 0),
    () => new THREE.OctahedronGeometry(1, 0),
    () => new THREE.TorusGeometry(0.9, 0.1, 6, 24),
  ];

  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(
      shapes[i % shapes.length](),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x22c55e : 0x3388cc,
        wireframe: true,
        transparent: true,
        opacity: 0.14 + Math.random() * 0.12,
      })
    );
    mesh.position.set((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 35, (Math.random() - 0.5) * 20 - 5);
    mesh.userData = {
      speed: 0.12 + Math.random() * 0.2,
      phase: Math.random() * Math.PI * 2,
      baseY: mesh.position.y,
      parallax: 0.25 + Math.random() * 0.5,
    };
    world.add(mesh);
    floaters.push(mesh);
  }

  [7, 10].forEach((r, i) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.02, 6, 64),
      new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.07 - i * 0.02 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.userData.spin = 0.015 + i * 0.008;
    world.add(ring);
    floaters.push(ring);
  });

  let scrollY = 0;
  let targetScroll = 0;
  let visible = false;
  let tabVisible = true;

  document.addEventListener('visibilitychange', () => {
    tabVisible = document.visibilityState === 'visible';
  });

  const obs = new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
  }, { threshold: 0 });
  obs.observe(scrollRoot);

  function onScroll() {
    const rect = scrollRoot.getBoundingClientRect();
    const h = scrollRoot.offsetHeight - window.innerHeight;
    targetScroll = h > 0 ? THREE.MathUtils.clamp(-rect.top / h, 0, 1) : 0;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function resize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const clock = new THREE.Clock();
  let frameId = 0;

  function animate() {
    frameId = requestAnimationFrame(animate);
    if (!visible || !tabVisible) return;

    const t = clock.getElapsedTime();
    scrollY = THREE.MathUtils.lerp(scrollY, targetScroll, 0.06);

    camera.position.y = 2 + scrollY * 6;
    camera.position.z = 14 - scrollY * 2.5;
    camera.lookAt(0, scrollY * 4, 0);

    world.rotation.y = t * 0.035 + scrollY * 0.4;
    particles.rotation.y = t * 0.012;

    floaters.forEach((m) => {
      const d = m.userData;
      if (d.spin) { m.rotation.z += d.spin; return; }
      m.rotation.y += d.speed * 0.01;
      m.position.y = d.baseY + Math.sin(t * d.speed + d.phase) * 0.6 - scrollY * d.parallax * 8;
    });

    grid.position.z = scrollY * 4;
    renderer.render(scene, camera);
  }
  animate();

  return {
    dispose: () => {
      cancelAnimationFrame(frameId);
      ro.disconnect();
      obs.disconnect();
      window.removeEventListener('scroll', onScroll);
      renderer.dispose();
    },
  };
}

/** Biến card phẳng thành khối panel 3D có chiều sâu (CSS — GPU, không lag) */
export function upgradeCardsToHolo3D() {
  document.querySelectorAll(
    '.vision-grid, .eco-grid, .counter-grid, .news-grid, .projects-track, .split-section, .about-grid'
  ).forEach((el) => el.classList.add('panel-stage'));

  document.querySelectorAll('.about-grid > div:first-child').forEach((block) => {
    if (block.querySelector('.holo-panel__layers')) return;
    const wrap = document.createElement('div');
    wrap.className = 'holo-panel holo-panel--wide card-3d';
    const face = document.createElement('div');
    face.className = 'card-3d-inner';
    while (block.firstChild) face.appendChild(block.firstChild);
    wrap.appendChild(face);
    block.appendChild(wrap);
    buildHoloLayers(wrap);
  });

  document.querySelectorAll('.card-3d').forEach((card, i) => {
    if (card.classList.contains('holo-panel--wide')) return;
    if (card.querySelector('.holo-panel__layers')) return;
    card.classList.add('holo-panel');
    card.dataset.stagger = String(i % 4);
    buildHoloLayers(card);

    card.querySelectorAll('.mini-3d-icon').forEach((mini) => {
      const shape = mini.dataset.shape || 'ico';
      const accent = mini.dataset.accent || '22c55e';
      const el = document.createElement('div');
      el.className = `holo-shape holo-shape--${shape}`;
      el.style.setProperty('--accent', `#${accent}`);
      mini.replaceWith(el);
    });
  });
}

function buildHoloLayers(card) {
  const inner = card.querySelector('.card-3d-inner');
  if (!inner) return;

  const layers = document.createElement('div');
  layers.className = 'holo-panel__layers';

  for (let j = 3; j >= 1; j--) {
    const layer = document.createElement('div');
    layer.className = `holo-layer holo-layer--${j}`;
    layer.setAttribute('aria-hidden', 'true');
    layers.appendChild(layer);
  }

  inner.classList.add('holo-panel__face');
  card.insertBefore(layers, inner);
  layers.appendChild(inner);
}

/** Tilt mượt — chỉ desktop, dùng rAF throttle */
export function initCardTilt3D() {
  if (!CAN_HOVER) return;

  const max = 14;
  let ticking = false;

  document.querySelectorAll('.holo-panel').forEach((card) => {
    const layers = card.querySelector('.holo-panel__layers');
    if (!layers) return;

    const stagger = parseInt(card.dataset.stagger || '0', 10);
    const baseY = [-5, 4, -3, 5][stagger];
    const baseX = [3, -4, 5, -3][stagger];

    card.addEventListener('mousemove', (e) => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        layers.style.transform = `rotateY(${baseY + x * max}deg) rotateX(${baseX - y * max}deg) translateZ(8px)`;
        card.style.setProperty('--mx', `${(x + 0.5) * 100}%`);
        card.style.setProperty('--my', `${(y + 0.5) * 100}%`);
        ticking = false;
      });
    });

    card.addEventListener('mouseleave', () => {
      layers.style.transform = `rotateY(${baseY}deg) rotateX(${baseX}deg)`;
    });

    layers.style.transform = `rotateY(${baseY}deg) rotateX(${baseX}deg)`;
  });
}

export function initSectionReveal() {
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) e.target.classList.add('is-visible');
    });
  }, { threshold: 0.05, rootMargin: '0px 0px -2% 0px' });

  document.querySelectorAll('.holo-panel').forEach((el) => {
    obs.observe(el);
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('is-visible');
  });
}
