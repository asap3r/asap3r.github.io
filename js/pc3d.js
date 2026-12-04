// Interactive point clouds for the speed comparison: dense (left) and ASAP-3R (right) share ONE camera,
// so orbiting either panel moves both. Loads one scene pair at a time, renders on demand, disposes on switch.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const BASE = "assets/pc/";
const ARM = { "Ours 25%": "ours25", "Ours 10%": "ours10", "Ours 5%": "ours5" };
const PHONE = matchMedia("(max-width: 700px)").matches;
const MAXPTS = PHONE ? 150000 : Infinity;

export async function createViewer(stages) {
  const meta = await fetch(BASE + "scenes.json").then((r) => r.json());
  const camera = new THREE.PerspectiveCamera(50, 1.6, 0.01, 1000);
  const panes = stages.map((el) => {
    const canvas = document.createElement("canvas");
    canvas.className = "pc3d";
    el.appendChild(canvas);
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setClearColor(0xffffff, 1);
    const scene = new THREE.Scene();
    return { el, canvas, renderer, scene, points: null };
  });
  // two controls on one camera with a shared target: dragging either panel moves both
  const controls = panes.map((p) => new OrbitControls(camera, p.canvas));
  controls[1].target = controls[0].target;
  controls.forEach((c) => { c.enableDamping = false; c.screenSpacePanning = true; c.addEventListener("change", requestRender); });

  let raf = 0, cur = { scene: null, arms: [null, null] }, token = 0, home = null;
  const cache = new Map();
  function requestRender() { if (!raf) raf = requestAnimationFrame(render); }
  function render() {
    raf = 0;
    for (const p of panes) {
      const w = p.canvas.clientWidth, h = p.canvas.clientHeight;
      if (!w || !h) continue;
      if (p.canvas.width !== Math.round(w * p.renderer.getPixelRatio())) p.renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      p.renderer.render(p.scene, camera);
    }
  }
  new ResizeObserver(requestRender).observe(stages[0]);

  async function loadArm(sceneId, arm, signal) {
    const key = sceneId + "/" + arm;
    if (cache.has(key)) return cache.get(key);
    const m = meta[sceneId], a = m.arms[arm];
    const buf = await fetch(BASE + a.file, { signal }).then((r) => r.arrayBuffer());
    const n = a.n, q = new Int16Array(buf, 0, n * 3), c = new Uint8Array(buf, n * 6, n * 3);
    const lo = m.bounds_min, hi = m.bounds_max, pos = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) { const d = i % 3; pos[i] = lo[d] + ((q[i] + 32768) / 65535) * (hi[d] - lo[d]); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(c, 3, true));
    g.setDrawRange(0, Math.min(n, MAXPTS));
    cache.set(key, g);
    return g;
  }
  // point size in world units, from the starting camera's distance to the orbit centre (robust to far sky points)
  let homeDist = 1;
  function pointSize() { return homeDist / (PHONE ? 230 : 300); }
  // Start at the paper figure's viewpoint, but orbit around the scene's centre: the pivot is the point on the
  // initial view ray closest to the median of the dense points, so the first frame is unchanged.
  function centre(g) {
    const p = g.attributes.position.array, n = Math.min(g.drawRange.count, 20000), axes = [[], [], []];
    for (let i = 0; i < n; i++) for (let d = 0; d < 3; d++) axes[d].push(p[i * 3 + d]);
    return new THREE.Vector3(...axes.map((a) => a.sort((x, y) => x - y)[a.length >> 1]));
  }
  function setHome(m, g) {
    const c = m.camera;
    camera.position.fromArray(c.position); camera.up.fromArray(c.up); camera.fov = c.fov_deg;
    const fwd = new THREE.Vector3().fromArray(c.target).sub(camera.position).normalize();
    const t = Math.max(centre(g).sub(camera.position).dot(fwd), 1e-3);
    controls[0].target.copy(camera.position).addScaledVector(fwd, t);
    camera.position.addScaledVector(fwd, 0.15 * t);   // start a bit closer than the paper figure's camera
    homeDist = camera.position.distanceTo(controls[0].target);
    camera.lookAt(controls[0].target); camera.updateProjectionMatrix();
    controls.forEach((k) => { k.rotateSpeed = 0.5; k.zoomSpeed = 0.8; k.update(); });
    home = gs0 = g;
  }
  let gs0 = null;
  let abort = null;
  async function show(sceneId, tier) {
    const m = meta[sceneId], arm = ARM[tier];
    if (!m || !m.arms[arm]) { stages.forEach((s) => s.classList.remove("live")); return false; }
    const my = ++token; abort?.abort(); abort = new AbortController();
    stages.forEach((s) => s.classList.add("loading"));
    let gs;
    try { gs = await Promise.all([loadArm(sceneId, "dense", abort.signal), loadArm(sceneId, arm, abort.signal)]); }
    catch (e) { if (e.name !== "AbortError") console.warn(e); return false; }
    if (my !== token) return false;
    if (cur.scene !== sceneId) {
      for (const [k, g] of cache) if (!k.startsWith(sceneId + "/")) { g.dispose(); cache.delete(k); }
      setHome(m, gs[0]);
    }
    const size = pointSize();
    panes.forEach((p, i) => {
      if (p.points) { p.scene.remove(p.points); p.points.material.dispose(); }
      p.points = new THREE.Points(gs[i], new THREE.PointsMaterial({ size, vertexColors: true, sizeAttenuation: true }));
      p.scene.add(p.points);
    });
    cur = { scene: sceneId, arms: ["dense", arm] };
    stages.forEach((s) => { s.classList.remove("loading"); s.classList.add("live"); });
    requestRender();
    return true;
  }
  function reset() { if (cur.scene && gs0) { setHome(meta[cur.scene], gs0); requestRender(); } }
  panes.forEach((p) => p.canvas.addEventListener("dblclick", reset));
  return { show, reset, has: (id, tier) => !!meta[id]?.arms[ARM[tier]] };
}
