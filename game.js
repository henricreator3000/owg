import * as THREE from 'three';

const W = () => window.innerWidth, H = () => window.innerHeight;
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(W(), H());
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fc7ea);
scene.fog = new THREE.Fog(0x9fc7ea, 260, 1500);

const cam1 = new THREE.PerspectiveCamera(65, W() / H(), 0.1, 3200);
const cam2 = new THREE.PerspectiveCamera(65, W() / H(), 0.1, 3200);

const hemi = new THREE.HemisphereLight(0xc8dcff, 0x5f7848, 1.05);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2d8, 1.6);
sun.position.set(80, 140, 60);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -170; sun.shadow.camera.right = 170;
sun.shadow.camera.top = 170; sun.shadow.camera.bottom = -170;
sun.shadow.camera.far = 500;
sun.shadow.bias = -0.0004;
scene.add(sun); scene.add(sun.target);

const mat = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85, metalness: 0.05 }, o));
function box(w, h, d, color, x, y, z, opts = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), opts.material || mat(color, opts.matOpts || {}));
  m.position.set(x, y, z);
  if (opts.ry) m.rotation.y = opts.ry;
  m.castShadow = opts.noShadow ? false : true;
  m.receiveShadow = true;
  scene.add(m);
  return m;
}
const colliders = [];
const solid = (x1, z1, x2, z2) => colliders.push({ x1: Math.min(x1, x2), z1: Math.min(z1, z2), x2: Math.max(x1, x2), z2: Math.max(z1, z2) });
const cylCols = [];
const solidCyl = (x, z, r) => cylCols.push({ x, z, r });
const addBoxSolid = (w, h, d, color, x, y, z, opts = {}) => {
  const m = box(w, h, d, color, x, y, z, opts);
  const ry = opts.ry || 0;
  const hw = (Math.abs(Math.cos(ry)) * w + Math.abs(Math.sin(ry)) * d) / 2;
  const hd = (Math.abs(Math.sin(ry)) * w + Math.abs(Math.cos(ry)) * d) / 2;
  solid(x - hw, z - hd, x + hw, z + hd);
  return m;
};
function hollowBuilding(x, z, w, d, h, color, doorSide, doorW, wallOpts = {}) {
  const t = 0.6;
  const mk = (sw, sx, sz, horizontal) => {
    const m = box(horizontal ? sw : t, h, horizontal ? t : sw, color, sx, h / 2, sz, { material: wallOpts.material ? wallOpts.material.clone() : undefined });
    return m;
  };
  const sides = [
    { id: 'n', cx: x, cz: z - d / 2, sw: w, horizontal: true },
    { id: 's', cx: x, cz: z + d / 2, sw: w, horizontal: true },
    { id: 'w', cx: x - w / 2, cz: z, sw: d, horizontal: false },
    { id: 'e', cx: x + w / 2, cz: z, sw: d, horizontal: false },
  ];
  for (const s of sides) {
    if (s.id === doorSide) {
      const seg = (s.sw - doorW) / 2;
      if (s.horizontal) {
        addBoxSolid(seg, h, t, color, x - (doorW / 2 + seg / 2), h / 2, s.cz, { material: wallOpts.material });
        addBoxSolid(seg, h, t, color, x + (doorW / 2 + seg / 2), h / 2, s.cz, { material: wallOpts.material });
      } else {
        addBoxSolid(t, h, seg, color, s.cx, h / 2, z - (doorW / 2 + seg / 2), { material: wallOpts.material });
        addBoxSolid(t, h, seg, color, s.cx, h / 2, z + (doorW / 2 + seg / 2), { material: wallOpts.material });
      }
    } else {
      mk(s.sw, s.cx, s.cz, s.horizontal);
      if (s.horizontal) solid(s.cx - s.sw / 2, s.cz - t / 2, s.cx + s.sw / 2, s.cz + t / 2);
      else solid(s.cx - t / 2, s.cz - s.sw / 2, s.cx + t / 2, s.cz + s.sw / 2);
    }
  }
  const roof = box(w + 1, 0.8, d + 1, wallOpts.roof || '#5a5f66', x, h + 0.4, z);
  const floor = box(w - 1, 0.15, d - 1, wallOpts.floor || '#c9c2b2', x, 0.08, z, { noShadow: true });
  return { roof, floor };
}

function noiseTexture(base, dots, dotColors, size = 256, count = 900) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  for (let i = 0; i < count; i++) {
    g.fillStyle = dotColors[(Math.random() * dotColors.length) | 0];
    g.globalAlpha = 0.25 + Math.random() * 0.4;
    g.beginPath(); g.arc(Math.random() * size, Math.random() * size, 1 + Math.random() * 2.5, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function windowTexture(wall, lit) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = wall; g.fillRect(0, 0, 256, 512);
  for (let y = 14; y < 500; y += 38) for (let x = 14; x < 244; x += 34) {
    g.fillStyle = '#f2f2ec';
    g.fillRect(x - 3, y - 3, 28, 32);
    g.fillStyle = Math.random() < 0.45 ? lit : '#9fc2dd';
    g.fillRect(x, y, 22, 26);
    g.fillStyle = 'rgba(255,255,255,0.25)';
    g.fillRect(x, y, 22, 8);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function grassTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#6a9a4e'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 50; i++) {
    g.fillStyle = ['rgba(140,125,70,0.10)', 'rgba(90,140,70,0.15)', 'rgba(110,160,85,0.12)'][i % 3];
    g.beginPath();
    g.ellipse(Math.random() * 512, Math.random() * 512, 20 + Math.random() * 55, 14 + Math.random() * 40, Math.random() * 3, 0, 7);
    g.fill();
  }
  for (let i = 0; i < 2600; i++) {
    g.strokeStyle = ['#4e7d3c', '#57893f', '#6aa64c', '#7ab457', '#5d9146'][(Math.random() * 5) | 0];
    g.globalAlpha = 0.35 + Math.random() * 0.4;
    g.lineWidth = 1 + Math.random();
    const bx = Math.random() * 512, by = Math.random() * 512;
    g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + (Math.random() - 0.5) * 6, by - 3 - Math.random() * 6); g.stroke();
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const grassTex = grassTexture();
grassTex.repeat.set(48, 48);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const roadMat = mat('#3d4149', { roughness: 0.95 });
function road(x, z, w, d, ry = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMat);
  m.rotation.x = -Math.PI / 2; m.rotation.z = ry;
  m.position.set(x, 0.06, z);
  m.receiveShadow = true;
  scene.add(m);
}
function markLine(x, z, len, horizontal) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(horizontal ? len : 0.5, horizontal ? 0.5 : len), mat('#d9d9c9'));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.07, z);
  scene.add(m);
}
road(0, 0, 620, 16, 0);
road(0, 0, 16, 620, Math.PI / 2);
const walkMat = mat('#b9b5aa', { roughness: 0.95 });
for (const s of [-9.6, 9.6]) {
  const w1 = new THREE.Mesh(new THREE.PlaneGeometry(620, 3), walkMat);
  w1.rotation.x = -Math.PI / 2; w1.position.set(0, 0.045, s); w1.receiveShadow = true; scene.add(w1);
  const w2 = new THREE.Mesh(new THREE.PlaneGeometry(3, 620), walkMat);
  w2.rotation.x = -Math.PI / 2; w2.position.set(s, 0.045, 0); w2.receiveShadow = true; scene.add(w2);
}
for (let s = -280; s <= 280; s += 112) { road(s, 0, 16, 560, Math.PI / 2); road(0, s, 560, 16); }
for (let i = -300; i < 300; i += 12) { markLine(i, 0, 6, true); markLine(0, i, 6, false); }
road(430, -180, 16, 400, Math.PI / 2);
road(430, -370, 700, 16);
road(650, -520, 16, 300, Math.PI / 2);
road(-300, 200, 16, 420, Math.PI / 2);
road(-380, 400, 200, 16);
road(-650, 250, 16, 340, Math.PI / 2);
road(-650, 90, 40, 16);
road(-650, -260, 16, 380, Math.PI / 2);
road(-450, 300, 16, 220, Math.PI / 2);
road(450, 130, 16, 250, Math.PI / 2);
road(450, 5, 130, 16);
for (const bx of [-70, 70]) { road(bx, 400, 16, 560, Math.PI / 2); markLine(bx, 400, 500, false); }

const water = new THREE.Mesh(new THREE.PlaneGeometry(3000, 640), new THREE.MeshStandardMaterial({ color: 0x1d6fa8, transparent: true, opacity: 0.82, roughness: 0.25, metalness: 0.35 }));
water.rotation.x = -Math.PI / 2;
water.position.set(0, 0.45, 1020);
scene.add(water);
const beach = new THREE.Mesh(new THREE.CircleGeometry(172, 48), mat('#d8c48a'));
beach.rotation.x = -Math.PI / 2;
beach.position.set(0, 0.5, 950);
beach.receiveShadow = true;
scene.add(beach);
const ISLAND = { x: 0, z: 950, r: 150 };
const BRIDGES = [{ x: -70, w: 14 }, { x: 70, w: 14 }];
const BR_Z1 = 700, BR_Z2 = 810;
const PLATFORMS = [];
const RAMPS = [];
for (const b of BRIDGES) {
  const deck = box(b.w, 1, BR_Z2 - BR_Z1 + 40, '#7a6a54', b.x, 5.5, (BR_Z1 + BR_Z2) / 2);
  deck.receiveShadow = true;
  for (const s of [-1, 1]) {
    const rail = box(0.5, 1.6, BR_Z2 - BR_Z1, '#c9c9c9', b.x + s * (b.w / 2 - 0.3), 7.2, (BR_Z1 + BR_Z2) / 2, { matOpts: { metalness: 0.5, roughness: 0.4 } });
    rail.castShadow = false;
    for (let z = BR_Z1; z <= BR_Z2; z += 15) box(0.4, 5.5, 0.4, '#a5a5a5', b.x + s * (b.w / 2 - 0.3), 3.2, z, { noShadow: true });
  }
  box(b.w + 4, 1.2, 1.4, '#8a7a5e', b.x, 6.6, BR_Z1 - 18);
  box(b.w + 4, 1.2, 1.4, '#8a7a5e', b.x, 6.6, BR_Z2 + 18);
}
const islandGround = new THREE.Mesh(new THREE.CircleGeometry(ISLAND.r, 48), new THREE.MeshStandardMaterial({ map: noiseTexture('#63a04b', 'g', ['#579142', '#6fb055', '#568f40']), roughness: 1 }));
islandGround.rotation.x = -Math.PI / 2;
islandGround.position.set(ISLAND.x, 2.05, ISLAND.z);
islandGround.receiveShadow = true;
scene.add(islandGround);
for (let i = 0; i < 10; i++) {
  const a = i / 10 * Math.PI * 2 + 0.3;
  const px = ISLAND.x + Math.cos(a) * (ISLAND.r - 14), pz = ISLAND.z + Math.sin(a) * (ISLAND.r - 14);
  addBoxSolid(1, 7, 1, '#8a6a44', px, 5.5, pz);
  for (let f = 0; f < 5; f++) {
    const leaf = box(5, 0.25, 1.4, '#3f9c3a', px, 9.3, pz, { noShadow: true });
    leaf.rotation.y = f / 5 * Math.PI * 2;
    leaf.rotation.z = 0.45;
    leaf.position.x += Math.cos(f / 5 * Math.PI * 2) * 2;
    leaf.position.z += Math.sin(f / 5 * Math.PI * 2) * 2;
  }
}
const tower = addBoxSolid(8, 26, 8, '#e8e2d4', ISLAND.x - 30, 15, ISLAND.z + 20);
box(10, 0.6, 10, '#c23b3b', tower.position.x, 28.3, tower.position.z);
box(3, 3, 0.4, '#7ec8ff', tower.position.x, 20, tower.position.z + 4.1);
PLATFORMS.push({ x1: -6, z1: 900, x2: 6, z2: 1000, h: 2.3 });

const stations = [{ x: 430, z: 0 }, { x: -430, z: 0 }];
const railPts = [];
for (let i = 0; i <= 160; i++) {
  const t = i / 160 * Math.PI * 2;
  railPts.push(new THREE.Vector3(Math.cos(t) * 430, 0.35, Math.sin(t) * 270));
}
const railCurve = new THREE.CatmullRomCurve3(railPts, true, 'catmullrom', 0.5);
const railMesh = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 220, 0.18, 6), mat('#5a5f66', { metalness: 0.7, roughness: 0.35 }));
railMesh.position.y = 0.15;
scene.add(railMesh);
const sleeperGeo = new THREE.BoxGeometry(3.4, 0.18, 0.9);
const sleeperMat = mat('#6b5236');
const sleeperCount = 130;
const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
const dummy = new THREE.Object3D();
for (let i = 0; i < sleeperCount; i++) {
  const p = railCurve.getPointAt(i / sleeperCount);
  const tg = railCurve.getTangentAt(i / sleeperCount);
  dummy.position.set(p.x, 0.12, p.z);
  dummy.rotation.y = Math.atan2(tg.x, tg.z);
  dummy.updateMatrix();
  sleepers.setMatrixAt(i, dummy.matrix);
}
scene.add(sleepers);
for (const st of stations) {
  PLATFORMS.push({ x1: st.x - 25, z1: -42, x2: st.x - 5, z2: 42, h: 3.2 });
  PLATFORMS.push({ x1: st.x + 5, z1: -42, x2: st.x + 25, z2: 42, h: 3.2 });
  RAMPS.push({ x1: st.x - 25, z1: 42, x2: st.x - 5, z2: 72, hA: 3.2, hB: 0, axis: 'z' });
  RAMPS.push({ x1: st.x + 5, z1: 42, x2: st.x + 25, z2: 72, hA: 3.2, hB: 0, axis: 'z' });
  const px = st.x;
  for (const s of [-1, 1]) {
    const plat = box(20, 0.5, 84, '#b8b2a6', px + s * 15, 3, 0);
    plat.receiveShadow = true;
    for (let i = -30; i <= 30; i += 15) {
      addBoxSolid(0.8, 6, 0.8, '#5d6a75', px + s * 20, 6, i);
    }
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 90, 20, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0x9fb4c4, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.5, transparent: true, opacity: 0.55 }));
    roof.rotation.z = Math.PI / 2;
    roof.rotation.y = Math.PI / 2;
    roof.position.set(px + s * 15, 9, 0);
    roof.castShadow = true;
    scene.add(roof);
  }
  addBoxSolid(26, 9, 20, '#d9d4c8', px, 4.5, st.z + 55, { material: new THREE.MeshStandardMaterial({ map: windowTexture('#cfc9bb', '#ffe9a8'), roughness: 0.7 }) });
  box(28, 1, 22, '#8c3232', px, 9.6, st.z + 55);
  box(6, 2.2, 0.5, '#22354d', px, 3.6, st.z + 44.8);
  box(1.6, 1.6, 0.4, '#f5f5f5', px - 8, 8.2, st.z + 44.6);
  addBoxSolid(1, 4.5, 1, '#333333', px + 10, 2.2, st.z + 44);
  box(1.6, 0.8, 1.2, '#e8e8e8', px + 10, 4.6, st.z + 44);
  for (let i = -30; i <= 30; i += 20) {
    box(2.6, 0.5, 0.9, '#6b4f33', px - 15, 3.7, i);
    box(2.6, 0.5, 0.9, '#6b4f33', px + 15, 3.7, i);
  }
  const sign = box(7, 1.6, 0.3, '#1d4f8c', px, 5.4, st.z - 43);
  sign.material = mat('#1d4f8c', { emissive: 0x123a66 });
}

const trainGroup = new THREE.Group();
scene.add(trainGroup);
const trainCars = [];
for (let i = 0; i < 4; i++) {
  const g = new THREE.Group();
  const isLoco = i === 0;
  const body = new THREE.Mesh(new THREE.BoxGeometry(3, 3.4, 13), mat(isLoco ? '#d84343' : '#e8e4da', { metalness: 0.4, roughness: 0.35 }));
  body.position.y = 2.6;
  body.castShadow = true;
  g.add(body);
  const win = new THREE.Mesh(new THREE.BoxGeometry(3.06, 1.1, 11), mat('#28405c', { metalness: 0.6, roughness: 0.15 }));
  win.position.y = 3.4;
  g.add(win);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.08, 0.5, 13), mat(isLoco ? '#f2c230' : '#3a6ea8'));
  stripe.position.y = 1.8;
  g.add(stripe);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 12.4), mat('#9aa2ab'));
  roof.position.y = 4.45;
  g.add(roof);
  trainGroup.add(g);
  trainCars.push({ g, offset: i * 14.5 });
}

function buildCityBuilding(x, z, w, d, h, color, style) {
  const tex = windowTexture(color, '#ffe9a8');
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }));
  m.position.set(x, h / 2, z);
  m.castShadow = true; m.receiveShadow = true;
  scene.add(m);
  solid(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
  if (style === 'tower') box(w + 1, 1.2, d + 1, '#4a4f57', x, h + 0.6, z, { noShadow: true });
  if (style === 'house') {
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 4.5, 4), mat('#a0432e'));
    roof.position.set(x, h + 2.2, z);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    scene.add(roof);
  }
  if (style === 'shop') box(w, 1, 2.4, '#e0645a', x, 3.6, z + d / 2 + 0.8);
  return m;
}
const citySpecs = [
  [-80, -90, 24, 22, 34, '#d3dde3', 'tower'], [-80, 90, 22, 20, 18, '#ecc9a4', 'house'],
  [80, -90, 26, 24, 46, '#b9cfe4', 'tower'], [80, 90, 20, 20, 14, '#e6b888', 'house'],
  [-190, -90, 22, 20, 26, '#e5d9c4', 'office'], [-190, 90, 24, 22, 40, '#c3d5e8', 'tower'],
  [190, -90, 24, 22, 30, '#e6cdaa', 'office'], [190, 90, 22, 20, 22, '#efe3c8', 'house'],
  [-80, -200, 22, 22, 22, '#f4ecdc', 'house'], [-80, 200, 26, 22, 52, '#a9c4dc', 'tower'],
  [80, -200, 24, 22, 26, '#ecd6b4', 'office'], [80, 200, 20, 20, 16, '#e6cbaa', 'house'],
  [-190, -200, 22, 22, 36, '#cfc6e4', 'tower'], [-190, 200, 24, 22, 20, '#f0e2c4', 'house'],
  [190, -200, 22, 22, 44, '#c2ded4', 'tower'], [190, 200, 24, 20, 28, '#e6cfae', 'office'],
];
for (const s of citySpecs) buildCityBuilding(s[0], s[1], s[2], s[3], s[4], s[5], s[6]);

hollowBuilding(0, 110, 30, 20, 9, '#e8dcc8', 'n', 6, { roof: '#c23b3b', material: new THREE.MeshStandardMaterial({ map: windowTexture('#e8dcc8', '#ffe9a8'), roughness: 0.7 }) });
box(8, 0.4, 3, '#8c8c94', 0, 4.7, 98);
box(30, 1, 2.4, '#e0645a', 0, 3.8, 99.4);
addBoxSolid(10, 1.2, 2, '#6b4f33', 0, 0.6, 108);
for (let i = 0; i < 3; i++) addBoxSolid(4, 2.6, 1, '#9a7a52', -9 + i * 9, 1.3, 118);
for (let i = 0; i < 6; i++) {
  const locker = box(1.6, 3.2, 1, i % 2 ? '#3a6ea8' : '#d8862a', -10 + i * 4, 1.6, 116);
  box(0.25, 0.25, 0.15, '#ffd34d', -10 + i * 4, 2.2, 115.4, { noShadow: true });
  solid(-10 + i * 4 - 0.8, 115.4, -10 + i * 4 + 0.8, 116.6);
}

for (let i = 0; i < 12; i++) {
  const lx = -280 + (i % 4) * 187, lz = -100 + Math.floor(i / 4) * 200;
  addBoxSolid(0.35, 7, 0.35, '#4a4f57', lx, 3.5, lz + 8);
  const bulb = box(1.6, 0.4, 0.8, '#ffe9a8', lx, 7.2, lz + 8, { noShadow: true });
  bulb.material = mat('#ffe9a8', { emissive: 0x554411 });
}

const MT = { x: -650, z: -480 };
const peaks = [{ x: -735, z: -480, r: 62, h: 118 }, { x: -565, z: -480, r: 58, h: 105 }];
for (const p of peaks) {
  const cone = new THREE.Mesh(new THREE.ConeGeometry(p.r, p.h, 9), mat('#6d6a62', { flatShading: true }));
  cone.position.set(p.x, p.h / 2, p.z);
  cone.castShadow = true; cone.receiveShadow = true;
  scene.add(cone);
  const snow = new THREE.Mesh(new THREE.ConeGeometry(p.r * 0.32, p.h * 0.24, 9), mat('#f2f5f8', { flatShading: true }));
  snow.position.set(p.x, p.h * 0.88, p.z);
  scene.add(snow);
  solidCyl(p.x, p.z, p.r * 0.85);
}
for (let i = 0; i < 22; i++) {
  const a = i / 22 * Math.PI * 2 + Math.random() * 0.2;
  const rr = 120 + Math.random() * 60;
  const rx = MT.x + Math.cos(a) * rr, rz = MT.z + Math.sin(a) * rr;
  if (Math.abs(rx - MT.x) < 90 && rz > -740 && rz < -240) continue;
  const w = 45 + Math.random() * 45, h = 45 + Math.random() * 60, d = 45 + Math.random() * 45;
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), mat('#716e64', { flatShading: true }));
  rock.scale.set(w / 2, h / 2, d / 2);
  rock.position.set(rx, h / 3, rz);
  rock.rotation.set(Math.random(), Math.random() * 3, Math.random());
  rock.castShadow = true; rock.receiveShadow = true;
  scene.add(rock);
  solid(rx - w / 2.4, rz - d / 2.4, rx + w / 2.4, rz + d / 2.4);
}
const TUN = { x1: -672, x2: -628, z1: -720, z2: -280 };
box(TUN.x2 - TUN.x1, 0.4, TUN.z2 - TUN.z1, '#43484f', -650, 0.15, -500, { noShadow: true });
for (const zz of [-300, -480, -660]) {
  addBoxSolid(4, 22, 5, '#8b8578', -674, 11, zz);
  addBoxSolid(4, 22, 5, '#8b8578', -626, 11, zz);
  addBoxSolid(56, 6, 5, '#8b8578', -650, 24, zz);
  const lampM = mat('#fff6c8', { emissive: 0x887744 });
  for (const lx of [-660, -640]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 8), lampM);
    lamp.position.set(lx, 19.5, zz);
    scene.add(lamp);
  }
}
road(-650, -275, 44, 60);
road(-650, -715, 44, 60);

PLATFORMS.push({ x1: -490, z1: -480, x2: -400, z2: -400, h: 12 });
RAMPS.push({ x1: -470, z1: -340, x2: -410, z2: -400, hA: 0, hB: 12, axis: 'z' });
const terrace = box(90, 1.2, 80, '#b9b2a4', -445, 11.6, -440);
terrace.receiveShadow = true;
const villaBody = new THREE.Mesh(new THREE.BoxGeometry(38, 10, 26), mat('#f2efe6', { roughness: 0.6 }));
villaBody.position.set(-460, 17, -452);
villaBody.castShadow = true; villaBody.receiveShadow = true;
scene.add(villaBody);
solid(-479, -465, -441, -439);
box(40, 1, 28, '#c8c2b4', -460, 22.4, -452);
const glassWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 8, 22), new THREE.MeshStandardMaterial({ color: 0x7ec8ff, transparent: true, opacity: 0.4, metalness: 0.7, roughness: 0.1 }));
glassWall.position.set(-441.2, 17, -452);
scene.add(glassWall);
const pool = new THREE.Mesh(new THREE.PlaneGeometry(18, 10), new THREE.MeshStandardMaterial({ color: 0x2fa8d8, roughness: 0.15, metalness: 0.4 }));
pool.rotation.x = -Math.PI / 2;
pool.position.set(-425, 12.3, -430);
scene.add(pool);
box(19, 0.5, 11, '#dcd6c8', -425, 12.1, -430, { noShadow: true });
box(4, 5, 0.4, '#6b4a2e', -460, 14.5, -438.8);

hollowBuilding(-380, -620, 50, 34, 14, '#8a8f96', 's', 8, { roof: '#5a5f66', material: new THREE.MeshStandardMaterial({ map: windowTexture('#9aa0a8', '#ffd88a'), roughness: 0.6, metalness: 0.3 }) });
for (const cx of [-396, -364]) {
  const chim = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.6, 34, 12), mat('#a04338'));
  chim.position.set(cx, 17, -648);
  chim.castShadow = true;
  scene.add(chim);
  solidCyl(cx, -648, 4);
}
const smokes = [];
const smokeTex = noiseTexture('#ffffff', 'w', ['#e8e8e8', '#d8d8d8'], 64, 200);
for (let i = 0; i < 10; i++) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0.5, color: 0xcccccc }));
  s.scale.set(8, 8, 1);
  scene.add(s);
  smokes.push({ s, t: i / 10, cx: i % 2 ? -396 : -364 });
}
const factoryInteriorLight = new THREE.PointLight(0xffd9a0, 30, 60);
factoryInteriorLight.position.set(-380, 10, -620);
scene.add(factoryInteriorLight);
for (let i = 0; i < 3; i++) {
  box(8, 2, 4, '#5a6a7a', -394 + i * 14, 1, -628);
}

road(650, -500, 520, 46);
markLine(650, -500, 480, true);
hollowBuilding(480, -395, 90, 30, 14, '#c8d2da', 's', 10, { roof: '#5a6570', material: new THREE.MeshStandardMaterial({ map: windowTexture('#c8d2da', '#bfe4ff'), roughness: 0.3, metalness: 0.4 }) });
box(10, 1, 2, '#6b4f33', 460, 0.5, -400);
box(10, 1, 2, '#6b4f33', 500, 0.5, -400);
box(8, 3, 0.5, '#1d2f4f', 480, 2, -382);
box(8, 2, 0.2, '#7fe08a', 480, 2, -381.6).material = mat('#7fe08a', { emissive: 0x1d4a26 });
const towerCtrl = new THREE.Mesh(new THREE.CylinderGeometry(4, 5, 30, 10), mat('#d8dde2'));
towerCtrl.position.set(560, 15, -395);
towerCtrl.castShadow = true;
scene.add(towerCtrl);
solidCyl(560, -395, 5);
const towerTop = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 5, 10), new THREE.MeshStandardMaterial({ map: windowTexture('#3a5a78', '#a8e0ff'), metalness: 0.5, roughness: 0.2 }));
towerTop.position.set(560, 32.5, -395);
scene.add(towerTop);
box(15, 1.2, 1.2, '#c23b3b', 560, 36, -395);
for (let i = 0; i < 4; i++) addBoxSolid(0.9, 13, 0.9, '#c8cdd2', 445 + i * 22, 6.5, -412);
const plane = new THREE.Group();
{
  const fus = new THREE.Mesh(new THREE.CapsuleGeometry(2.2, 20, 6, 12), mat('#f2f4f6', { metalness: 0.35, roughness: 0.3 }));
  fus.rotation.z = Math.PI / 2;
  fus.castShadow = true;
  plane.add(fus);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 10), mat('#3a6ea8', { metalness: 0.4 }));
  nose.position.x = 12.2;
  plane.add(nose);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(6, 0.5, 26), mat('#d8dde2'));
  wing.castShadow = true;
  plane.add(wing);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(3, 6, 0.5), mat('#c23b3b'));
  tail.position.set(-10.5, 3.5, 0);
  plane.add(tail);
  const tailW = new THREE.Mesh(new THREE.BoxGeometry(2, 0.4, 9), mat('#d8dde2'));
  tailW.position.set(-10.5, 1.2, 0);
  plane.add(tailW);
  for (const ez of [-6, -2, 2, 6]) {
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 3.4, 10), mat('#7a828a', { metalness: 0.6 }));
    eng.rotation.x = Math.PI / 2;
    eng.position.set(1, -1.4, ez);
    plane.add(eng);
  }
}
plane.position.set(410, 3.4, -500);
scene.add(plane);

const zoo = { x: 450, z: 250, w: 240, d: 180 };
for (const [fx, fz, fw, fd] of [[zoo.x - zoo.w / 2, zoo.z, 1.5, zoo.d], [zoo.x + zoo.w / 2, zoo.z, 1.5, zoo.d], [zoo.x, zoo.z - zoo.d / 2, zoo.w, 1.5], [zoo.x, zoo.z + zoo.d / 2, zoo.w, 1.5]]) {
  const fence = box(fw, 3.5, fd, '#8a6a48', fx, 1.75, fz);
  fence.castShadow = false;
  solid(fx - fw / 2, fz - fd / 2, fx + fw / 2, fz + fd / 2);
}
colliders.pop();
box(10, 3.5, 1.5, '#5a7a9a', zoo.x, 1.75, zoo.z - zoo.d / 2).material = mat('#5a7a9a', { transparent: true, opacity: 0.5 });
const zooSign = box(14, 2.5, 0.5, '#3f8c4f', zoo.x, 6, zoo.z - zoo.d / 2 - 1);
zooSign.material = mat('#3f8c4f', { emissive: 0x1d4a26 });
const pond = new THREE.Mesh(new THREE.CircleGeometry(16, 24), new THREE.MeshStandardMaterial({ color: 0x2f8cc8, roughness: 0.2, metalness: 0.3 }));
pond.rotation.x = -Math.PI / 2;
pond.position.set(zoo.x - 40, 0.12, zoo.z + 30);
scene.add(pond);
function animal(type, x, z) {
  const g = new THREE.Group();
  const c = { elephant: '#8f8f96', giraffe: '#d8a94e', lion: '#c8963e', zebra: '#e8e8e8', monkey: '#7a5a3a' }[type];
  const s = { elephant: [2.6, 1.6, 3.6], giraffe: [1.6, 2.2, 3], lion: [1.6, 1, 2.4], zebra: [1.4, 1.1, 2.4], monkey: [0.8, 0.7, 1.2] }[type];
  const body = new THREE.Mesh(new THREE.BoxGeometry(s[0], s[1], s[2]), mat(c));
  body.position.y = s[1] / 2 + (type === 'giraffe' ? 2 : 0.5);
  body.castShadow = true;
  g.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(s[0] * 0.55, s[1] * 0.6, s[0] * 0.6), mat(c));
  head.position.set(0, type === 'giraffe' ? 4.4 : body.position.y + s[1] / 2 + 0.5, s[2] / 2 + 0.3);
  head.castShadow = true;
  g.add(head);
  if (type === 'giraffe') {
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.6, 0.5), mat(c));
    neck.position.set(0, 3.2, s[2] / 2);
    g.add(neck);
  }
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, body.position.y, 6), mat(c));
    leg.position.set(lx * s[0] * 0.35, body.position.y / 2, lz * s[2] * 0.35);
    g.add(leg);
  }
  g.position.set(x, 0, z);
  scene.add(g);
  return { g, target: null, speed: 1.2 + Math.random() };
}
const animals = [
  animal('elephant', 400, 300), animal('elephant', 420, 320), animal('giraffe', 500, 300), animal('giraffe', 520, 280),
  animal('lion', 400, 200), animal('zebra', 500, 200), animal('zebra', 480, 190), animal('monkey', 460, 260),
];

const FARM = { x: -380, z: 420 };
hollowBuilding(FARM.x, FARM.z, 26, 18, 10, '#a8402f', 's', 6, { roof: '#7a2d22', floor: '#8a6a48' });
for (let i = 0; i < 4; i++) addBoxSolid(6, 1, 2, '#8a6a48', FARM.x - 8 + i * 5, 0.5, FARM.z - 4);
const silo = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 18, 14), mat('#c8ccd2', { metalness: 0.4, roughness: 0.4 }));
silo.position.set(FARM.x + 22, 9, FARM.z - 4);
silo.castShadow = true;
scene.add(silo);
solidCyl(FARM.x + 22, FARM.z - 4, 5);
const siloTop = new THREE.Mesh(new THREE.ConeGeometry(5, 4, 14), mat('#8a4a3a'));
siloTop.position.set(FARM.x + 22, 20, FARM.z - 4);
scene.add(siloTop);
const fieldTex = noiseTexture('#8a7a3f', 'g', ['#7a6a35', '#9a8a4a', '#6a7a2f'], 128, 500);
fieldTex.repeat.set(6, 6);
const field = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshStandardMaterial({ map: fieldTex, roughness: 1 }));
field.rotation.x = -Math.PI / 2;
field.position.set(FARM.x - 5, 0.1, FARM.z + 40);
field.receiveShadow = true;
scene.add(field);
const cropGeo = new THREE.ConeGeometry(0.5, 1.6, 5);
const cropMat = mat('#5a9c3a');
const crops = new THREE.InstancedMesh(cropGeo, cropMat, 120);
for (let i = 0; i < 120; i++) {
  dummy.position.set(FARM.x - 30 + (i % 12) * 5.2, 0.9, FARM.z + 25 + Math.floor(i / 12) * 3);
  dummy.rotation.y = 0;
  dummy.updateMatrix();
  crops.setMatrixAt(i, dummy.matrix);
}
scene.add(crops);
for (const fx of [FARM.x - 45, FARM.x + 45]) {
  const wind = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.8, 22, 8), mat('#e8e4da'));
  wind.position.set(fx, 11, FARM.z);
  wind.castShadow = true;
  scene.add(wind);
  solidCyl(fx, FARM.z, 2);
}

const treeTrunkGeo = new THREE.CylinderGeometry(0.4, 0.55, 3.2, 6);
const treeLeafGeo = new THREE.SphereGeometry(2.1, 8, 7);
const treeZones = [[-250, 500, 300, 250], [200, 450, 200, 200], [-900, -150, 250, 250], [750, 100, 250, 200], [-150, 800, 200, 150], [250, -750, 150, 150], [-150, -750, 200, 120]];
const treePos = [];
for (const [zx, zz, zw, zd] of treeZones) {
  for (let i = 0; i < 22; i++) {
    const tx = zx + (Math.random() - 0.5) * zw, tz = zz + (Math.random() - 0.5) * zd;
    if (Math.abs(tx) < 330 && Math.abs(tz) < 330) continue;
    treePos.push([tx, tz]);
  }
}
const trunks = new THREE.InstancedMesh(treeTrunkGeo, mat('#6b4a2e'), treePos.length);
const leaves = new THREE.InstancedMesh(treeLeafGeo, mat('#3f7c34', { flatShading: true }), treePos.length);
leaves.castShadow = true;
treePos.forEach(([tx, tz], i) => {
  const sc = 0.8 + Math.random() * 0.8;
  dummy.position.set(tx, 1.6 * sc, tz);
  dummy.scale.set(sc, sc, sc);
  dummy.rotation.set(0, Math.random() * 3, 0);
  dummy.updateMatrix();
  trunks.setMatrixAt(i, dummy.matrix);
  dummy.position.set(tx, 3.6 * sc, tz);
  dummy.updateMatrix();
  leaves.setMatrixAt(i, dummy.matrix);
});
scene.add(trunks); scene.add(leaves);

const clouds = [];
for (let i = 0; i < 14; i++) {
  const g = new THREE.Group();
  for (let j = 0; j < 3 + Math.random() * 3; j++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(9 + Math.random() * 10, 8, 7), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, roughness: 1 }));
    puff.position.set(j * 12 - 12, Math.random() * 4, Math.random() * 10 - 5);
    puff.scale.y = 0.5;
    g.add(puff);
  }
  g.position.set((Math.random() - 0.5) * 2400, 160 + Math.random() * 90, (Math.random() - 0.5) * 2400);
  scene.add(g);
  clouds.push(g);
}

function makePerson(x, z) {
  const g = new THREE.Group();
  const skin = mat(skinTones[(Math.random() * skinTones.length) | 0]);
  const shirt = mat(shirtTones[(Math.random() * shirtTones.length) | 0], { roughness: 0.75 });
  const pants = mat(pantTones[(Math.random() * pantTones.length) | 0]);
  const hair = mat(hairTones[(Math.random() * hairTones.length) | 0]);
  const torso = new THREE.Mesh(personGeos.torso, shirt);
  torso.position.y = 1.42;
  torso.castShadow = true;
  g.add(torso);
  const head = new THREE.Mesh(personGeos.head, skin);
  head.position.y = 2.32;
  g.add(head);
  const hairM = new THREE.Mesh(personGeos.hair, hair);
  hairM.position.set(0, 2.38, -0.03);
  g.add(hairM);
  const armL = new THREE.Mesh(personGeos.arm, shirt);
  armL.position.set(-0.52, 1.5, 0);
  armL.rotation.z = 0.08;
  g.add(armL);
  const armR = armL.clone();
  armR.position.x = 0.52;
  armR.rotation.z = -0.08;
  g.add(armR);
  const legL = new THREE.Mesh(personGeos.leg, pants);
  legL.position.set(-0.17, 0.52, 0);
  g.add(legL);
  const legR = legL.clone();
  legR.position.x = 0.17;
  g.add(legR);
  const shoeL = new THREE.Mesh(personGeos.shoe, mat('#2a2a2e'));
  shoeL.position.set(-0.17, 0.08, 0.06);
  g.add(shoeL);
  const shoeR = shoeL.clone();
  shoeR.position.x = 0.17;
  g.add(shoeR);
  const s = 0.92 + Math.random() * 0.18;
  g.scale.set(s, s, s);
  g.position.set(x, 0, z);
  scene.add(g);
  g.userData.legs = [legL, legR];
  return g;
}
const personGeos = {
  head: new THREE.SphereGeometry(0.32, 12, 10),
  hair: new THREE.SphereGeometry(0.345, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.15),
  torso: new THREE.CapsuleGeometry(0.35, 0.82, 4, 10),
  arm: new THREE.CapsuleGeometry(0.1, 0.72, 3, 8),
  leg: new THREE.CapsuleGeometry(0.135, 0.68, 3, 8),
  shoe: new THREE.BoxGeometry(0.26, 0.16, 0.48),
};
const skinTones = ['#f2cfa5', '#e6bd93', '#cf9a6a', '#a06a42', '#7a4e2e'];
const shirtTones = ['#c85a5a', '#5a8ac8', '#5ac87a', '#c8a85a', '#9a5ac8', '#e08a4a', '#4ab8b8', '#d8d8d8', '#7a8ca0', '#b06a8a'];
const pantTones = ['#33404f', '#4a4038', '#5a5a66', '#3a4a3a', '#6b5a45'];
const hairTones = ['#2a1d12', '#4a2f1d', '#7a5a33', '#b8a070', '#1d1d22', '#8a3a22'];
const NPC_ZONES = [
  { x: 0, z: 0, r: 300 }, { x: 430, z: 0, r: 70 }, { x: -430, z: 0, r: 70 },
  { x: 480, z: -400, r: 80 }, { x: 450, z: 250, r: 110 }, { x: -380, z: 420, r: 70 },
  { x: 0, z: 950, r: 110 }, { x: 150, z: -320, r: 90 }, { x: -150, z: 320, r: 90 },
  { x: 220, z: 100, r: 60 }, { x: -220, z: -100, r: 60 },
];
const npcs = [];
for (let i = 0; i < 80; i++) {
  const zone = NPC_ZONES[i % NPC_ZONES.length];
  const p = makePerson(zone.x + (Math.random() - 0.5) * zone.r, zone.z + (Math.random() - 0.5) * zone.r);
  npcs.push({ g: p, zone, target: null, speed: 1.6 + Math.random() * 1.4 });
}

function makeCar(color, x, z, heading, drivable) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1, 4.6), mat(color, { metalness: 0.55, roughness: 0.3 }));
  body.position.y = 0.9;
  body.castShadow = true;
  g.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2, 0.85, 2.3), mat('#20303f', { metalness: 0.6, roughness: 0.15 }));
  cabin.position.set(0, 1.75, -0.2);
  cabin.castShadow = true;
  g.add(cabin);
  const wheels = [];
  for (const [wx, wz] of [[-1, 1.5], [1, 1.5], [-1, -1.5], [1, -1.5]]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.35, 12), mat('#1a1a1a'));
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.45, wz);
    g.add(wheel);
    wheels.push(wheel);
  }
  const light = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.25, 0.1), mat('#fff2c0', { emissive: 0x554422 }));
  light.position.set(0, 0.9, 2.32);
  g.add(light);
  g.position.set(x, 0, z);
  g.rotation.y = heading;
  scene.add(g);
  return { g, x, z, heading, speed: 0, drivable, path: null, pathIdx: 0, wheels };
}
const carColors = ['#c23b3b', '#2f6fc2', '#e0a030', '#3aa05a', '#d8d8d8', '#30343a'];
const cars = [];
const parkedSpots = [[30, 60, 0], [-30, -60, Math.PI], [150, 30, Math.PI / 2], [-150, -30, -Math.PI / 2], [420, -200, 0], [600, -430, 0], [-320, 380, Math.PI / 2], [380, 120, Math.PI / 2]];
parkedSpots.forEach(([x, z, h], i) => cars.push(makeCar(carColors[i % carColors.length], x, z, h, true)));
const npcCarPaths = [
  [[-300, 0], [300, 0]], [[0, -300], [0, 300]],
  [[-560, 0], [560, 0]], [[430, -180], [430, -370], [650, -370]],
];
const npcCars = [];
npcCarPaths.forEach((path, i) => {
  const c = makeCar(carColors[(i + 3) % carColors.length], path[0][0], path[0][1], 0, false);
  c.path = path;
  c.pathIdx = 1 % path.length;
  c.speed = 10 + i * 1.5;
  npcCars.push(c);
});

const stars = [];
const starGeo = new THREE.OctahedronGeometry(0.9, 0);
const starMat = new THREE.MeshStandardMaterial({ color: 0xffd34d, emissive: 0xa87f10, metalness: 0.6, roughness: 0.25 });
const starSpots = [
  [0, 950], [40, 990], [-40, 910], [0, 860], [-70, 755], [70, 755],
  [0, 300], [150, 150], [-150, -150], [220, 0], [-220, 0], [0, -260],
  [430, 30], [-430, 30], [430, -100], [-430, -100],
  [-650, -300], [-650, -500], [-650, -680], [-445, -440], [-425, -425],
  [480, -430], [650, -500], [700, -460], [560, -395],
  [450, 200], [450, 300], [500, 250],
  [-380, 420], [-385, 460],
];
starSpots.forEach(([x, z], i) => {
  const s = new THREE.Mesh(starGeo, starMat);
  s.position.set(x, groundHeight(x, z) + 1.6, z);
  s.castShadow = true;
  scene.add(s);
  stars.push({ mesh: s, x, z, taken: false, phase: i });
});
const TOTAL_STARS = stars.length;

function groundHeight(x, z) {
  let h = 0;
  const dx = x - ISLAND.x, dz = z - ISLAND.z, d = Math.hypot(dx, dz);
  if (d < ISLAND.r) h = 2;
  else if (d < ISLAND.r + 20) h = 2 * (1 - (d - ISLAND.r) / 20);
  for (const p of PLATFORMS) {
    if (x >= p.x1 && x <= p.x2 && z >= p.z1 && z <= p.z2) h = Math.max(h, p.h);
  }
  for (const b of BRIDGES) {
    if (Math.abs(x - b.x) <= b.w / 2) {
      if (z >= BR_Z1 && z <= BR_Z2) h = Math.max(h, 6);
      else if (z >= BR_Z1 - 45 && z < BR_Z1) h = Math.max(h, 6 * (1 - (BR_Z1 - z) / 45));
      else if (z > BR_Z2 && z <= BR_Z2 + 40) h = Math.max(h, 6 - 4 * (z - BR_Z2) / 40);
    }
  }
  for (const r of RAMPS) {
    if (x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) {
      const t = r.axis === 'z' ? (z - r.z1) / (r.z2 - r.z1) : (x - r.x1) / (r.x2 - r.x1);
      h = Math.max(h, r.hA + (r.hB - r.hA) * t);
    }
  }
  return h;
}
function resolveCollisions(px, pz, r) {
  for (const c of colliders) {
    const cx = Math.max(c.x1, Math.min(px, c.x2));
    const cz = Math.max(c.z1, Math.min(pz, c.z2));
    const dx = px - cx, dz = pz - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 < r * r) {
      const d = Math.sqrt(d2) || 0.001;
      const push = (r - d) / d;
      px += dx * push;
      pz += dz * push;
    }
  }
  for (const c of cylCols) {
    const dx = px - c.x, dz = pz - c.z;
    const d = Math.hypot(dx, dz);
    if (d < c.r + r) {
      const push = (c.r + r - d) / (d || 0.001);
      px += dx * push;
      pz += dz * push;
    }
  }
  return [px, pz];
}

const keys = {};
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyP' && players.length < 2) addPlayer2();
  if (shopOpen && /^Digit[1-6]$/.test(e.code)) buyItem(parseInt(e.code.slice(5)) - 1);
});
window.addEventListener('keyup', e => keys[e.code] = false);

let audioCtx = null;
function beep(freq, dur = 0.12, type = 'square', vol = 0.04) {
  if (!audioCtx) return;
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.value = vol;
  o.connect(g); g.connect(audioCtx.destination);
  o.start();
  g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
  o.stop(audioCtx.currentTime + dur);
}

const players = [];
function createPlayer(id, color, spawn) {
  const g = new THREE.Group();
  const shirt = mat(color, { roughness: 0.65 });
  const pants = mat(id === 1 ? '#2b3a4a' : '#3a2b2b');
  const skin = mat('#e8b88f');
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 0.95, 4, 12), shirt);
  torso.position.y = 1.42; torso.castShadow = true; g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), skin);
  head.position.y = 2.32; head.castShadow = true; g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.1), mat(id === 1 ? '#4a2f1d' : '#1d1d22'));
  hair.position.set(0, 2.39, -0.03); g.add(hair);
  for (const ex of [-0.12, 0.12]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), mat('#20242c'));
    eye.position.set(ex, 2.36, 0.3);
    g.add(eye);
  }
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.72, 3, 8), pants);
  legL.position.set(-0.2, 0.52, 0); g.add(legL);
  const legR = legL.clone(); legR.position.x = 0.2; g.add(legR);
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.85, 3, 8), shirt);
  armL.position.set(-0.58, 1.5, 0); g.add(armL);
  const armR = armL.clone(); armR.position.x = 0.58; g.add(armR);
  for (const sx of [-0.2, 0.2]) {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.5), mat('#2a2a2e'));
    shoe.position.set(sx, 0.08, 0.06);
    g.add(shoe);
  }
  g.position.set(spawn.x, 0, spawn.z);
  scene.add(g);
  return {
    id, g, x: spawn.x, z: spawn.z, y: 0, vy: 0, yaw: 0,
    hp: 100, coins: 40, starsCollected: 0, onGround: true,
    speedMul: 1, jumpMul: 1, jetpack: false, fuel: 0, shield: 0, x2Until: -99,
    lastDamage: -99, invuln: 0, car: null, walkPhase: 0, moving: false,
    limbs: [legL, legR, armL, armR], spawn
  };
}
players.push(createPlayer(1, '#3a7bd5', { x: 8, z: -30 }));
function addPlayer2() {
  players.push(createPlayer(2, '#e05252', { x: -8, z: -30 }));
  document.getElementById('p2panel').style.display = 'block';
  beep(660, 0.15); setTimeout(() => beep(880, 0.2), 150);
}
function countStars() { return players.reduce((s, p) => s + p.starsCollected, 0); }

const ITEMS = [
  { name: '⛑ Médikit (+50 PV)', price: 30, buy: p => { p.hp = Math.min(100, p.hp + 50); } },
  { name: '👟 Sprint +35%', price: 60, buy: p => { p.speedMul = Math.min(2.05, p.speedMul + 0.35); } },
  { name: '🦘 Saut +30%', price: 60, buy: p => { p.jumpMul = Math.min(1.9, p.jumpMul + 0.3); } },
  { name: '🚀 Jetpack', price: 150, buy: p => { p.jetpack = true; p.fuel = 100; } },
  { name: '🛡 Bouclier 10 s', price: 40, buy: p => { p.shield = 10; } },
  { name: '⭐ Étoiles x2 (60 s)', price: 100, buy: p => { p.x2Until = elapsed + 60; } },
];
let shopOpen = false, shopPlayer = null;
const shopEl = document.getElementById('shop');
const shopItemsEl = document.getElementById('shopItems');
function renderShop() {
  shopItemsEl.innerHTML = ITEMS.map((it, i) =>
    '<div class="item"><span><span class="key">' + (i + 1) + '</span>' + it.name + '</span><span class="price">' + it.price + ' 🪙</span></div>'
  ).join('');
}
renderShop();
function toggleShop(p) {
  if (shopOpen && shopPlayer === p) { closeShop(); return; }
  shopOpen = true; shopPlayer = p;
  document.getElementById('shopSub').textContent = 'Joueur ' + p.id + ' — 🪙 ' + p.coins + ' pièces';
  shopEl.style.display = 'block';
}
function closeShop() { shopOpen = false; shopPlayer = null; shopEl.style.display = 'none'; }
function buyItem(i) {
  const it = ITEMS[i], p = shopPlayer;
  if (!it || !p) return;
  if (p.coins < it.price) { beep(160, 0.2, 'sawtooth'); return; }
  p.coins -= it.price;
  it.buy(p);
  document.getElementById('shopSub').textContent = 'Joueur ' + p.id + ' — 🪙 ' + p.coins + ' pièces';
  beep(760, 0.1); setTimeout(() => beep(1010, 0.14), 90);
}
const dmgflash = document.getElementById('dmgflash');
function damage(p, amount) {
  if (p.invuln > 0 || p.shield > 0 || p.hp <= 0) return;
  p.hp -= amount;
  p.lastDamage = elapsed;
  p.invuln = 0.8;
  dmgflash.style.opacity = 1;
  setTimeout(() => dmgflash.style.opacity = 0, 200);
  beep(140, 0.18, 'sawtooth', 0.06);
  if (p.hp <= 0) {
    p.hp = 100;
    p.x = p.spawn.x; p.z = p.spawn.z; p.y = 0; p.vy = 0;
    p.invuln = 3;
    beep(90, 0.5, 'sawtooth', 0.05);
  }
}

let hintText = '';
const hintEl = document.getElementById('hint');
let elapsed = 0;

function updatePlayer(p, dt) {
  const k = p.id === 1
    ? { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', jump: 'Space', act: 'KeyE', shop: 'KeyB' }
    : { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', jump: 'ShiftRight', act: 'Enter', shop: 'NumpadAdd' };
  if (keys[k.shop] && !p._shopLatch) {
    p._shopLatch = true;
    if (Math.hypot(p.x, p.z - 116) < 9) toggleShop(p);
  }
  if (!keys[k.shop]) p._shopLatch = false;
  if (keys[k.act] && !p._actLatch) {
    p._actLatch = true;
    if (p.car) {
      const c = p.car;
      p.car = null;
      p.x = c.x + Math.cos(c.heading) * 3.2;
      p.z = c.z - Math.sin(c.heading) * 3.2;
      p.y = groundHeight(p.x, p.z);
      p.g.visible = true;
      beep(220, 0.1);
    } else {
      let best = null, bd = 5;
      for (const c of cars) {
        const d = Math.hypot(p.x - c.x, p.z - c.z);
        if (d < bd) { bd = d; best = c; }
      }
      if (best) {
        p.car = best;
        p.g.visible = false;
        beep(440, 0.12);
      }
    }
  }
  if (!keys[k.act]) p._actLatch = false;
  if (shopOpen && shopPlayer === p) return;

  let mx = 0, mz = 0;
  if (keys[k.up]) mz -= 1;
  if (keys[k.down]) mz += 1;
  if (keys[k.left]) mx -= 1;
  if (keys[k.right]) mx += 1;
  const len = Math.hypot(mx, mz);
  p.moving = len > 0;
  if (p.car) {
    const c = p.car;
    const accel = p.moving ? (mz < 0 ? 22 : -14) : 0;
    c.speed += accel * dt;
    c.speed *= (1 - 1.1 * dt);
    c.speed = Math.max(-14, Math.min(34, c.speed));
    if (mx) c.heading -= mx * 1.9 * dt * Math.sign(c.speed || 1);
    const nx = c.x - Math.sin(c.heading) * c.speed * dt;
    const nz = c.z - Math.cos(c.heading) * c.speed * dt;
    const h = groundHeight(nx, nz);
    if (h > c.g.position.y + 2.2) {
      c.speed = -2;
    } else {
      const [rx, rz] = resolveCollisions(nx, nz, 1.7);
      c.x = rx; c.z = rz;
    }
    c.g.position.set(c.x, h, c.z);
    c.g.rotation.y = c.heading;
    for (const w of c.wheels) w.rotation.z += c.speed * dt * 2;
    p.x = c.x; p.z = c.z; p.y = c.g.position.y;
    p.yaw = c.heading;
    for (const o of players) if (o !== p && !o.car && o.invuln <= 0 && Math.hypot(o.x - c.x, o.z - c.z) < 2.6) { damage(o, 18); o.vy = 7; }
    return;
  }
  if (len > 0) {
    mx /= len; mz /= len;
    const spd = 9 * p.speedMul * (p.y < 0 ? 0.45 : 1);
    let nx = p.x + mx * spd * dt;
    let nz = p.z + mz * spd * dt;
    nx = Math.max(-1350, Math.min(1350, nx));
    nz = Math.max(-1350, Math.min(1350, nz));
    const targetYaw = Math.atan2(mx, mz);
    let dy = targetYaw - p.yaw;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    p.yaw += dy * Math.min(1, 12 * dt);
    const h = groundHeight(nx, nz);
    if (h - p.y > 1.4 && p.vy <= 0) { nx = p.x; nz = p.z; }
    else {
      const [rx, rz] = resolveCollisions(nx, nz, 0.55);
      p.x = rx; p.z = rz;
    }
    p.walkPhase += dt * 10 * p.speedMul;
  }
  const ground = groundHeight(p.x, p.z);
  const onTrain = trainCars.find(tc => {
    const dx = p.x - tc.g.position.x, dz = p.z - tc.g.position.z;
    return dx * dx + dz * dz < 40 && p.y > 2.2 && p.y < 5.5;
  });
  if (onTrain) {
    p.y = 4.4;
    p.vy = 0;
    p.onGround = true;
    p.x += trainDelta.x;
    p.z += trainDelta.z;
  } else if (p.jetpack && keys[k.jump] && p.fuel > 0 && p.vy < 6) {
    p.vy = Math.min(p.vy + 40 * dt, 7);
    p.fuel = Math.max(0, p.fuel - 28 * dt);
    p.onGround = false;
  } else {
    if (keys[k.jump] && p.onGround) {
      p.vy = 10.5 * p.jumpMul;
      p.onGround = false;
      beep(300, 0.08, 'sine', 0.03);
    }
    p.vy -= 26 * dt;
    p.y += p.vy * dt;
    if (p.y <= ground) {
      p.y = ground;
      p.vy = 0;
      p.onGround = true;
      if (p.jetpack) p.fuel = Math.min(100, p.fuel + 35 * dt);
    } else p.onGround = false;
  }
  const inWater = p.z > 700 && p.y < 1.2 && Math.hypot(p.x - ISLAND.x, p.z - ISLAND.z) > ISLAND.r + 19;
  if (inWater) damage(p, 9 * dt);
  p.invuln = Math.max(0, p.invuln - dt);
  p.shield = Math.max(0, p.shield - dt);
  if (elapsed - p.lastDamage > 8 && p.hp < 100) p.hp = Math.min(100, p.hp + 3 * dt);
  for (const tc of trainCars) {
    const dx = p.x - tc.g.position.x, dz = p.z - tc.g.position.z;
    if (dx * dx + dz * dz < 30 && p.y < 2) { damage(p, 40); p.vy = 9; const d = Math.hypot(dx, dz) || 1; p.x += dx / d * 6; p.z += dz / d * 6; }
  }
  for (const c of npcCars) {
    const dx = p.x - c.x, dz = p.z - c.z;
    if (dx * dx + dz * dz < 6.5 && p.y < 1.8 && p.invuln <= 0) { damage(p, 15); p.vy = 7; const d = Math.hypot(dx, dz) || 1; p.x += dx / d * 5; p.z += dz / d * 5; }
  }
  for (const s of stars) {
    if (s.taken) continue;
    if (Math.hypot(p.x - s.x, p.z - s.z) < 2.2 && Math.abs(p.y + 1 - s.mesh.position.y) < 3.5) {
      s.taken = true;
      s.mesh.visible = false;
      p.starsCollected++;
      p.coins += elapsed < p.x2Until ? 20 : 10;
      beep(880, 0.1); setTimeout(() => beep(1320, 0.14), 80);
      document.getElementById('starCount').textContent = countStars();
      if (countStars() >= TOTAL_STARS) {
        document.getElementById('victoryMsg').textContent = 'Vous avez collecté les ' + TOTAL_STARS + ' étoiles ! Joueur ' + p.id + ' remporte la partie ! 🎉';
        document.getElementById('victory').style.display = 'flex';
      }
    }
  }
  let nearCar = false;
  for (const c of cars) {
    if (Math.hypot(p.x - c.x, p.z - c.z) < 5) { nearCar = true; break; }
  }
  const dShop = Math.hypot(p.x, p.z - 116);
  if (!shopOpen) {
    if (dShop < 9) { hintText = 'Joueur ' + p.id + ' : [B] ouvrir le casier-boutique'; hintEl.textContent = hintText; hintEl.style.visibility = 'visible'; }
    else if (nearCar) { hintText = 'Joueur ' + p.id + ' : [E] conduire la voiture'; hintEl.textContent = hintText; hintEl.style.visibility = 'visible'; }
  }
  p.g.position.set(p.x, p.y, p.z);
  p.g.rotation.y = p.yaw;
  const swing = p.moving ? Math.sin(p.walkPhase) * 0.7 : 0;
  p.limbs[0].rotation.x = swing;
  p.limbs[1].rotation.x = -swing;
  p.limbs[2].rotation.x = -swing * 0.8;
  p.limbs[3].rotation.x = swing * 0.8;
}

function updateNPC(n, dt) {
  if (!n.target || Math.hypot(n.g.position.x - n.target.x, n.g.position.z - n.target.z) < 1.5) {
    n.target = { x: n.zone.x + (Math.random() - 0.5) * n.zone.r, z: n.zone.z + (Math.random() - 0.5) * n.zone.r };
  }
  const dx = n.target.x - n.g.position.x, dz = n.target.z - n.g.position.z;
  const d = Math.hypot(dx, dz) || 1;
  let nx = n.g.position.x + dx / d * n.speed * dt;
  let nz = n.g.position.z + dz / d * n.speed * dt;
  const h = groundHeight(nx, nz);
  if (h > n.g.position.y + 1.2) { n.target = null; return; }
  const [rx, rz] = resolveCollisions(nx, nz, 0.5);
  n.g.position.set(rx, h, rz);
  n.g.rotation.y = Math.atan2(dx, dz);
  n.g.userData.legs[0].rotation.x = Math.sin(elapsed * 8 + n.speed * 10) * 0.5;
  n.g.userData.legs[1].rotation.x = -Math.sin(elapsed * 8 + n.speed * 10) * 0.5;
}

let trainT = 0, trainSpeedT = 0.0034, trainWait = 0;
const lastTrainPos = railCurve.getPointAt(0);
const trainDelta = new THREE.Vector3();
const stationT = [0, 0.5];
function nearestStationDist(t) {
  let nearest = Infinity;
  for (const st of stationT) {
    let d = Math.abs(t - st);
    d = Math.min(d, 1 - d);
    nearest = Math.min(nearest, d);
  }
  return nearest;
}
function updateTrain(dt) {
  if (trainWait > 0) trainWait -= dt;
  else {
    const slow = nearestStationDist(trainT) < 0.02 ? Math.max(0.25, nearestStationDist(trainT) / 0.02) : 1;
    trainT = (trainT + trainSpeedT * slow * dt) % 1;
  }
  const p = railCurve.getPointAt(trainT);
  trainDelta.subVectors(p, lastTrainPos);
  lastTrainPos.copy(p);
  const len = railCurve.getLength();
  trainCars.forEach(tc => {
    const t = (trainT - tc.offset / len + 1) % 1;
    const cp = railCurve.getPointAt(t);
    const tg = railCurve.getTangentAt(t);
    tc.g.position.set(cp.x, 0.5, cp.z);
    tc.g.rotation.y = Math.atan2(tg.x, tg.z);
  });
  if (nearestStationDist(trainT) < 0.004 && trainWait <= 0) trainWait = 4;
}

const planeState = { phase: 0, t: 0 };
function updatePlane(dt) {
  planeState.t += dt;
  const s = planeState;
  if (s.phase === 0) {
    plane.position.x += 26 * dt;
    if (plane.position.x > 900) { s.phase = 1; }
  } else if (s.phase === 1) {
    plane.position.x += 34 * dt;
    plane.position.y += 16 * dt;
    if (plane.position.y > 120) { s.phase = 2; s.t = 0; }
  } else if (s.phase === 2) {
    const a = s.t * 0.22;
    plane.position.set(650 + Math.cos(a) * 300, 130, -500 + Math.sin(a) * 300);
    plane.rotation.set(0, -a + Math.PI / 2, 0.12);
    if (s.t > Math.PI * 2 / 0.22) { s.phase = 3; plane.position.y = 130; }
  } else {
    plane.position.x -= 30 * dt;
    plane.position.y = Math.max(3.4, plane.position.y - 14 * dt);
    if (plane.position.y <= 3.4 && plane.position.x < 430) {
      plane.position.set(410, 3.4, -500);
      plane.rotation.set(0, 0, 0);
      s.phase = 0;
    }
  }
}

function updateNpcCar(c, dt) {
  const target = c.path[c.pathIdx];
  const dx = target[0] - c.x, dz = target[1] - c.z;
  if (Math.hypot(dx, dz) < 6) { c.pathIdx = (c.pathIdx + 1) % c.path.length; return; }
  const want = Math.atan2(-dx, -dz);
  let dy = want - c.heading;
  while (dy > Math.PI) dy -= Math.PI * 2;
  while (dy < -Math.PI) dy += Math.PI * 2;
  c.heading += dy * Math.min(1, 3 * dt);
  c.x -= Math.sin(c.heading) * c.speed * dt;
  c.z -= Math.cos(c.heading) * c.speed * dt;
  c.g.position.set(c.x, groundHeight(c.x, c.z), c.z);
  c.g.rotation.y = c.heading;
  for (const w of c.wheels) w.rotation.z += c.speed * dt * 2;
}

function updateCamera(cam, p, dt) {
  const targetYaw = p.car ? p.car.heading : p.yaw;
  if (cam.userData.yaw === undefined) cam.userData.yaw = targetYaw;
  let dy = targetYaw - cam.userData.yaw;
  while (dy > Math.PI) dy -= Math.PI * 2;
  while (dy < -Math.PI) dy += Math.PI * 2;
  cam.userData.yaw += dy * Math.min(1, 4 * dt);
  const dist = p.car ? 13 : 9, h = p.car ? 6.5 : 4.6;
  const cx = p.x + Math.sin(cam.userData.yaw) * dist;
  const cz = p.z + Math.cos(cam.userData.yaw) * dist;
  cam.position.lerp(new THREE.Vector3(cx, p.y + h, cz), Math.min(1, 8 * dt));
  cam.lookAt(p.x, p.y + 2, p.z);
}

let lastTime = performance.now(), fpsFrames = 0, fpsTime = 0;
const fpsEl = document.getElementById('fps');
const hp1 = document.getElementById('hp1'), hp2 = document.getElementById('hp2');
const coins1 = document.getElementById('coins1'), coins2 = document.getElementById('coins2');
const spd1 = document.getElementById('spd1'), spd2 = document.getElementById('spd2');
const jmp1 = document.getElementById('jmp1'), jmp2 = document.getElementById('jmp2');
const fuel1 = document.getElementById('fuel1'), fuel2 = document.getElementById('fuel2');
const fuelwrap1 = document.getElementById('fuelwrap1'), fuelwrap2 = document.getElementById('fuelwrap2');
const sizeV = new THREE.Vector2();
let started = false;

function animate() {
  requestAnimationFrame(animate);
  const now = performance.now();
  let dt = (now - lastTime) / 1000;
  lastTime = now;
  dt = Math.min(dt, 0.05);
  if (!started) { renderer.render(scene, cam1); return; }
  elapsed += dt;

  fpsFrames++; fpsTime += dt;
  if (fpsTime >= 0.5) {
    fpsEl.textContent = 'FPS : ' + Math.round(fpsFrames / fpsTime);
    fpsFrames = 0; fpsTime = 0;
  }

  updateTrain(dt);
  updatePlane(dt);
  for (const n of npcs) updateNPC(n, dt);
  for (const a of animals) {
    if (!a.target || Math.hypot(a.g.position.x - a.target.x, a.g.position.z - a.target.z) < 1.5) {
      a.target = { x: 390 + Math.random() * 130, z: 170 + Math.random() * 150 };
    }
    const dx = a.target.x - a.g.position.x, dz = a.target.z - a.g.position.z;
    const d = Math.hypot(dx, dz) || 1;
    const [ax, az] = resolveCollisions(a.g.position.x + dx / d * a.speed * 0.5 * dt, a.g.position.z + dz / d * a.speed * 0.5 * dt, 1);
    a.g.position.set(ax, groundHeight(ax, az), az);
    a.g.rotation.y = Math.atan2(dx, dz);
  }
  for (const c of npcCars) updateNpcCar(c, dt);
  for (const cl of clouds) { cl.position.x += dt * 2.5; if (cl.position.x > 1300) cl.position.x = -1300; }
  for (const sm of smokes) {
    sm.t = (sm.t + dt * 0.12) % 1;
    sm.s.position.set(sm.cx, 36 + sm.t * 26, -648);
    sm.s.material.opacity = 0.45 * (1 - sm.t);
    const sc = 6 + sm.t * 12;
    sm.s.scale.set(sc, sc, 1);
  }
  for (const s of stars) {
    if (s.taken) continue;
    s.mesh.rotation.y += dt * 2;
    s.mesh.position.y = groundHeight(s.x, s.z) + 1.6 + Math.sin(elapsed * 2 + s.phase) * 0.35;
  }

  let hintShown = false;
  for (const p of players) {
    updatePlayer(p, dt);
    if (!hintShown && !shopOpen && hintEl.style.visibility === 'visible') hintShown = true;
  }
  if (!hintShown) hintEl.style.visibility = 'hidden';

  hp1.style.width = Math.max(0, players[0].hp) + '%';
  coins1.textContent = players[0].coins;
  spd1.textContent = players[0].speedMul.toFixed(2);
  jmp1.textContent = players[0].jumpMul.toFixed(2);
  if (players[0].jetpack) { fuelwrap1.style.display = 'block'; fuel1.style.width = players[0].fuel + '%'; }
  if (players[1]) {
    hp2.style.width = Math.max(0, players[1].hp) + '%';
    coins2.textContent = players[1].coins;
    spd2.textContent = players[1].speedMul.toFixed(2);
    jmp2.textContent = players[1].jumpMul.toFixed(2);
    if (players[1].jetpack) { fuelwrap2.style.display = 'block'; fuel2.style.width = players[1].fuel + '%'; }
  }

  sun.position.set(players[0].x + 80, 140, players[0].z + 60);
  sun.target.position.set(players[0].x, 0, players[0].z);

  const split = players.length > 1;
  renderer.getSize(sizeV);
  const w = sizeV.x, h = sizeV.y;
  if (split) {
    cam1.aspect = w / 2 / h; cam1.updateProjectionMatrix();
    cam2.aspect = w / 2 / h; cam2.updateProjectionMatrix();
    renderer.setScissorTest(true);
    renderer.setViewport(0, 0, w / 2, h);
    renderer.setScissor(0, 0, w / 2, h);
    renderer.render(scene, cam1);
    renderer.setViewport(w / 2, 0, w / 2, h);
    renderer.setScissor(w / 2, 0, w / 2, h);
    renderer.render(scene, cam2);
    renderer.setScissorTest(false);
  } else {
    cam1.aspect = w / h; cam1.updateProjectionMatrix();
    renderer.setViewport(0, 0, w, h);
    renderer.render(scene, cam1);
  }
  updateCamera(cam1, players[0], dt);
  if (players[1]) updateCamera(cam2, players[1], dt);
}

document.getElementById('playBtn').addEventListener('click', () => {
  document.getElementById('overlay').style.display = 'none';
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) audioCtx = new AC();
  started = true;
});
window.addEventListener('resize', () => {
  renderer.setSize(W(), H());
});
updateCamera(cam1, players[0], 0.016);
animate();
