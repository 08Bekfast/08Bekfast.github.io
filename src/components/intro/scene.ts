/**
 * The intro film: someone walks in, sits down at the desk, switches the
 * computer on, and the camera goes over their shoulder and through the glass.
 * Everything is built from primitives here; the only files loaded are the
 * photo thumbnails hung on the wall.
 */
import * as THREE from "three";
import { photos } from "@/lib/photos";
import { site } from "@/lib/site";

export const DURATION = 7.4;
/** Times (s) the player listens to for sound. */
export const CUES = { step: [0.35, 0.8, 1.25, 1.7], sit: 2.65, power: 3.45 };

const FOV = 34;
const SCREEN_H = 0.3;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const smooth = (x: number) => x * x * (3 - 2 * x);
const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export type Film = { render: (t: number) => void; lighten: () => void; dispose: () => void };

export function createFilm(canvas: HTMLCanvasElement, w: number, h: number, desktop: HTMLCanvasElement): Film {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0d0b09");
  scene.fog = new THREE.Fog("#0d0b09", 3.5, 8);
  const camera = new THREE.PerspectiveCamera(FOV, w / h, 0.02, 20);

  const mat = (color: string, roughness = 0.85, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = scene) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const box = (sx: number, sy: number, sz: number) => new THREE.BoxGeometry(sx, sy, sz);
  /** Box with softened vertical edges, for moulded plastic. */
  const rbox = (sx: number, sy: number, sz: number, r: number) => {
    const s = new THREE.Shape();
    const x = sx / 2 - r, y = sy / 2 - r;
    s.absarc(x, y, r, 0, Math.PI / 2);
    s.absarc(-x, y, r, Math.PI / 2, Math.PI);
    s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5);
    s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
    const b = Math.min(r * 0.5, 0.008);
    const g = new THREE.ExtrudeGeometry(s, { depth: sz - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 6 });
    g.translate(0, 0, -sz / 2 + b);
    return g;
  };

  /* Room */
  const wall = mat("#6d6153", 0.95);
  add(new THREE.PlaneGeometry(9, 4), wall, 0, 2, -0.55).castShadow = false;
  const floorTex = plankTexture();
  const floor = add(new THREE.PlaneGeometry(9, 7), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.7 }), 0, 0, 2.6);
  floor.rotation.x = -Math.PI / 2;
  add(box(9, 0.09, 0.02), mat("#4d443a"), 0, 0.045, -0.53);
  const rug = add(new THREE.CylinderGeometry(1.15, 1.15, 0.012, 64), mat("#7a3f2c", 1), 0, 0.006, 1.0);
  rug.scale.z = 0.72;
  const rugIn = add(new THREE.CylinderGeometry(0.95, 0.95, 0.014, 64), mat("#b98a5e", 1), 0, 0.007, 1.0);
  rugIn.scale.z = 0.7;

  /* Desk */
  const wood = new THREE.MeshStandardMaterial({ map: plankTexture("#8a5f3c", "#7c5434", 1), roughness: 0.55 });
  const steel = mat("#26241f", 0.5, 0.4);
  add(box(1.9, 0.035, 0.82), wood, 0, 0.7225, 0.02);
  for (const x of [-0.88, 0.88]) for (const z of [-0.32, 0.36]) add(box(0.04, 0.705, 0.04), steel, x, 0.3525, z);
  add(box(0.42, 0.5, 0.6), mat("#5a4633"), -0.62, 0.45, 0.0);
  for (const y of [0.32, 0.47, 0.62]) {
    add(box(0.38, 0.13, 0.012), mat("#6b543d"), -0.62, y, 0.305);
    add(box(0.1, 0.012, 0.014), steel, -0.62, y, 0.316);
  }

  /* Computer: our own beige design */
  const aspect = w / h;
  const SW = SCREEN_H * aspect;
  const beige = mat("#cfc6ae", 0.62), beigeDark = mat("#b3a98f", 0.7), hole = mat("#15130f", 0.4);
  const pc = new THREE.Group();
  pc.position.set(0, 0.74, -0.1);
  scene.add(pc);
  add(rbox(SW + 0.12, 0.085, 0.4, 0.012), beige, 0, 0.0425, 0, pc);
  add(box(0.13, 0.008, 0.01), hole, SW / 2 - 0.05, 0.05, 0.198, pc);
  for (let i = 0; i < 9; i++) add(box(0.003, 0.04, 0.006), beigeDark, -SW / 2 + i * 0.011, 0.042, 0.2, pc);
  const led = add(box(0.012, 0.006, 0.006), new THREE.MeshStandardMaterial({ color: "#2b3a20", emissive: "#8fe04a", emissiveIntensity: 0 }), SW / 2 - 0.15, 0.03, 0.2, pc);
  const ledMat = led.material as THREE.MeshStandardMaterial;
  add(new THREE.CylinderGeometry(0.1, 0.12, 0.025, 32), beigeDark, 0, 0.097, 0, pc);
  const SY = 0.11 + 0.055 + SCREEN_H / 2; // screen centre above desk
  const bez = 0.032;
  // Bezel ring with a real opening for the tube
  const ring = new THREE.Shape();
  const ox = SW / 2 + bez, oy = SCREEN_H / 2 + bez;
  ring.moveTo(-ox, -oy - 0.022).lineTo(ox, -oy - 0.022).lineTo(ox, oy).lineTo(-ox, oy).closePath();
  const cut = new THREE.Path();
  const hx = SW / 2 + 0.008, hy = SCREEN_H / 2 + 0.008; // clear of the picture, so the last frame is all desktop
  cut.moveTo(-hx, -hy).lineTo(-hx, hy).lineTo(hx, hy).lineTo(hx, -hy).closePath();
  ring.holes.push(cut);
  add(new THREE.ExtrudeGeometry(ring, { depth: 0.05, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.006, bevelSegments: 3 }), beige, 0, SY, 0.1, pc);
  add(new THREE.PlaneGeometry(SW + 0.03, SCREEN_H + 0.03), hole, 0, SY, 0.128, pc);
  add(box(SW + 2 * bez - 0.01, SCREEN_H + 2 * bez, 0.12), beige, 0, SY - 0.005, 0.055, pc);
  add(rbox(SW * 0.8, SCREEN_H * 0.82, 0.16, 0.03), beigeDark, 0, SY - 0.01, -0.07, pc);
  const scrCanvas = document.createElement("canvas");
  scrCanvas.width = desktop.width;
  scrCanvas.height = desktop.height;
  const sctx = scrCanvas.getContext("2d")!;
  const tex = new THREE.CanvasTexture(scrCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const screen = add(new THREE.PlaneGeometry(SW, SCREEN_H), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false }), 0, SY, 0.13, pc);
  screen.castShadow = screen.receiveShadow = false;
  const screenPos = new THREE.Vector3(0, 0.74 + SY, 0.03);

  /* Keyboard and one-button mouse */
  const kb = new THREE.Group();
  kb.position.set(0, 0.742, 0.26);
  kb.rotation.x = 0.07;
  scene.add(kb);
  add(rbox(0.42, 0.024, 0.15, 0.008), beige, 0, 0.012, 0, kb);
  const keys = new THREE.InstancedMesh(box(0.0235, 0.012, 0.0225), mat("#e6dfcb", 0.6), 15 * 5);
  const m4 = new THREE.Matrix4();
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 15; c++) keys.setMatrixAt(r * 15 + c, m4.makeTranslation(-0.189 + c * 0.027, 0.03, -0.052 + r * 0.026));
  keys.castShadow = true;
  kb.add(keys);
  add(rbox(0.062, 0.028, 0.1, 0.01), beige, 0.32, 0.755, 0.27);

  /* Things on the desk: bench gear, board, camera, mug, lamp */
  const scope = new THREE.Group();
  scope.position.set(-0.66, 0.74, -0.12);
  scope.rotation.y = 0.32;
  scene.add(scope);
  add(rbox(0.32, 0.19, 0.24, 0.01), mat("#4a4f4c", 0.6), 0, 0.097, 0, scope);
  const trace = traceTexture();
  const tr = add(new THREE.PlaneGeometry(0.17, 0.125), new THREE.MeshBasicMaterial({ map: trace.tex, toneMapped: false }), -0.055, 0.105, 0.122, scope);
  tr.castShadow = false;
  for (let i = 0; i < 6; i++) {
    const k = add(new THREE.CylinderGeometry(0.012, 0.012, 0.016, 16), mat("#d8d2c2", 0.5), 0.07 + (i % 2) * 0.045, 0.15 - Math.floor(i / 2) * 0.045, 0.128, scope);
    k.rotation.x = Math.PI / 2;
  }
  const pcb = new THREE.Group();
  pcb.position.set(-0.42, 0.746, 0.27);
  pcb.rotation.y = -0.25;
  scene.add(pcb);
  add(box(0.17, 0.004, 0.11), mat("#1f5a3c", 0.45), 0, 0, 0, pcb);
  add(box(0.034, 0.006, 0.034), hole, 0.01, 0.005, 0, pcb);
  for (let i = 0; i < 8; i++) add(box(0.008, 0.012, 0.008), mat("#c8a24c", 0.35, 0.8), -0.07 + i * 0.02, 0.007, -0.047, pcb);
  for (let i = 0; i < 5; i++) add(box(0.012, 0.008, 0.006), mat("#c9c3b4", 0.5), -0.05, 0.005, -0.02 + i * 0.013, pcb);
  const boardLed = new THREE.MeshStandardMaterial({ color: "#301010", emissive: "#ff5a36", emissiveIntensity: 0 });
  add(box(0.006, 0.004, 0.004), boardLed, 0.06, 0.005, 0.035, pcb);

  const cam = new THREE.Group();
  cam.position.set(0.52, 0.74, 0.24);
  cam.rotation.y = -0.5;
  scene.add(cam);
  add(rbox(0.13, 0.08, 0.05, 0.008), mat("#1c1b19", 0.5), 0, 0.04, 0, cam);
  add(box(0.045, 0.022, 0.04), mat("#1c1b19", 0.5), 0, 0.09, 0, cam);
  const lens = add(new THREE.CylinderGeometry(0.032, 0.034, 0.07, 32), mat("#242320", 0.35, 0.3), 0, 0.04, 0.055, cam);
  lens.rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.036, 0.032, 0.085, 28), mat("#b84a2e", 0.4), 0.46, 0.7825, -0.02);

  const lampX = 0.76;
  add(new THREE.CylinderGeometry(0.075, 0.085, 0.02, 32), steel, lampX, 0.75, -0.2);
  const arm1 = add(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 10), steel, lampX + 0.04, 0.93, -0.2);
  arm1.rotation.z = -0.22;
  const arm2 = add(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 10), steel, lampX - 0.03, 1.17, -0.17);
  arm2.rotation.z = 0.85;
  const shade = add(new THREE.CylinderGeometry(0.035, 0.09, 0.12, 32, 1, true), new THREE.MeshStandardMaterial({ color: "#b84a2e", roughness: 0.5, side: THREE.DoubleSide }), lampX - 0.16, 1.25, -0.15);
  shade.rotation.z = -0.35;
  add(new THREE.SphereGeometry(0.028, 16, 12), new THREE.MeshBasicMaterial({ color: "#ffe2b0" }), lampX - 0.17, 1.22, -0.15).castShadow = false;

  /* Wall: framed photos, prayer flags, shelf */
  const loader = new THREE.TextureLoader();
  const pics: [number, number, number][] = [[-0.98, 1.55, 0.34], [-0.55, 1.62, 0.3], [1.12, 1.62, 0.4]];
  pics.forEach(([x, y, pw], i) => {
    const p = photos[i % photos.length];
    const ph = (pw * p.height) / p.width;
    add(box(pw + 0.05, ph + 0.05, 0.018), mat("#1d1a16", 0.5), x, y, -0.535);
    add(box(pw + 0.03, ph + 0.03, 0.004), mat("#e9e3d3"), x, y, -0.525);
    const t = loader.load(p.thumb);
    t.colorSpace = THREE.SRGBColorSpace;
    add(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 }), x, y, -0.522).castShadow = false;
  });
  const flags = ["#2f5fa8", "#e9e4d6", "#b3382c", "#3b7d4a", "#dba932"];
  const flagMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 17; i++) {
    const k = i / 16, x = mix(-1.7, 1.9, k), y = 2.16 - Math.sin(k * Math.PI) * 0.2;
    const g = new THREE.PlaneGeometry(0.15, 0.13);
    g.translate(0, -0.065, 0);
    const f = add(g, new THREE.MeshStandardMaterial({ color: flags[i % 5], roughness: 1, side: THREE.DoubleSide }), x, y, -0.49);
    f.rotation.z = Math.cos(k * Math.PI) * -0.16;
    flagMeshes.push(f);
  }
  add(box(0.8, 0.025, 0.2), wood, 0.32, 1.72, -0.44);
  let bx = -0.03;
  ["#7d3b2a", "#37506b", "#c2a15a", "#3f5b46", "#8a8172", "#5b3a52", "#a8502f"].forEach((c, i) => {
    const bw = 0.026 + ((i * 7) % 4) * 0.006, bh = 0.17 + ((i * 5) % 3) * 0.02;
    add(box(bw, bh, 0.14), mat(c, 0.9), bx + bw / 2, 1.7325 + bh / 2, -0.44);
    bx += bw + 0.002;
  });
  add(new THREE.CylinderGeometry(0.05, 0.038, 0.08, 20), mat("#c4beb0"), 0.52, 1.772, -0.44);
  for (let i = 0; i < 7; i++) {
    const l = add(new THREE.SphereGeometry(0.045, 10, 8), mat("#4c6b3d", 0.9), 0.52 + Math.sin(i * 2.4) * 0.045, 1.86 + (i % 3) * 0.028, -0.44 + Math.cos(i * 2.4) * 0.04);
    l.scale.set(0.5, 1.1, 0.5);
    l.rotation.z = Math.sin(i * 2.4) * -0.6;
  }

  /* Window: last light over the ridge */
  const winTex = duskTexture();
  const wx = -1.78, wy = 1.42;
  add(new THREE.PlaneGeometry(0.86, 1.06), new THREE.MeshBasicMaterial({ map: winTex, fog: false, color: "#b9b9c4" }), wx, wy, -0.535).castShadow = false;
  const frameM = mat("#8d8270", 0.7);
  for (const dx of [-0.45, 0, 0.45]) add(box(dx ? 0.05 : 0.025, 1.14, 0.05), frameM, wx + dx, wy, -0.52);
  for (const dy of [-0.55, 0.12, 0.55]) add(box(0.95, Math.abs(dy) > 0.5 ? 0.05 : 0.025, 0.05), frameM, wx, wy + dy, -0.52);
  add(box(1.04, 0.03, 0.14), frameM, wx, wy - 0.59, -0.48);
  const dusk = new THREE.PointLight("#8fa6dc", 2.6, 4, 1.6);
  dusk.position.set(wx + 0.1, wy, -0.1);
  scene.add(dusk);

  /* Trekking pack leaning on the wall */
  const pack = new THREE.Group();
  pack.position.set(1.42, 0, -0.25);
  pack.rotation.set(-0.12, -0.3, 0.04);
  scene.add(pack);
  const canvasM = mat("#3f5668", 0.95);
  const pb = add(new THREE.CapsuleGeometry(0.17, 0.32, 8, 20), canvasM, 0, 0.34, 0, pack);
  pb.scale.z = 0.72;
  const lid = add(new THREE.SphereGeometry(0.165, 20, 14), mat("#33485a", 0.95), 0, 0.62, 0.01, pack);
  lid.scale.set(1, 0.42, 0.78);
  const roll = add(new THREE.CapsuleGeometry(0.06, 0.3, 6, 16), mat("#b84a2e", 0.9), 0, 0.74, 0, pack);
  roll.rotation.z = Math.PI / 2;
  const pocket = add(new THREE.CapsuleGeometry(0.1, 0.08, 6, 16), mat("#33485a", 0.95), 0, 0.28, 0.1, pack);
  pocket.scale.z = 0.6;

  /* Chair */
  const chair = new THREE.Group();
  scene.add(chair);
  const seatM = mat("#2d2b28", 0.9);
  add(rbox(0.44, 0.06, 0.42, 0.03), seatM, 0, 0.44, 0, chair);
  const cb = add(rbox(0.38, 0.3, 0.04, 0.05), seatM, 0, 0.72, 0.24, chair);
  cb.rotation.x = 0.1;
  add(box(0.05, 0.26, 0.02), steel, 0, 0.54, 0.255, chair);
  add(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 14), steel, 0, 0.26, 0, chair);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leg = add(box(0.25, 0.025, 0.035), steel, Math.cos(a) * 0.125, 0.09, Math.sin(a) * 0.125, chair);
    leg.rotation.y = -a;
    add(new THREE.SphereGeometry(0.03, 12, 10), hole, Math.cos(a) * 0.25, 0.032, Math.sin(a) * 0.25, chair);
  }

  /* Person: jointed figure, seen from behind. Local -z is forward. */
  const hoodie = mat("#a9603c", 0.95), jeans = mat("#2f3a4a", 0.95), skin = mat("#9a6a49", 0.75), hair = mat("#17120e", 0.8), shoe = mat("#d9d3c4", 0.8);
  const limb = (r0: number, r1: number, len: number, m: THREE.Material, parent: THREE.Object3D) => {
    const g = new THREE.Group();
    parent.add(g);
    add(new THREE.SphereGeometry(r0, 18, 14), m, 0, 0, 0, g);
    add(new THREE.CylinderGeometry(r0, r1, len, 18), m, 0, -len / 2, 0, g);
    add(new THREE.SphereGeometry(r1, 18, 14), m, 0, -len, 0, g);
    return g;
  };
  const man = new THREE.Group();
  scene.add(man);
  const hips = new THREE.Group();
  man.add(hips);
  const pelvis = add(new THREE.SphereGeometry(0.15, 24, 18), jeans, 0, 0.02, 0, hips);
  pelvis.scale.set(1.05, 0.75, 0.8);
  const torso = new THREE.Group();
  hips.add(torso);
  const profile = [[0, 0], [0.145, 0.0], [0.16, 0.05], [0.155, 0.15], [0.17, 0.28], [0.185, 0.38], [0.165, 0.45], [0.1, 0.5], [0.06, 0.53], [0, 0.53]].map(([x, y]) => new THREE.Vector2(x, y));
  const chest = add(new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(40), 36), hoodie, 0, 0.02, 0, torso);
  chest.scale.set(1.12, 1, 0.72);
  const hood = add(new THREE.TorusGeometry(0.085, 0.042, 14, 28), hoodie, 0, 0.5, 0.035, torso);
  hood.rotation.x = Math.PI / 2 - 0.45;
  hood.scale.set(1.1, 1.05, 1.2);
  const neck = new THREE.Group();
  neck.position.set(0, 0.52, 0);
  torso.add(neck);
  add(new THREE.CylinderGeometry(0.048, 0.055, 0.1, 18), skin, 0, 0.03, 0, neck);
  const skull = add(new THREE.SphereGeometry(0.1, 28, 22), skin, 0, 0.15, -0.012, neck);
  skull.scale.set(0.88, 1.12, 1);
  const mop = add(new THREE.SphereGeometry(0.108, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.62), hair, 0, 0.168, 0.008, neck);
  mop.scale.set(0.93, 1.08, 1.02);
  mop.rotation.x = 0.38;
  for (let i = 0; i < 16; i++) {
    const a = i * 2.399, r = 0.062 * Math.sqrt(i / 16);
    const tuft = add(new THREE.SphereGeometry(0.03, 12, 10), hair, Math.cos(a) * r, 0.266 - r * r * 7, Math.sin(a) * r + 0.004, neck);
    tuft.scale.set(1, 0.6, 1.3);
    tuft.rotation.y = a;
  }
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.02, 12, 10), skin, s * 0.09, 0.145, 0, neck).scale.set(0.5, 1.2, 0.9);

  for (const s of [-1, 1]) {
    add(new THREE.SphereGeometry(0.0095, 10, 8), hole, s * 0.034, 0.158, -0.106, neck);
    add(box(0.03, 0.006, 0.008), hair, s * 0.035, 0.184, -0.105, neck).rotation.y = s * -0.3;
  }
  const nose = add(new THREE.SphereGeometry(0.013, 10, 8), skin, 0, 0.138, -0.114, neck);
  nose.scale.set(0.8, 1.3, 1);
  const mouth = add(box(0.03, 0.004, 0.006), mat("#6d3f2c"), 0, 0.105, -0.103, neck);
  mouth.castShadow = false;

  const arm = (s: number) => {
    const up = limb(0.058, 0.046, 0.27, hoodie, torso);
    up.position.set(s * 0.185, 0.435, 0);
    const lo = limb(0.046, 0.036, 0.23, hoodie, up);
    lo.position.y = -0.27;
    const hand = add(new THREE.SphereGeometry(0.04, 14, 12), skin, 0, -0.275, 0, lo);
    hand.scale.set(0.8, 1.2, 0.55);
    return { up, lo };
  };
  const leg = (s: number) => {
    const up = limb(0.082, 0.062, 0.42, jeans, hips);
    up.position.set(s * 0.085, 0, 0);
    const lo = limb(0.06, 0.046, 0.4, jeans, up);
    lo.position.y = -0.42;
    const ft = add(rbox(0.085, 0.07, 0.24, 0.02), shoe, 0, -0.43, -0.05, lo);
    return { up, lo, ft };
  };
  const aL = arm(-1), aR = arm(1), lL = leg(-1), lR = leg(1);

  /* Light: warm lamp, cool window from the left, and the tube itself */
  scene.add(new THREE.HemisphereLight("#8fa0b8", "#5a4230", 0.95));
  const lamp = new THREE.SpotLight("#ffc27a", 11, 4.5, 0.95, 0.7, 1.7);
  lamp.position.set(lampX - 0.17, 1.24, -0.12);
  lamp.target.position.set(0.3, 0.6, 0.35);
  scene.add(lamp, lamp.target);
  const bounce = new THREE.PointLight("#ffb571", 1.1, 3.2, 1.8);
  bounce.position.set(0.5, 1.35, 0.1);
  scene.add(bounce);
  const moon = new THREE.SpotLight("#a9c4ea", 40, 10, 0.72, 0.7, 1.6);
  moon.position.set(-2.9, 2.9, 2.6);
  moon.target.position.set(0, 0.8, 0.5);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.bias = -0.0006;
  moon.shadow.normalBias = 0.02;
  moon.shadow.radius = 5;
  scene.add(moon, moon.target);
  const tube = new THREE.SpotLight("#dfe6ea", 0, 3.4, 1.15, 0.9, 1.5);
  tube.position.set(0, screenPos.y, screenPos.z + 0.02);
  tube.target.position.set(0, screenPos.y - 0.15, 1.4);
  scene.add(tube, tube.target);

  /* Camera path */
  const endDist = SCREEN_H / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const wide = clamp(1.6 / aspect, 0.9, 1.5);
  const posCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(1.75, 1.7, 3.7 * wide),
      new THREE.Vector3(1.45, 1.56, 3.05 * wide),
      new THREE.Vector3(0.95, 1.42, 2.15 * wide),
      new THREE.Vector3(0.52, 1.34, 1.3),
      new THREE.Vector3(0.2, screenPos.y + 0.07, screenPos.z + endDist + 0.28),
      new THREE.Vector3(0, screenPos.y, screenPos.z + endDist),
    ],
    false,
    "centripetal",
  );
  const lookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.12, 0.98, 0.3),
    new THREE.Vector3(-0.05, 0.99, 0.25),
    new THREE.Vector3(0, 1.04, 0.1),
    new THREE.Vector3(0, screenPos.y, screenPos.z),
    new THREE.Vector3(0, screenPos.y, screenPos.z),
    new THREE.Vector3(0, screenPos.y, screenPos.z),
  ]);
  const look = new THREE.Vector3();

  const paint = (t: number) => {
    const W = scrCanvas.width, H = scrCanvas.height, on = t - CUES.power;
    sctx.globalAlpha = 1;
    sctx.fillStyle = "#0b0c0b";
    sctx.fillRect(0, 0, W, H);
    if (on < 0) return 0;
    if (on < 0.28) {
      // beam: dot → line → full raster
      const a = smooth(seg(on, 0, 0.12)), b = Math.pow(seg(on, 0.1, 0.28), 2);
      sctx.fillStyle = "#f3f6f2";
      const bw = W * Math.max(0.01, a), bh = Math.max(3, H * b);
      sctx.fillRect((W - bw) / 2, (H - bh) / 2, bw, bh);
      return 0.3 + a * 0.7;
    }
    if (on < 1.35) {
      const g = 0.8 + 0.2 * seg(on, 0.28, 0.5);
      sctx.fillStyle = `rgb(${200 * g},${198 * g},${190 * g})`;
      sctx.fillRect(0, 0, W, H);
      const u = H / 100, cx = W / 2;
      sctx.fillStyle = "#141414";
      sctx.fillRect(cx - 33 * u, 27 * u, 67 * u, 46 * u);
      sctx.fillStyle = "#e6e5e0";
      sctx.fillRect(cx - 34 * u, 26 * u, 67 * u, 46 * u);
      sctx.strokeStyle = "#141414";
      sctx.lineWidth = Math.max(1, u * 0.35);
      sctx.strokeRect(cx - 34 * u, 26 * u, 67 * u, 46 * u);
      sctx.fillStyle = "#141414";
      sctx.fillRect(cx - 8 * u, 30.5 * u, 16 * u, 16 * u);
      for (let i = 0; i < 16; i++) {
        const x = i % 4, y = i >> 2;
        sctx.fillStyle = y % 2 ? (x % 2 ? "#3a6ec8" : "#3fa34d") : x % 2 ? "#3fa34d" : "#d2463a";
        sctx.fillRect(cx + (x * 3.6 - 7) * u, (31.5 + y * 3.6) * u, 3.2 * u, 3.2 * u);
      }
      const font = getComputedStyle(document.body).fontFamily;
      sctx.fillStyle = "#141414";
      sctx.textAlign = "center";
      sctx.font = `700 ${6 * u}px ${font}`;
      sctx.fillText(site.name, cx, 55 * u);
      sctx.strokeRect(cx - 22 * u, 60 * u, 44 * u, 4 * u);
      sctx.fillStyle = "#336699";
      sctx.fillRect(cx - 21.4 * u, 60.6 * u, 42.8 * u * smooth(seg(on, 0.35, 1.2)), 2.8 * u);
      return 1;
    }
    sctx.drawImage(desktop, 0, 0, W, H);
    return 1;
  };

  const pose = (t: number) => {
    const walk = seg(t, 0, 1.85), turn = smooth(seg(t, 1.45, 2.1)), sit = inOut(seg(t, 2.0, 2.95)), roll = smooth(seg(t, 2.6, 3.25));
    const gait = t * Math.PI * 2.2, amp = (1 - seg(t, 1.5, 1.95)) * 0.5;
    man.position.set(mix(-2.0, 0, 1 - Math.pow(1 - walk, 1.35)), 0, mix(1.0, 0.86, turn) + 0.1 * sit - 0.06 * roll);
    man.rotation.y = mix(-Math.PI / 2, 0, turn);
    hips.position.set(0, mix(0.9 + Math.abs(Math.cos(gait)) * 0.022 * (amp * 2), 0.545, sit), 0.05 * Math.sin(sit * Math.PI));
    const lean = 0.05 + 0.5 * Math.sin(sit * Math.PI) + 0.17 * sit;
    torso.rotation.set(-lean, Math.sin(gait) * 0.12 * amp, 0);
    neck.rotation.set(lean * 0.55 + 0.05 * Math.sin(t * 2.1) * sit, 0.18 * Math.sin(seg(t, 0.2, 1.8) * Math.PI) * -1, 0);
    const sL = Math.sin(gait) * amp, sR = -sL;
    lL.up.rotation.x = mix(sL, 1.5, sit);
    lR.up.rotation.x = mix(sR, 1.42, sit);
    lL.lo.rotation.x = mix(-Math.max(0, -Math.cos(gait)) * amp * 1.6 - 0.05, -1.52, sit);
    lR.lo.rotation.x = mix(-Math.max(0, Math.cos(gait)) * amp * 1.6 - 0.05, -1.3, sit);
    lL.up.rotation.z = -0.1 * sit;
    lR.up.rotation.z = 0.12 * sit;
    const type = smooth(seg(t, 3.0, 3.35));
    const tap = seg(t, 3.7, 4) * Math.sin(t * 19) * 0.035;
    aL.up.rotation.x = mix(sR * 0.8 + 0.35 * sit, 0.86, type);
    aR.up.rotation.x = mix(sL * 0.8 + 0.35 * sit, 0.86, type);
    aL.lo.rotation.x = mix(0.3 + 0.4 * sit, 0.82 + tap, type);
    aR.lo.rotation.x = mix(0.3 + 0.4 * sit, 0.82 - tap, type);
    aL.up.rotation.z = -0.1;
    aR.up.rotation.z = 0.1;
    aL.lo.rotation.z = 0.28 * type;
    aR.lo.rotation.z = -0.28 * type;
    chair.position.set(0, 0, mix(1.22, 1.0, sit) - 0.06 * roll);
    chair.rotation.y = mix(0.55, 0, smooth(seg(t, 1.8, 2.6)));
  };

  const applyCamera = (t: number) => {
    // slow drift while the figure sits, then the push through the glass
    const u = 0.24 * smooth(seg(t, 0, 4.4)) * 1 + 0.76 * inOut(seg(t, 3.7, DURATION - 0.35));
    posCurve.getPoint(clamp(u), camera.position);
    lookCurve.getPoint(clamp(u), look);
    camera.lookAt(look);
  };

  return {
    render(t) {
      pose(t);
      const lit = paint(t);
      tex.needsUpdate = true;
      const flick = 1 + 0.03 * Math.sin(t * 61);
      tube.intensity = lit * 3.6 * flick;
      ledMat.emissiveIntensity = t > CUES.power ? 3 : 0;
      boardLed.emissiveIntensity = Math.sin(t * 9) > 0.2 ? 4 : 0;
      trace.draw(t);
      flagMeshes.forEach((f, i) => (f.rotation.x = 0.1 + 0.07 * Math.sin(t * 1.7 + i * 0.8)));
      applyCamera(t);
      renderer.render(scene, camera);
    },
    lighten() {
      renderer.setPixelRatio(Math.min(1, renderer.getPixelRatio() / 2));
      renderer.setSize(w, h, false);
    },
    dispose() {
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        for (const x of ([] as THREE.Material[]).concat(m.material ?? [])) {
          (x as THREE.MeshStandardMaterial).map?.dispose();
          x.dispose();
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

function duskTexture() {
  const c = document.createElement("canvas");
  c.width = 344;
  c.height = 424;
  const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 0, 330);
  g.addColorStop(0, "#26365e");
  g.addColorStop(0.55, "#7d6a86");
  g.addColorStop(0.85, "#d98f62");
  g.addColorStop(1, "#f0b678");
  x.fillStyle = g;
  x.fillRect(0, 0, 344, 424);
  x.fillStyle = "#dfe4f2";
  for (let i = 0; i < 26; i++) x.fillRect((i * 97) % 344, (i * 53) % 150, 1.6, 1.6);
  const ridge = (base: number, amp: number, col: string, k: number) => {
    x.fillStyle = col;
    x.beginPath();
    x.moveTo(0, 424);
    for (let i = 0; i <= 344; i += 4) x.lineTo(i, base - amp * Math.abs(Math.sin(i / k + base)) - amp * 0.35 * Math.sin(i / (k * 0.31)));
    x.lineTo(344, 424);
    x.fill();
  };
  ridge(330, 90, "#6b5d7a", 62);
  ridge(362, 52, "#413d58", 41);
  ridge(400, 34, "#1f2436", 27);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function plankTexture(a = "#5b4431", b = "#4f3a29", rep = 3) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const x = c.getContext("2d")!;
  for (let i = 0; i < 8; i++) {
    x.fillStyle = i % 2 ? a : b;
    x.fillRect(0, i * 64, 512, 64);
    for (let k = 0; k < 26; k++) {
      x.strokeStyle = `rgba(20,10,4,${0.05 + ((k * 13) % 7) * 0.012})`;
      x.beginPath();
      const y = i * 64 + ((k * 37) % 62) + 1;
      x.moveTo(0, y);
      x.bezierCurveTo(170, y + ((k * 5) % 7) - 3, 340, y - ((k * 3) % 7) + 3, 512, y);
      x.stroke();
    }
    x.fillStyle = "rgba(10,5,2,.55)";
    x.fillRect(0, i * 64, 512, 1.5);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep, rep);
  t.anisotropy = 8;
  return t;
}

function traceTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 188;
  const x = c.getContext("2d")!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return {
    tex,
    draw(t: number) {
      x.fillStyle = "#0e1a14";
      x.fillRect(0, 0, 256, 188);
      x.strokeStyle = "rgba(150,200,160,.18)";
      x.lineWidth = 1;
      x.beginPath();
      for (let i = 1; i < 8; i++) x.moveTo(i * 32, 0), x.lineTo(i * 32, 188);
      for (let i = 1; i < 6; i++) x.moveTo(0, i * 31), x.lineTo(256, i * 31);
      x.stroke();
      x.strokeStyle = "#a6e3a1";
      x.lineWidth = 2.5;
      x.beginPath();
      for (let i = 0; i <= 256; i += 2) {
        const p = i / 26 + t * 5;
        const y = 94 - 38 * Math.sin(p) - 12 * Math.sin(p * 3);
        if (i) x.lineTo(i, y);
        else x.moveTo(i, y);
      }
      x.stroke();
      tex.needsUpdate = true;
    },
  };
}
