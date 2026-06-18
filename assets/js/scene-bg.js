/**
 * Three.js nền 3D dùng chung cho các trang con GDAT
 * mode: 'orbit' — lưới + hành tinh nhỏ quay | 'particles' — trường hạt
 */
import * as THREE from 'three';

export function initSceneBackground(container, options = {}) {
  const mode = options.mode || 'orbit';
  const accent = options.accent ?? 0x22c55e;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  camera.position.set(0, 0, 12);

  scene.add(new THREE.AmbientLight(0x445566, 0.8));
  const key = new THREE.DirectionalLight(0xffffff, 1.2);
  key.position.set(4, 6, 8);
  scene.add(key);

  const root = new THREE.Group();
  scene.add(root);

  if (mode === 'particles') {
    const N = 3500;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 80;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 50;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0xaaccff, size: 0.06, transparent: true, opacity: 0.65, depthWrite: false,
    }));
    root.add(pts);
  } else {
    const grid = new THREE.GridHelper(40, 40, accent, 0x1a2a3a);
    grid.rotation.x = Math.PI / 2;
    grid.position.z = -8;
    grid.material.opacity = 0.22;
    grid.material.transparent = true;
    root.add(grid);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(5, 0.03, 8, 120),
      new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.35 })
    );
    root.add(ring);

    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(1.4, 48, 48),
      new THREE.MeshStandardMaterial({
        color: 0x1a3a5c, emissive: accent, emissiveIntensity: 0.15,
        metalness: 0.4, roughness: 0.6,
      })
    );
    planet.position.set(3.5, 1, -2);
    root.add(planet);

    const wire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.2, 1),
      new THREE.MeshBasicMaterial({ color: accent, wireframe: true, transparent: true, opacity: 0.12 })
    );
    wire.position.set(-4, -1, -3);
    root.add(wire);
  }

  function resize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  resize();
  window.addEventListener('resize', resize);

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    root.rotation.y = t * 0.08;
    root.rotation.x = Math.sin(t * 0.15) * 0.06;
    root.children.forEach((c, i) => { if (c.geometry?.type === 'SphereGeometry') c.rotation.y = t * 0.25; });
    renderer.render(scene, camera);
  }
  animate();

  return { renderer, scene, camera, dispose: () => {
    window.removeEventListener('resize', resize);
    renderer.dispose();
  }};
}
