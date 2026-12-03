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

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const wRand = mulberry32(20240601);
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
const glassMat = new THREE.MeshStandardMaterial({ color: 0x9fd4ee, transparent: true, opacity: 0.35, metalness: 0.6, roughness: 0.1 });
function textPanel(txt, w, h, bg, fg, x, y, z, ry) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g2 = c.getContext('2d');
  g2.fillStyle = bg; g2.fillRect(0, 0, 256, 64);
  g2.fillStyle = fg; g2.font = 'bold 32px Arial'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
  g2.fillText(txt, 128, 34);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }));
  m.position.set(x, y, z);
  if (ry) m.rotation.y = ry;
  scene.add(m);
  return m;
}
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
  const roofT = roofTexBase.clone();
  roofT.needsUpdate = true;
  roofT.repeat.set(Math.max(2, Math.round(w / 8)), Math.max(2, Math.round(d / 8)));
  const roof = box(w + 1, 0.8, d + 1, wallOpts.roof || '#5a5f66', x, h + 0.4, z, { material: new THREE.MeshStandardMaterial({ color: wallOpts.roof || '#5a5f66', map: roofT, roughness: 0.95 }) });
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
function windowTexture(wall, lit, seed) {
  const rng = mulberry32((seed || (wall.length * 131 + lit.length * 57 + wall.charCodeAt(1) * 17)) | 0);
  const cols = 3 + Math.floor(rng() * 3);
  const rowH = 76 + Math.floor(rng() * 34);
  const litP = 0.3 + rng() * 0.35;
  const tints = ['#cfe4f2', '#bcd8ea', '#d8e8f0', '#a8c8de', '#c2dce8'];
  const skyTop = tints[Math.floor(rng() * tints.length)];
  const frames = ['#e8e4da', '#d8d2c4', '#cfcac0', '#e2ddd2'];
  const frame = frames[Math.floor(rng() * frames.length)];
  const withBalconies = rng() < 0.45;
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = wall; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.05)';
    g.fillRect(Math.random() * 512, Math.random() * 1024, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  const grad = g.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, 'rgba(255,255,255,0.06)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.1)');
  g.fillStyle = grad; g.fillRect(0, 0, 512, 1024);
  g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 1;
  for (let by = 26; by < 1024; by += 10) {
    g.beginPath(); g.moveTo(0, by); g.lineTo(512, by); g.stroke();
  }
  const stepX = Math.floor(452 / cols);
  const winW = stepX - 22;
  const winH = rowH - 36;
  for (let y = 34; y < 1000 - rowH; y += rowH) {
    g.fillStyle = 'rgba(0,0,0,0.13)';
    g.fillRect(0, y + rowH - 24, 512, 5);
    for (let ci = 0; ci < cols; ci++) {
      const x = 30 + ci * stepX + 11;
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.fillRect(x - 5, y - 5, winW + 10, winH + 10);
      g.fillStyle = 'rgba(255,255,255,0.55)';
      g.fillRect(x - 6, y + winH + 4, winW + 12, 7);
      g.fillStyle = frame;
      g.fillRect(x - 4, y - 4, winW + 8, winH + 8);
      g.fillStyle = 'rgba(0,0,0,0.22)';
      g.fillRect(x - 1, y - 1, winW + 2, winH + 2);
      const sky = g.createLinearGradient(x, y, x, y + winH);
      sky.addColorStop(0, skyTop);
      sky.addColorStop(0.55, '#a8c8de');
      sky.addColorStop(1, '#8fb4cc');
      g.fillStyle = sky;
      g.fillRect(x + 2, y + 2, winW, winH);
      const r = rng();
      if (r < litP) {
        g.fillStyle = lit;
        g.globalAlpha = 0.75 + rng() * 0.25;
        g.fillRect(x + 2, y + 2, winW, winH);
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(40,25,10,0.5)';
        if (rng() < 0.5) g.fillRect(x + 2, y + winH / 2, winW, winH / 2);
      } else if (r < litP + 0.14) {
        g.fillStyle = 'rgba(245,240,220,0.85)';
        g.fillRect(x + 4 + rng() * (winW - 18), y + 2, 14, winH);
      }
      g.fillStyle = 'rgba(255,255,255,0.3)';
      g.beginPath(); g.moveTo(x + 2, y + winH - 12); g.lineTo(x + winW, y + 2); g.lineTo(x + winW, y + 14); g.lineTo(x + 10, y + winH); g.closePath(); g.fill();
      g.strokeStyle = '#3a3f45'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(x + 2 + winW / 2, y + 2); g.lineTo(x + 2 + winW / 2, y + winH); g.stroke();
      g.beginPath(); g.moveTo(x + 2, y + 2 + winH / 2); g.lineTo(x + winW, y + 2 + winH / 2); g.stroke();
      g.strokeStyle = '#585d63'; g.lineWidth = 2;
      g.strokeRect(x + 2, y + 2, winW, winH);
      if (withBalconies && ci === 0 && rng() < 0.6) {
        g.fillStyle = 'rgba(40,44,50,0.7)';
        g.fillRect(x - 8, y + winH + 12, winW + 52, 4);
        for (let b = 0; b < 8; b++) g.fillRect(x - 8 + b * ((winW + 52) / 8), y + winH + 16, 3, 12);
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function asphaltTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#3d4149'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const v = Math.random();
    g.fillStyle = v < 0.4 ? 'rgba(255,255,255,0.06)' : v < 0.8 ? 'rgba(0,0,0,0.09)' : 'rgba(160,165,175,0.12)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
  for (let i = 0; i < 14; i++) {
    g.strokeStyle = 'rgba(15,17,20,0.5)';
    g.lineWidth = 1 + Math.random() * 1.5;
    let cx = Math.random() * 512, cy = Math.random() * 512;
    g.beginPath(); g.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (Math.random() - 0.5) * 90; cy += (Math.random() - 0.5) * 90;
      g.lineTo(cx, cy);
    }
    g.stroke();
  }
  for (let i = 0; i < 6; i++) {
    g.fillStyle = 'rgba(90,95,100,0.18)';
    g.beginPath(); g.ellipse(Math.random() * 512, Math.random() * 512, 30 + Math.random() * 50, 20 + Math.random() * 30, Math.random() * 3, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function pavementTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#b4b0a5'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.07)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5);
  }
  g.strokeStyle = 'rgba(60,58,52,0.55)'; g.lineWidth = 3;
  for (let i = 0; i <= 4; i++) {
    g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke();
  }
  for (let i = 0; i < 10; i++) {
    g.fillStyle = 'rgba(120,118,105,0.25)';
    g.beginPath(); g.ellipse(Math.random() * 512, Math.random() * 512, 8 + Math.random() * 22, 6 + Math.random() * 14, Math.random() * 3, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function sandTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#dcc994'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 7000; i++) {
    const v = Math.random();
    g.fillStyle = v < 0.45 ? 'rgba(255,255,255,0.1)' : v < 0.85 ? 'rgba(160,130,80,0.12)' : 'rgba(120,95,60,0.14)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5);
  }
  g.strokeStyle = 'rgba(190,165,115,0.25)'; g.lineWidth = 2;
  for (let i = 0; i < 40; i++) {
    const ry = Math.random() * 512;
    g.beginPath(); g.moveTo(0, ry);
    for (let rx = 0; rx <= 512; rx += 32) g.lineTo(rx, ry + Math.sin(rx / 40 + i) * 5);
    g.stroke();
  }
  for (let i = 0; i < 30; i++) {
    g.fillStyle = 'rgba(240,238,225,0.7)';
    g.beginPath(); g.arc(Math.random() * 512, Math.random() * 512, 1.5 + Math.random() * 2.5, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function roofTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#8a8a88'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const v = Math.random();
    g.fillStyle = v < 0.4 ? 'rgba(255,255,255,0.12)' : v < 0.8 ? 'rgba(0,0,0,0.14)' : 'rgba(120,110,100,0.2)';
    g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function grassTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#67984c'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = ['rgba(110,150,75,0.10)', 'rgba(80,120,60,0.13)', 'rgba(130,170,90,0.10)', 'rgba(95,135,65,0.12)'][i % 4];
    g.beginPath();
    g.ellipse(Math.random() * 1024, Math.random() * 1024, 30 + Math.random() * 90, 20 + Math.random() * 70, Math.random() * 3, 0, 7);
    g.fill();
  }
  for (let i = 0; i < 26; i++) {
    g.fillStyle = 'rgba(125,105,70,0.13)';
    g.beginPath();
    g.ellipse(Math.random() * 1024, Math.random() * 1024, 15 + Math.random() * 40, 10 + Math.random() * 25, Math.random() * 3, 0, 7);
    g.fill();
  }
  for (let i = 0; i < 11000; i++) {
    g.strokeStyle = ['#4e7d3c', '#57893f', '#6aa64c', '#7ab457', '#5d9146', '#6f9e42'][(Math.random() * 6) | 0];
    g.globalAlpha = 0.3 + Math.random() * 0.45;
    g.lineWidth = 1 + Math.random();
    const bx = Math.random() * 1024, by = Math.random() * 1024;
    g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + (Math.random() - 0.5) * 7, by - 4 - Math.random() * 7); g.stroke();
  }
  for (let i = 0; i < 500; i++) {
    g.fillStyle = 'rgba(190,205,120,0.35)';
    g.beginPath(); g.arc(Math.random() * 1024, Math.random() * 1024, 1.5 + Math.random() * 2, 0, 7); g.fill();
  }
  for (let i = 0; i < 220; i++) {
    g.fillStyle = ['rgba(255,255,255,0.8)', 'rgba(255,220,90,0.85)', 'rgba(230,140,170,0.8)'][(Math.random() * 3) | 0];
    g.beginPath(); g.arc(Math.random() * 1024, Math.random() * 1024, 1 + Math.random() * 1.5, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const roofTexBase = roofTexture();
const grassTex = grassTexture();
grassTex.repeat.set(44, 44);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const asphaltTexBase = asphaltTexture();
function roadMatFor(w, d) {
  const tex = asphaltTexBase.clone();
  tex.needsUpdate = true;
  tex.repeat.set(Math.max(1, Math.round(w / 9)), Math.max(1, Math.round(d / 9)));
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 });
}
function road(x, z, w, d, ry = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMatFor(w, d));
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
const pavementTexBase = pavementTexture();
function walkMatFor(w, d) {
  const tex = pavementTexBase.clone();
  tex.needsUpdate = true;
  tex.repeat.set(Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(d / 2)));
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 });
}
for (const s of [-9.6, 9.6]) {
  const w1 = new THREE.Mesh(new THREE.PlaneGeometry(620, 3), walkMatFor(620, 3));
  w1.rotation.x = -Math.PI / 2; w1.position.set(0, 0.045, s); w1.receiveShadow = true; scene.add(w1);
  const w2 = new THREE.Mesh(new THREE.PlaneGeometry(3, 620), walkMatFor(3, 620));
  w2.rotation.x = -Math.PI / 2; w2.position.set(s, 0.045, 0); w2.receiveShadow = true; scene.add(w2);
}
for (let s = -280; s <= 280; s += 112) { road(s, 0, 16, 560, Math.PI / 2); road(0, s, 560, 16); }
road(392, 0, 16, 620, Math.PI / 2);
road(0, 392, 620, 16);
markLine(392, 0, 560, false);
markLine(0, 392, 560, true);
for (let i = -300; i < 300; i += 12) { markLine(i, 0, 6, true); markLine(0, i, 6, false); }
road(430, -180, 16, 400, Math.PI / 2);
road(430, -370, 700, 16);
road(650, -520, 16, 300, Math.PI / 2);
road(-300, 200, 16, 420, Math.PI / 2);
road(-380, 400, 200, 16);
road(-650, 250, 16, 340, Math.PI / 2);
road(-650, 90, 40, 16);
road(-500, -260, 16, 380, Math.PI / 2);
road(-450, 300, 16, 220, Math.PI / 2);
road(450, 130, 16, 250, Math.PI / 2);
road(450, 5, 130, 16);
for (const bx of [-70, 70]) { road(bx, 400, 16, 560, Math.PI / 2); markLine(bx, 400, 500, false); }
for (const sx of [-12.5, 12.5]) for (let i = -3; i <= 3; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 1.2), mat('#e6e4d8'));
  m.rotation.x = -Math.PI / 2;
  m.position.set(sx, 0.075, i * 2.2);
  m.receiveShadow = true;
  scene.add(m);
}
for (const sz of [-12.5, 12.5]) for (let i = -3; i <= 3; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 4), mat('#e6e4d8'));
  m.rotation.x = -Math.PI / 2;
  m.position.set(i * 2.2, 0.075, sz);
  m.receiveShadow = true;
  scene.add(m);
}

const CITY_ROADS = [-280, -168, -56, 56, 168, 280];
const dummy = new THREE.Object3D();
const onCityRoad = (x, z) => Math.abs(x) < 11 || Math.abs(z) < 11 || CITY_ROADS.some(s => Math.abs(x - s) < 11 || Math.abs(z - s) < 11) || Math.abs(Math.abs(x) - 392) < 11 || Math.abs(Math.abs(z) - 392) < 11;
const walkStrip = (w, d, x, z) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), walkMatFor(w, d));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.045, z); m.receiveShadow = true;
  scene.add(m);
};
for (const s of CITY_ROADS) {
  walkStrip(3, 568, s - 9.6, 0); walkStrip(3, 568, s + 9.6, 0);
  walkStrip(568, 3, 0, s - 9.6); walkStrip(568, 3, 0, s + 9.6);
}
walkStrip(3, 620, 392 - 9.6, 0); walkStrip(3, 620, 392 + 9.6, 0);
walkStrip(620, 3, 0, 392 - 9.6); walkStrip(620, 3, 0, 392 + 9.6);
const zebra = (cx, cz, horiz) => {
  for (let i = -3; i <= 3; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(horiz ? 1.1 : 6.4, horiz ? 6.4 : 1.1), mat('#eeeade'));
    m.rotation.x = -Math.PI / 2;
    m.position.set(horiz ? cx + i * 2.3 : cx, 0.078, horiz ? cz : cz + i * 2.3);
    m.receiveShadow = true;
    scene.add(m);
  }
};
for (const s of CITY_ROADS) {
  zebra(s, 10.6, true); zebra(s, -10.6, true);
  zebra(10.6, s, false); zebra(-10.6, s, false);
}
zebra(392, 10.6, true); zebra(392, -10.6, true); zebra(10.6, 392, false); zebra(-10.6, 392, false);
const lampPoleMat = mat('#3c434c', { metalness: 0.5, roughness: 0.5 });
const lampHeads = [];
function streetLamp(x, z, dx, dz) {
  if (onCityRoad(x, z)) return;
  const ry = Math.atan2(dx, dz);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 7.4, 8), lampPoleMat);
  pole.position.set(x, 3.7, z); pole.castShadow = true; scene.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 2.2), lampPoleMat);
  arm.position.set(x + dx * 1, 7.3, z + dz * 1); arm.rotation.y = ry; scene.add(arm);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 1.1), mat('#fff6d8', { emissive: 0xbfae60 }));
  head.position.set(x + dx * 2, 7.2, z + dz * 2);
  head.rotation.y = ry; scene.add(head);
  lampHeads.push(head);
  solidCyl(x, z, 0.4);
}
for (let lz = -290; lz <= 290; lz += 58) {
  if (Math.abs(lz) < 14) continue;
  streetLamp(-12.4, lz, 1, 0);
  streetLamp(12.4, lz + 29, -1, 0);
  streetLamp(lz + 29, -12.4, 0, 1);
  streetLamp(lz, 12.4, 0, -1);
}
const parkX = 33, parkZ = 112, parkW = 44, parkD = 86;
const parkGrass = new THREE.Mesh(new THREE.PlaneGeometry(parkW, parkD), new THREE.MeshStandardMaterial({ map: noiseTexture('#6fae4e', 'g', ['#63a344', '#7cbb5a', '#5a9c40', '#82c463']), roughness: 1 }));
parkGrass.rotation.x = -Math.PI / 2; parkGrass.position.set(parkX, 0.08, parkZ); parkGrass.receiveShadow = true;
scene.add(parkGrass);
for (const pth of [[parkX - 10, parkZ, 26, 4, true], [parkX + 8, parkZ - 24, 4, 48, false], [parkX + 8, parkZ + 24, 4, 34, false]]) {
  const pm = new THREE.Mesh(new THREE.PlaneGeometry(pth[2], pth[3]), walkMatFor(pth[2], pth[3]));
  pm.rotation.x = -Math.PI / 2; pm.position.set(pth[0], 0.1, pth[1]); pm.receiveShadow = true;
  scene.add(pm);
}
const parkPond = new THREE.Mesh(new THREE.CircleGeometry(12, 36), new THREE.MeshStandardMaterial({ color: 0x2f86b8, transparent: true, opacity: 0.85, roughness: 0.15, metalness: 0.4 }));
parkPond.rotation.x = -Math.PI / 2; parkPond.position.set(parkX - 6, 0.12, parkZ - 20);
scene.add(parkPond);
for (let pi = 0; pi < 14; pi++) {
  const pa = pi / 14 * Math.PI * 2;
  const pxs = parkX - 6 + Math.cos(pa) * 13.4, pzs = parkZ - 20 + Math.sin(pa) * 13.4;
  const pe = new THREE.Mesh(new THREE.CircleGeometry(1.1, 10), mat('#cfc8ba'));
  pe.rotation.x = -Math.PI / 2; pe.position.set(pxs, 0.11, pzs); pe.receiveShadow = true;
  scene.add(pe);
}
const parkBench = (x, z, ry) => {
  box(2.4, 0.12, 0.7, '#8a6a44', x, 0.62, z);
  box(2.4, 0.6, 0.12, '#8a6a44', x, 0.95, z + Math.sin(ry) * -0.3);
  for (const bs of [-1, 1]) box(0.14, 0.55, 0.6, '#4a4a4a', x + bs * 1, 0.3, z);
  solid(x - 1.3, z - 0.5, x + 1.3, z + 0.5);
};
parkBench(parkX - 16, parkZ - 6, 0); parkBench(parkX + 14, parkZ + 6, 0);
parkBench(parkX - 12, parkZ + 28, 0); parkBench(parkX + 12, parkZ + 28, 0);
parkBench(parkX + 12, parkZ - 34, 0); parkBench(parkX - 14, parkZ + 2, 0);
const hedgeMat = mat('#3d6e30', { flatShading: true });
for (let hx = -parkW / 2 + 4; hx <= parkW / 2 - 4; hx += 5) {
  for (const hz of [parkZ - parkD / 2 + 1.5, parkZ + parkD / 2 - 1.5]) {
    const hm = new THREE.Mesh(new THREE.SphereGeometry(1.15, 6, 5), hedgeMat);
    hm.position.set(parkX + hx, 0.8, hz); hm.scale.y = 0.75; hm.castShadow = true;
    scene.add(hm);
  }
}
for (let hz2 = parkZ - parkD / 2 + 7; hz2 <= parkZ + parkD / 2 - 7; hz2 += 5) {
  for (const hx2 of [parkX - parkW / 2 + 1.5, parkX + parkW / 2 - 1.5]) {
    const hm2 = new THREE.Mesh(new THREE.SphereGeometry(1.15, 6, 5), hedgeMat);
    hm2.position.set(hx2, 0.8, hz2); hm2.scale.y = 0.75; hm2.castShadow = true;
    scene.add(hm2);
  }
}
const cityTreeZones = [];
for (let tz = -300; tz <= 300; tz += 26) {
  if (Math.abs(tz) < 18) continue;
  if (CITY_ROADS.some(s => Math.abs(tz - s) < 14)) continue;
  cityTreeZones.push([-12.8, tz]);
  cityTreeZones.push([12.8, tz + 13]);
  cityTreeZones.push([tz, -12.8]);
  cityTreeZones.push([tz + 13, 12.8]);
}
for (const ptx of [[parkX - 16, parkZ + 16], [parkX + 16, parkZ + 16], [parkX - 16, parkZ + 34], [parkX + 16, parkZ + 34], [parkX - 18, parkZ - 36], [parkX + 16, parkZ - 36]]) cityTreeZones.push(ptx);
const cityTrees = cityTreeZones.filter(([tx, tz]) => !onCityRoad(tx, tz));
const cTreeTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.32, 3.4, 6), mat('#6b4a2e'), cityTrees.length);
const cTreeLeaf = new THREE.InstancedMesh(new THREE.SphereGeometry(1.9, 8, 7), mat('#4a8c3c', { flatShading: true }), cityTrees.length);
cTreeLeaf.castShadow = true;
cityTrees.forEach(([tx, tz], i) => {
  const sc = 0.85 + wRand() * 0.5;
  dummy.position.set(tx, 1.7 * sc, tz); dummy.scale.set(sc, sc, sc); dummy.rotation.set(0, wRand() * 3, 0);
  dummy.updateMatrix(); cTreeTrunk.setMatrixAt(i, dummy.matrix);
  dummy.position.set(tx, 3.9 * sc, tz); dummy.updateMatrix(); cTreeLeaf.setMatrixAt(i, dummy.matrix);
  solidCyl(tx, tz, 0.45);
});
scene.add(cTreeTrunk); scene.add(cTreeLeaf);
const flowerGeo = new THREE.SphereGeometry(0.28, 6, 5);
const flowerSpots = [];
for (let fi = 0; fi < 240; fi++) {
  const fx = (wRand() - 0.5) * 660, fz = (wRand() - 0.5) * 660;
  if (onCityRoad(fx, fz)) continue;
  if (fx > parkX - parkW / 2 - 4 && fx < parkX + parkW / 2 + 4 && fz > parkZ - parkD / 2 - 4 && fz < parkZ + parkD / 2 + 4) continue;
  flowerSpots.push([fx, fz]);
}
for (let pfi = 0; pfi < 46; pfi++) {
  const pfx = parkX - 18 + wRand() * 36, pfz = parkZ - 40 + wRand() * 80;
  if (Math.hypot(pfx - (parkX - 6), pfz - (parkZ - 20)) < 13.5) continue;
  flowerSpots.push([pfx, pfz]);
}
for (const [bx2, bz2] of [[-12.8, 40], [12.8, -40], [40, 12.8], [-40, -12.8], [-12.8, 220], [12.8, -220], [220, 12.8], [-220, -12.8]]) {
  for (let fb = 0; fb < 5; fb++) flowerSpots.push([bx2 + (wRand() - 0.5) * 2.4, bz2 + (wRand() - 0.5) * 3]);
}
const flowers = new THREE.InstancedMesh(flowerGeo, new THREE.MeshStandardMaterial({ roughness: 0.8 }), flowerSpots.length);
const fCols = ['#e84a6f', '#f2b80e', '#e8e4f2', '#c24ae8', '#f28c0e', '#e84a4a', '#f2f2f2'];
flowerSpots.forEach(([fx, fz], i) => {
  dummy.position.set(fx, 0.22, fz); dummy.scale.setScalar(0.7 + wRand() * 0.7); dummy.rotation.set(0, 0, 0);
  dummy.updateMatrix(); flowers.setMatrixAt(i, dummy.matrix);
  flowers.setColorAt(i, new THREE.Color(fCols[i % fCols.length]));
});
scene.add(flowers);
const tuftGeo = new THREE.ConeGeometry(0.32, 0.9, 5);
const tuftSpots = [];
for (let ti = 0; ti < 420; ti++) {
  const tx2 = (wRand() - 0.5) * 1200, tz2 = (wRand() - 0.5) * 1100;
  if (tz2 > 420) continue;
  if (Math.abs(tx2) < 700 && onCityRoad(tx2, tz2)) continue;
  tuftSpots.push([tx2, tz2]);
}
const tufts = new THREE.InstancedMesh(tuftGeo, new THREE.MeshStandardMaterial({ roughness: 1 }), tuftSpots.length);
const tCols = ['#5f9c40', '#6fae4e', '#55913a', '#7ab355', '#4f8a36'];
tuftSpots.forEach(([tx2, tz2], i) => {
  dummy.position.set(tx2, 0.42, tz2); dummy.scale.set(1, 0.7 + wRand() * 0.9, 1); dummy.rotation.set(0, wRand() * 3, 0);
  dummy.updateMatrix(); tufts.setMatrixAt(i, dummy.matrix);
  tufts.setColorAt(i, new THREE.Color(tCols[i % tCols.length]));
});
scene.add(tufts);

const water = new THREE.Mesh(new THREE.PlaneGeometry(3000, 640), new THREE.MeshStandardMaterial({ color: 0x1d6fa8, transparent: true, opacity: 0.82, roughness: 0.25, metalness: 0.35 }));
water.rotation.x = -Math.PI / 2;
water.position.set(0, 0.45, 770);
scene.add(water);
const sandTexBase = sandTexture();
const beachTex = sandTexBase.clone();
beachTex.needsUpdate = true;
beachTex.repeat.set(26, 26);
const beach = new THREE.Mesh(new THREE.CircleGeometry(172, 48), new THREE.MeshStandardMaterial({ map: beachTex, roughness: 1 }));
beach.rotation.x = -Math.PI / 2;
beach.position.set(0, 0.5, 700);
beach.receiveShadow = true;
scene.add(beach);
const ISLAND = { x: 0, z: 700, r: 150 };
const BRIDGES = [{ x: -70, w: 14 }, { x: 70, w: 14 }];
const BR_Z1 = 450, BR_Z2 = 560;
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
PLATFORMS.push({ x1: -6, z1: 650, x2: 6, z2: 750, h: 2.3 });

const stripTex = sandTexBase.clone();
stripTex.needsUpdate = true;
stripTex.repeat.set(90, 4);
const sandStrip = new THREE.Mesh(new THREE.PlaneGeometry(760, 34), new THREE.MeshStandardMaterial({ map: stripTex, roughness: 1 }));
sandStrip.rotation.x = -Math.PI / 2;
sandStrip.position.set(0, 0.12, 442);
sandStrip.receiveShadow = true;
scene.add(sandStrip);
for (let ui = 0; ui < 13; ui++) {
  const ux = -300 + ui * 50;
  if (Math.abs(Math.abs(ux) - 70) < 14) continue;
  addBoxSolid(0.15, 3.4, 0.15, '#d8d8d8', ux, 1.7, 442);
  const umbrellaC = ['#d84545', '#3a72c8', '#e0a030', '#4aa85a'][ui % 4];
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.1, 10), mat(umbrellaC, { roughness: 0.8 }));
  canopy.position.set(ux, 3.85, 442);
  canopy.castShadow = true;
  scene.add(canopy);
  const towelC = ['#e8e0d0', '#cfe0f0', '#f0d8c8'][ui % 3];
  const towel = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.6), mat(towelC, { roughness: 1 }));
  towel.rotation.x = -Math.PI / 2;
  towel.position.set(ux + 2.6, 0.15, 444);
  scene.add(towel);
}
for (const [bbx, bbz] of [[-160, 448], [30, 447], [190, 449]]) {
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), mat(['#d84a4a', '#e0b030', '#3a72c8'][(bbx > 0 ? 1 : 0) + (bbz > 448 ? 1 : 0)], { roughness: 0.5 }));
  ball.position.set(bbx, 0.6, bbz);
  ball.castShadow = true;
  scene.add(ball);
}
box(760, 0.2, 7, '#9a7648', 0, 0.16, 421, { noShadow: true });
for (let pi2 = 0; pi2 < 38; pi2++) box(0.3, 0.12, 7, '#7a5a34', -370 + pi2 * 20, 0.28, 421, { noShadow: true });
for (let i = 0; i < 8; i++) {
  const px2 = -350 + i * 100;
  addBoxSolid(0.5, 7, 0.5, '#a08150', px2, 3.5, 428);
  for (let f = 0; f < 5; f++) {
    const leaf = box(5.5, 0.25, 1.5, '#3f9c3a', px2, 7.3, 428, { noShadow: true });
    leaf.rotation.y = f / 5 * Math.PI * 2;
    leaf.rotation.z = 0.5;
    leaf.position.x += Math.cos(f / 5 * Math.PI * 2) * 2.2;
    leaf.position.z += Math.sin(f / 5 * Math.PI * 2) * 2.2;
  }
}
for (const [lx2, lz2] of [[-3, -2.5], [3, -2.5], [-3, 2.5], [3, 2.5]]) addBoxSolid(0.4, 5, 0.4, '#c8b89a', 120 + lx2, 2.5, 436 + lz2);
box(8, 0.4, 7, '#a9825a', 120, 5.2, 436);
box(6, 3, 5, '#e8e2d4', 120, 6.9, 436);
box(8, 0.5, 7, '#c23b3b', 120, 8.6, 436);
textPanel('POSTE DE SECOURS', 5.5, 0.9, '#c23b3b', '#ffffff', 120, 7.6, 433.4);
addBoxSolid(0.25, 3, 0.25, '#8a6a44', -108, 1.5, 440);
addBoxSolid(0.25, 3, 0.25, '#8a6a44', -92, 1.5, 440);
const vnet = new THREE.Mesh(new THREE.BoxGeometry(16, 2, 0.06), new THREE.MeshStandardMaterial({ color: 0xf5f5f5, transparent: true, opacity: 0.45 }));
vnet.position.set(-100, 2.4, 440);
scene.add(vnet);
for (let i = 0; i < 6; i++) {
  const buoy = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), mat(i % 2 ? '#e04030' : '#f2f2f2', { roughness: 0.5 }));
  buoy.position.set(-250 + i * 100, 0.45, 466 + (i % 2) * 6);
  scene.add(buoy);
}
for (let i = 0; i < 5; i++) {
  const jr = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2 - i * 0.25, 0), mat('#8a877e', { flatShading: true }));
  jr.position.set(372 + i * 7, 0.8, 450 + i * 5);
  jr.rotation.set(wRand(), wRand() * 3, wRand());
  jr.castShadow = true;
  scene.add(jr);
}
for (let i = 0; i < 10; i++) {
  const towel = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.6), mat(['#e8b0b0', '#b0d0e8', '#f0e0a8', '#b0e0c0'][i % 4], { roughness: 1 }));
  towel.rotation.x = -Math.PI / 2;
  towel.position.set(-240 + i * 53, 0.16, 701 + (i % 2) * 3);
  scene.add(towel);
}

const stations = [{ x: 460, z: 0, name: "GARE DE L'EST" }, { x: -460, z: 0, name: "GARE DE L'OUEST" }];
const railPts = [];
for (let i = 0; i <= 160; i++) {
  const t = i / 160 * Math.PI * 2;
  railPts.push(new THREE.Vector3(Math.cos(t) * 430, 0.35, Math.sin(t) * 270));
}
const railCurve = new THREE.CatmullRomCurve3(railPts, true, 'catmullrom', 0.5);
function railOffsetCurve(off) {
  const pts = [];
  for (let i = 0; i <= 220; i++) {
    const t = i / 220;
    const p = railCurve.getPointAt(t), tg = railCurve.getTangentAt(t);
    pts.push(new THREE.Vector3(p.x - tg.z * off, 0, p.z + tg.x * off));
  }
  return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);
}
const railMat = mat('#7a8088', { metalness: 0.75, roughness: 0.3 });
for (const off of [-0.75, 0.75]) {
  const rm = new THREE.Mesh(new THREE.TubeGeometry(railOffsetCurve(off), 260, 0.12, 6), railMat);
  rm.position.y = 0.5;
  scene.add(rm);
}
const sleeperGeo = new THREE.BoxGeometry(3.4, 0.18, 0.9);
const sleeperMat = mat('#6b5236');
const sleeperCount = 130;
const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
for (let i = 0; i < sleeperCount; i++) {
  const p = railCurve.getPointAt(i / sleeperCount);
  const tg = railCurve.getTangentAt(i / sleeperCount);
  dummy.position.set(p.x, 0.32, p.z);
  dummy.rotation.y = Math.atan2(tg.x, tg.z);
  dummy.updateMatrix();
  sleepers.setMatrixAt(i, dummy.matrix);
}
scene.add(sleepers);
const ballastGeo = new THREE.BoxGeometry(5.4, 0.3, 2.6);
const ballastMat = mat('#8d867a', { roughness: 1 });
const ballastCount = 380;
const ballast = new THREE.InstancedMesh(ballastGeo, ballastMat, ballastCount);
for (let i = 0; i < ballastCount; i++) {
  const p = railCurve.getPointAt(i / ballastCount);
  const tg = railCurve.getTangentAt(i / ballastCount);
  dummy.position.set(p.x, 0.15, p.z);
  dummy.rotation.y = Math.atan2(tg.x, tg.z);
  dummy.updateMatrix();
  ballast.setMatrixAt(i, dummy.matrix);
}
scene.add(ballast);
for (const st of stations) {
  PLATFORMS.push({ x1: st.x - 25, z1: -55, x2: st.x - 5, z2: 55, h: 3.2 });
  PLATFORMS.push({ x1: st.x + 5, z1: -55, x2: st.x + 25, z2: 55, h: 3.2 });
  RAMPS.push({ x1: st.x - 25, z1: 55, x2: st.x - 5, z2: 85, hA: 3.2, hB: 0, axis: 'z' });
  RAMPS.push({ x1: st.x + 5, z1: 55, x2: st.x + 25, z2: 85, hA: 3.2, hB: 0, axis: 'z' });
  const px = st.x;
  for (const s of [-1, 1]) {
    const plat = box(20, 0.5, 110, '#b8b2a6', px + s * 15, 3, 0);
    plat.receiveShadow = true;
    const edge = box(20, 0.3, 0.6, '#f2e28a', px + s * 15, 3.3, -s * 8.6, { noShadow: true });
    edge.material = mat('#f2e28a', { emissive: 0x5a4a10 });
    for (let i = -45; i <= 45; i += 15) {
      addBoxSolid(0.8, 6, 0.8, '#5d6a75', px + s * 20, 6, i);
    }
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 110, 20, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0x9fb4c4, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.5, transparent: true, opacity: 0.55 }));
    roof.rotation.z = Math.PI / 2;
    roof.rotation.y = Math.PI / 2;
    roof.position.set(px + s * 15, 9, 0);
    roof.castShadow = true;
    scene.add(roof);
    textPanel(st.name, 7, 1.5, '#1d4f8c', '#ffffff', px + s * 15, 6.6, 20);
    textPanel(st.name, 7, 1.5, '#1d4f8c', '#ffffff', px + s * 15, 6.6, 20, Math.PI);
  }
  const hall = hollowBuilding(px + 6, st.z + 64, 36, 26, 13, '#e3dcc9', 'n', 9, { roof: '#8c3232', material: new THREE.MeshStandardMaterial({ map: windowTexture('#e3dcc9', '#ffe9a8', Math.abs(Math.round(px * 3)) + 50), roughness: 0.7 }) });
  textPanel(st.name, 14, 2, '#1d4f8c', '#ffffff', px + 6, 10.5, 50.55, Math.PI);
  for (let wi = -2; wi <= 2; wi++) {
    const arch = box(3.4, 5, 0.2, '#a8cbe0', px + 6 + wi * 7, 7.5, 50.7, { noShadow: true });
    arch.material = glassMat;
  }
  const clockTower = addBoxSolid(4, 8, 4, '#d8d0c0', px + 20, 17, 53);
  box(5, 0.8, 5, '#8c3232', px + 20, 21.4, 53);
  const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.25, 20), mat('#f5f5f0'));
  clockFace.rotation.x = Math.PI / 2;
  clockFace.position.set(px + 20, 18.5, 50.85);
  scene.add(clockFace);
  const hand1 = box(0.12, 1.2, 0.06, '#222226', px + 20, 18.9, 50.68, { noShadow: true });
  const hand2 = box(0.1, 0.9, 0.06, '#222226', px + 20.35, 18.3, 50.68, { noShadow: true });
  hand2.rotation.z = Math.PI / 2.5;
  box(10, 1.1, 1.8, '#7a5230', px + 6, 0.55, st.z + 74);
  solid(px + 1, st.z + 73.1, px + 11, st.z + 74.9);
  const tGlass = new THREE.Mesh(new THREE.BoxGeometry(10, 1.6, 0.12), glassMat);
  tGlass.position.set(px + 6, 2.3, st.z + 74);
  scene.add(tGlass);
  textPanel('BILLETS & ABONNEMENTS', 9, 1.3, '#1d4f8c', '#ffe9a8', px + 6, 3.6, st.z + 73.6, Math.PI);
  for (let mi = 0; mi < 3; mi++) {
    const mx2 = px - 12 + mi * 5;
    addBoxSolid(1.3, 2.5, 0.9, mi === 2 ? '#2f6fc2' : '#c23b3b', mx2, 1.25, st.z + 48);
    const scr = box(0.9, 0.7, 0.08, '#7fe08a', mx2, 1.9, st.z + 47.5, { noShadow: true });
    scr.material = mat('#7fe08a', { emissive: 0x1d4a26 });
  }
  textPanel('TICKETS', 4, 1, '#1d1d22', '#7fe08a', px - 7, 3.4, st.z + 47.4, Math.PI);
  const board = box(8, 2.6, 0.25, '#101820', px + 20, 6, st.z + 64, { noShadow: true });
  for (let i2 = 0; i2 < 3; i2++) box(3, 0.4, 0.1, i2 % 2 ? '#ffd34d' : '#7fe08a', px + 20, 6.6 - i2 * 0.7, st.z + 63.85, { noShadow: true }).material = mat(i2 % 2 ? '#ffd34d' : '#7fe08a', { emissive: 0x333311 });
  for (let i = -35; i <= 35; i += 20) {
    box(2.6, 0.5, 0.9, '#6b4f33', px - 15, 3.7, i);
    box(2.6, 0.5, 0.9, '#6b4f33', px + 15, 3.7, i);
  }
  const hallLight = new THREE.PointLight(0xfff2d0, 50, 90);
  hallLight.position.set(px + 6, 10, st.z + 64);
  scene.add(hallLight);
}

const trainGroup = new THREE.Group();
scene.add(trainGroup);
const trainCars = [];
for (let i = 0; i < 4; i++) {
  const g = new THREE.Group();
  const isLoco = i === 0;
  const livery = mat(isLoco ? '#d84343' : '#f2efe8', { metalness: 0.45, roughness: 0.3 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(3, 3.2, 13), livery);
  body.position.y = 2.7;
  body.castShadow = true;
  g.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(3.06, 1.05, 10.4), mat('#22384f', { metalness: 0.7, roughness: 0.12 }));
  cab.position.y = 3.5;
  g.add(cab);
  for (const dz of [-4.4, 0, 4.4]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(3.08, 2, 0.8), mat(isLoco ? '#b83232' : '#c9c4b8'));
    door.position.set(0, 2.5, dz);
    g.add(door);
  }
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.4, 13.02), mat(isLoco ? '#f2c230' : '#3a6ea8'));
  stripe.position.y = 1.85;
  g.add(stripe);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.4, 12.6), mat('#9aa2ab', { metalness: 0.5 }));
  roof.position.y = 4.5;
  g.add(roof);
  const ac = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 3), mat('#b8bec6'));
  ac.position.y = 4.85;
  g.add(ac);
  for (const bz of [-4.2, 4.2]) {
    const bogie = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.6, 2.4), mat('#26282c', { metalness: 0.5, roughness: 0.6 }));
    bogie.position.set(0, 0.65, bz);
    g.add(bogie);
    for (const bx of [-1.1, 1.1]) for (const bwz of [-0.8, 0.8]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12), mat('#1a1a1c'));
      w.rotation.z = Math.PI / 2;
      w.position.set(bx, 0.42, bz + bwz);
      g.add(w);
    }
  }
  if (isLoco) {
    const nose = new THREE.Mesh(new THREE.BoxGeometry(3, 2.2, 1.9), mat('#d84343', { metalness: 0.45, roughness: 0.3 }));
    nose.position.set(0, 2.25, 7.1);
    nose.rotation.x = 0.3;
    g.add(nose);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1, 0.15), mat('#22384f', { metalness: 0.7, roughness: 0.12 }));
    windshield.position.set(0, 3.15, 6.85);
    windshield.rotation.x = 0.3;
    g.add(windshield);
    for (const hx of [-0.9, 0.9]) {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), mat('#fff6d8', { emissive: 0x998855 }));
      hl.position.set(hx, 1.4, 7.6);
      g.add(hl);
    }
    const panBase = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 2.2), mat('#33363c'));
    panBase.position.set(0, 5.05, 0);
    g.add(panBase);
    const panArm1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 0.08), mat('#33363c'));
    panArm1.position.set(0, 5.6, -0.5);
    panArm1.rotation.x = 0.6;
    g.add(panArm1);
    const panArm2 = panArm1.clone();
    panArm2.position.z = 0.5;
    panArm2.rotation.x = -0.6;
    g.add(panArm2);
    const panBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 2), mat('#33363c'));
    panBar.position.set(0, 6.15, 0);
    g.add(panBar);
  }
  trainGroup.add(g);
  trainCars.push({ g, offset: i * 14.5 });
}

const interiorLights = [];
function buildCityBuilding(x, z, w, d, h, color, style, name, accent) {
  const tex = windowTexture(color, '#ffe9a8', Math.abs(Math.round(x * 17 + z * 29)) + 1);
  const wallMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 });
  const topT = roofTexBase.clone();
  topT.needsUpdate = true;
  topT.repeat.set(Math.max(2, Math.round(w / 8)), Math.max(2, Math.round(d / 8)));
  const topMat = new THREE.MeshStandardMaterial({ color: '#6a6d72', map: topT, roughness: 0.95 });
  const front = z + d / 2;
  const wt = 0.6, doorW = 3.2, doorH = 3.6;
  const segW = (w - doorW) / 2;
  const mkWall = (sw, sx, sz, horiz) => {
    const mseg = new THREE.Mesh(new THREE.BoxGeometry(horiz ? sw : wt, h, horiz ? wt : sw), wallMat);
    mseg.position.set(sx, h / 2, sz);
    mseg.castShadow = true; mseg.receiveShadow = true;
    scene.add(mseg);
    return mseg;
  };
  mkWall(w + wt, x, z - d / 2, true);
  solid(x - (w + wt) / 2, z - d / 2 - wt / 2, x + (w + wt) / 2, z - d / 2 + wt / 2);
  mkWall(d, x - w / 2, z, false);
  solid(x - w / 2 - wt / 2, z - d / 2, x - w / 2 + wt / 2, z + d / 2);
  mkWall(d, x + w / 2, z, false);
  solid(x + w / 2 - wt / 2, z - d / 2, x + w / 2 + wt / 2, z + d / 2);
  mkWall(segW, x - (doorW + segW) / 2, front, true);
  solid(x - doorW / 2 - segW, front - wt / 2, x - doorW / 2, front + wt / 2);
  mkWall(segW, x + (doorW + segW) / 2, front, true);
  solid(x + doorW / 2, front - wt / 2, x + doorW / 2 + segW, front + wt / 2);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.3, h - doorH, wt), wallMat);
  lintel.position.set(x, doorH + (h - doorH) / 2, front);
  lintel.castShadow = true; lintel.receiveShadow = true;
  scene.add(lintel);
  const roofBox = new THREE.Mesh(new THREE.BoxGeometry(w + wt, 0.5, d + wt), topMat);
  roofBox.position.set(x, h + 0.25, z);
  roofBox.castShadow = true; roofBox.receiveShadow = true;
  scene.add(roofBox);
  if (style !== 'office') box(w + 0.6, 0.5, d + 0.6, '#a29c90', x, 0.25, z, { noShadow: true });
  if (style === 'tower') {
    box(w + 1, 1.2, d + 1, '#4a4f57', x, h + 0.6, z, { noShadow: true });
    box(w + 1.5, 0.5, d + 1.5, accent || '#8a94a2', x, h + 1.4, z, { noShadow: true });
    for (const cx2 of [-1, 1]) for (const cz2 of [-1, 1]) {
      box(w * 0.09, h, d * 0.09, '#cfd6dc', x + cx2 * (w / 2 - w * 0.045), h / 2, z + cz2 * (d / 2 - d * 0.045), { noShadow: true });
    }
    for (const [ax, az] of [[x - w * 0.25, z - d * 0.2], [x + w * 0.2, z + d * 0.25]]) box(2.2, 1.2, 1.6, '#8a8f96', ax, h + 1.7, az, { noShadow: true });
    addBoxSolid(0.18, 6, 0.18, '#b03a3a', x + w * 0.3, h + 4, z - d * 0.3, { noShadow: true });
    const warn = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), mat('#ff4444', { emissive: 0x881111 }));
    warn.position.set(x + w * 0.3, h + 7.2, z - d * 0.3);
    scene.add(warn);
    box(w * 0.4, 0.35, 1.8, accent || '#3a4a5c', x, 3.5, front + 0.7);
    box(0.28, 3.6, 0.4, '#24344a', x - 1.7, 1.8, front + 0.05);
    box(0.28, 3.6, 0.4, '#24344a', x + 1.7, 1.8, front + 0.05);
    box(3.7, 0.3, 0.4, '#24344a', x, 3.75, front + 0.05);
    box(2.6, 0.2, 0.4, '#cfd6dc', x, 2.9, front + 0.08, { noShadow: true });
    for (const wx of [-w * 0.3, w * 0.3]) box(2, 2.2, 0.2, glassMat, x + wx, 1.5, front + 0.04);
    for (const by of [h * 0.35, h * 0.6, h * 0.85]) {
      const bal = box(w * 0.5, 0.2, 1, '#c8ccd2', x, by, front + 0.5, { noShadow: true });
      bal.castShadow = true;
      box(w * 0.5, 0.5, 0.12, glassMat, x, by + 0.35, front + 0.95, { noShadow: true });
    }
  } else if (style === 'house') {
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 4.5, 4), mat(accent || '#a0432e'));
    roof.position.set(x, h + 2.2, z);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    scene.add(roof);
    box(w * 0.7, 0.3, d * 0.7, accent || '#a0432e', x, h + 0.35, z, { noShadow: true });
    addBoxSolid(1, 2.2, 1, '#8a7466', x + w * 0.28, h + 1.2, z - d * 0.25);
    box(0.6, 1.4, 0.6, '#8a8f96', x + w * 0.28, h + 2.7, z - d * 0.25, { noShadow: true });
    box(0.24, 3.6, 0.4, '#5a3a24', x - 1.7, 1.8, front + 0.05);
    box(0.24, 3.6, 0.4, '#5a3a24', x + 1.7, 1.8, front + 0.05);
    box(3.7, 0.28, 0.4, '#5a3a24', x, 3.75, front + 0.05);
    box(0.3, 2.4, 0.12, '#f2f2ec', x - 1, 1.3, front + 0.1, { noShadow: true });
    box(0.3, 2.4, 0.12, '#f2f2ec', x + 1, 1.3, front + 0.1, { noShadow: true });
    box(2.6, 0.25, 1.4, '#9a9a94', x, 0.15, front + 0.9);
    box(1.2, 0.12, 0.8, '#9a948a', x + 1.8, 0.1, front + 2, { noShadow: true });
    box(1.2, 0.12, 0.8, '#9a948a', x + 1.8, 0.1, front + 3.4, { noShadow: true });
    for (const wx of [-w * 0.28, w * 0.28]) {
      box(1.6, 1.4, 0.15, '#a8cbe0', x + wx, 2.8, front + 0.06);
      box(1.9, 0.15, 0.25, '#f2f2ec', x + wx, 2, front + 0.06);
      box(1.9, 0.15, 0.25, '#f2f2ec', x + wx, 3.6, front + 0.06);
      box(0.35, 1.5, 0.12, accent || '#5a7a9a', x + wx - 1.05, 2.8, front + 0.08, { noShadow: true });
      box(0.35, 1.5, 0.12, accent || '#5a7a9a', x + wx + 1.05, 2.8, front + 0.08, { noShadow: true });
      box(1.6, 0.18, 0.3, '#4a7a3a', x + wx, 2, front + 0.14, { noShadow: true });
      box(0.16, 0.16, 0.16, '#e05a5a', x + wx - 0.4, 2.16, front + 0.16, { noShadow: true });
      box(0.16, 0.16, 0.16, '#f0d060', x + wx + 0.4, 2.16, front + 0.16, { noShadow: true });
    }
    const bush1 = new THREE.Mesh(new THREE.SphereGeometry(0.7, 7, 6), mat('#3e6a30', { flatShading: true }));
    bush1.position.set(x - w * 0.42, 0.5, front + 1.2);
    bush1.castShadow = true;
    scene.add(bush1);
    const bush2 = bush1.clone();
    bush2.position.set(x + w * 0.42, 0.6, front + 1.6);
    bush2.scale.setScalar(1.2);
    scene.add(bush2);
  } else if (style === 'office') {
    box(w * 0.5, 0.8, d * 0.5, '#7a828a', x, h + 0.9, z, { noShadow: true });
    addBoxSolid(0.14, 5, 0.14, '#b8bec6', x - w * 0.3, h + 3, z, { noShadow: true });
    box(w, 1.2, 0.3, accent || '#31465c', x, h * 0.72, front + 0.02);
    for (const px2 of [-w * 0.42, 0, w * 0.42]) box(0.5, h * 0.6, 0.25, '#d4d9de', x + px2, h * 0.3, front + 0.06, { noShadow: true });
    box(w * 0.75, 0.35, 1.6, accent || '#31465c', x, 3.9, front + 0.6);
    box(3, 3, 0.3, glassMat, x - w * 0.22, 1.5, front + 0.06);
    box(2.2, 2.8, 0.14, glassMat, x + w * 0.15, 1.4, front + 0.04, { noShadow: true });
    box(w + 0.5, 0.4, d + 0.5, '#5a6068', x, 0.2, z, { noShadow: true });
    for (const wx of [-w * 0.28, w * 0.24]) box(1.8, 1.2, 0.15, glassMat, x + wx, h * 0.5, front + 0.04);
  } else if (style === 'shop') {
    box(w, 0.9, 2.5, accent || '#e0645a', x, 3.55, front + 0.8);
    for (let ai = 0; ai < 5; ai++) box(w / 5, 0.94, 2.52, ai % 2 ? '#f2efe6' : (accent || '#e0645a'), x - w / 2 + w / 10 + ai * w / 5, 3.55, front + 0.81, { noShadow: true });
    box(2, 2.8, 0.3, '#24344a', x, 1.4, front + 0.05);
    box(2.3, 0.25, 0.4, accent || '#e0645a', x, 2.95, front + 0.1, { noShadow: true });
    for (const wx of [-w * 0.3, w * 0.3]) {
      box(2.4, 1.8, 0.15, '#a8cbe0', x + wx, 2.6, front + 0.06);
      box(0.8, 0.5, 0.5, '#c8963e', x + wx - 0.4, 2.2, front + 0.3, { noShadow: true });
      box(0.6, 0.35, 0.5, '#4a7a3a', x + wx + 0.5, 2.25, front + 0.3, { noShadow: true });
      box(2.4, 0.18, 0.3, '#4a7a3a', x + wx, 1.6, front + 0.14, { noShadow: true });
    }
  }
  const vrnd = mulberry32((Math.abs(Math.round(x * 73 + z * 131)) + 7) | 0);
  const variant = Math.floor(vrnd() * 6);
  const variant2 = Math.floor(vrnd() * 4);
  if (variant2 === 0 && style !== 'house') {
    for (const [qx, qz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.7, h * 0.55, 0.7, '#e8e2d4', x + qx * (w / 2 + 0.1), h * 0.28, z + qz * (d / 2 + 0.1), { noShadow: true });
  } else if (variant2 === 1) {
    box(w + 0.3, 0.25, d + 0.3, '#cfc8ba', x, h * 0.52, z, { noShadow: true });
  } else if (variant2 === 2) {
    box(3.4, 0.35, 2.2, '#c8ccd2', x - w * 0.22, 0.32, front + 1.2);
    for (const px3 of [-1.4, 1.4]) addBoxSolid(0.35, 3.4, 0.35, '#d8d4c8', x - w * 0.22 + px3, 1.7, front + 1.9);
    box(3.8, 0.3, 2.6, glassMat, x - w * 0.22, 3.6, front + 1.2, { noShadow: true });
  } else {
    for (const wx2 of [-w * 0.3, w * 0.3]) box(2.2, 0.2, 0.3, accent || '#c8b08a', x + wx2, 1.1, front + 0.07, { noShadow: true });
  }
  if (style === 'tower') {
    if (variant === 0) {
      box(w * 0.62, 3.4, d * 0.62, '#c2c8ce', x, h + 4, z);
      box(w * 0.4, 2.8, d * 0.4, '#ccd2d8', x, h + 7.1, z);
      addBoxSolid(0.3, 7, 0.3, '#9aa0a8', x, h + 12, z);
      const spireBall = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), mat('#d4af37', { metalness: 0.8, roughness: 0.3 }));
      spireBall.position.set(x, h + 16, z);
      scene.add(spireBall);
    } else if (variant === 1) {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.34, w * 0.34, 0.4, 20), mat('#3a4048', { roughness: 0.8 }));
      pad.position.set(x, h + 1.7, z);
      scene.add(pad);
      for (const hpx of [-1.6, 1.6]) box(0.5, 0.16, 3.4, '#f2f4f6', x + hpx, h + 1.95, z, { noShadow: true });
      box(2.7, 0.16, 0.5, '#f2f4f6', x, h + 1.95, z, { noShadow: true });
    } else if (variant === 2) {
      box(w * 0.6, 0.3, d * 0.5, '#5a8a4a', x, h + 1.5, z, { noShadow: true });
      for (const gx of [-w * 0.18, w * 0.16]) {
        addBoxSolid(0.25, 2, 0.25, '#6a4a2e', x + gx, h + 2.6, z);
        const crown = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), mat('#3e8a38', { flatShading: true }));
        crown.position.set(x + gx, h + 4, z);
        scene.add(crown);
      }
      box(2.4, 0.35, 1, '#8a6a44', x, h + 1.8, z + d * 0.14);
    } else if (variant === 3) {
      for (const lx2 of [-1.4, 1.4]) for (const lz2 of [-1.4, 1.4]) addBoxSolid(0.22, 4, 0.22, '#8a8f96', x + w * 0.2 + lx2, h + 3.4, z - d * 0.15 + lz2);
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 3, 12), mat('#a0785a', { roughness: 0.7 }));
      tank.position.set(x + w * 0.2, h + 7, z - d * 0.15);
      tank.castShadow = true;
      scene.add(tank);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.2, 12), mat('#7a5a42'));
      cap.position.set(x + w * 0.2, h + 9.1, z - d * 0.15);
      scene.add(cap);
    } else if (variant === 4) {
      for (const plx of [-w * 0.22, w * 0.22]) addBoxSolid(0.3, 6, 0.3, '#5a6068', x + plx, h + 3.4, z);
      box(w * 0.56, 0.3, 0.3, '#5a6068', x, h + 6.4, z, { noShadow: true });
      textPanel(['PUB', 'RADIO FM', 'SOLDES'][Math.floor(vrnd() * 3)], w * 0.42, 2, '#e04a3a', '#ffffff', x, h + 4.6, z + 0.2);
    } else {
      for (const anx of [-w * 0.24, w * 0.2]) {
        addBoxSolid(0.22, 9 + vrnd() * 4, 0.22, '#b8bec6', x + anx, h + 6, z);
        const bcn = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), mat('#ff4444', { emissive: 0x881111 }));
        bcn.position.set(x + anx, h + 11.5, z);
        scene.add(bcn);
      }
    }
  } else if (style === 'house') {
    if (variant === 0) {
      box(4.4, 0.3, 2.6, '#b9b2a4', x, 0.3, front + 1.7);
      for (const pp of [-1.8, 1.8]) addBoxSolid(0.3, 3, 0.3, '#f2efe6', x + pp, 1.8, front + 2.6);
      box(5, 0.3, 3.2, accent || '#a0432e', x, 3.4, front + 1.9);
    } else if (variant === 1) {
      for (const pgx of [-2, 0, 2]) addBoxSolid(0.22, 2.6, 0.22, '#8a6a44', x + pgx, 1.3, front + 3.4);
      box(5.4, 0.25, 2.2, '#8a6a44', x, 2.7, front + 3.4, { noShadow: true });
      box(5.4, 0.2, 2.4, '#3e8a38', x, 2.55, front + 3.4, { noShadow: true });
    } else if (variant === 2) {
      box(2.6, 2, 1.2, '#a8cbe0', x + w * 0.3, 1.6, front + 0.55);
      box(3, 0.25, 1.6, accent || '#a0432e', x + w * 0.3, 2.75, front + 0.55, { noShadow: true });
    } else {
      const shed = box(2.4, 2, 1.8, '#9a7a52', x - w * 0.38, 1, front + 2.4);
      shed.castShadow = true;
      const shedRoof = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.9, 4), mat('#5a4a3a'));
      shedRoof.position.set(x - w * 0.38, 2.4, front + 2.4);
      shedRoof.rotation.y = Math.PI / 4;
      scene.add(shedRoof);
      for (let fi = 0; fi < 3; fi++) addBoxSolid(0.14, 1, 0.14, '#a89880', x + w * 0.1 + fi * 0.7, 0.5, front + 3.2);
    }
  } else if (style === 'office') {
    if (variant === 0) {
      box(w * 0.7, 2.4, d * 0.7, '#c2c8ce', x, h + 2.2, z);
      box(w * 0.5, 2, d * 0.5, '#ccd2d8', x, h + 4.4, z);
    } else if (variant === 1) {
      const glassCorner = new THREE.Mesh(new THREE.BoxGeometry(2.4, h, 2.4), glassMat);
      glassCorner.position.set(x + w / 2 - 1.2, h / 2, z - d / 2 + 1.2);
      scene.add(glassCorner);
    } else if (variant === 2) {
      const pad2 = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 0.35, 18), mat('#3a4048'));
      pad2.position.set(x, h + 1.5, z);
      scene.add(pad2);
      const clock = new THREE.Mesh(new THREE.CircleGeometry(1.1, 20), mat('#f4f4f0'));
      clock.position.set(x, h * 0.82, front + 0.12);
      scene.add(clock);
      box(0.14, 0.7, 0.06, '#22262c', x + 0.2, h * 0.82 + 0.3, front + 0.18, { noShadow: true });
      box(0.5, 0.12, 0.06, '#22262c', x + 0.4, h * 0.82 + 0.05, front + 0.18, { noShadow: true });
    } else {
      for (const sx2 of [-1, 1]) {
        const fin = box(0.4, h * 0.8, d * 0.55, accent || '#31465c', x + sx2 * (w / 2 - 0.2), h * 0.42, z, { noShadow: true });
        fin.castShadow = true;
      }
    }
  } else if (style === 'shop') {
    if (variant === 0) {
      for (const dx2 of [-w * 0.3, w * 0.3]) {
        box(1.2, 0.9, 1.2, '#8a6a44', x + dx2, 0.45, front + 1.6);
        box(1.6, 0.15, 1.6, '#a8845a', x + dx2, 0.98, front + 1.6, { noShadow: true });
      }
    } else if (variant === 1) {
      box(3, 1.8, 2.4, '#a8a49a', x + w * 0.2, h + 0.9, z - d * 0.1);
      for (const acx of [-1.5, 1.5]) box(1, 0.7, 0.8, '#c8ccd2', x + w * 0.2 + acx, h + 2.2, z - d * 0.1, { noShadow: true });
    } else if (variant === 2) {
      for (const dx3 of [-w * 0.35, w * 0.35]) {
        box(1.4, 0.8, 0.9, '#c8963e', x + dx3, 0.4, front + 1.8);
        box(0.5, 0.4, 0.5, '#e05a5a', x + dx3 - 0.3, 1, front + 1.8, { noShadow: true });
        box(0.5, 0.4, 0.5, '#4a8ad8', x + dx3 + 0.3, 1, front + 1.8, { noShadow: true });
      }
    } else {
      for (const bpx of [-w * 0.42, w * 0.42]) {
        addBoxSolid(0.12, 3.4, 0.12, '#8a8f96', x + bpx, 1.7, front + 1.4);
        box(0.9, 0.6, 0.06, accent || '#e0645a', x + bpx, 3, front + 1.42, { noShadow: true });
      }
      box(w * 0.8, 0.5, 0.1, '#f2efe6', x, 3.4, front + 0.12, { noShadow: true });
    }
  }
  const iw = w - 2.4, id2 = d - 2.4;
  const floorCol = style === 'tower' ? '#c8ccd2' : style === 'office' ? '#b8ae9e' : style === 'shop' ? '#c9b8a0' : '#a0764e';
  const floorM = new THREE.Mesh(new THREE.BoxGeometry(w - 1, 0.12, d - 1), mat(floorCol, { roughness: 0.85 }));
  floorM.position.set(x, 0.06, z);
  floorM.receiveShadow = true;
  scene.add(floorM);
  const ceilM = new THREE.Mesh(new THREE.BoxGeometry(w - 1, 0.3, d - 1), mat('#e8e4da', { roughness: 0.9 }));
  ceilM.position.set(x, 6.75, z);
  scene.add(ceilM);
  const lampP = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 2.6), mat('#fff6dc', { emissive: 0xbbaa77 }));
  lampP.position.set(x, 6.55, z);
  scene.add(lampP);
  box(w - 1.6, 1, 0.14, '#e2ddd2', x, 0.8, z - d / 2 + wt + 0.08, { noShadow: true });
  box(0.14, 1, d - 1.6, '#e2ddd2', x - w / 2 + wt + 0.08, 0.8, z, { noShadow: true });
  box(0.14, 1, d - 1.6, '#e2ddd2', x + w / 2 - wt - 0.08, 0.8, z, { noShadow: true });
  const rug = new THREE.Mesh(new THREE.BoxGeometry(Math.min(6, iw), 0.06, Math.min(4, id2)), mat([accent || '#c05a4a', '#4a7a9a', '#7a9a4a'][Math.floor(vrnd() * 3)], { roughness: 1 }));
  rug.position.set(x, 0.15, z + 0.6);
  rug.receiveShadow = true;
  scene.add(rug);
  const woodM = mat('#8a6844', { roughness: 0.75 });
  const darkM = mat('#2a2e34', { roughness: 0.6 });
  const screenM = mat('#0c1420', { emissive: 0x2a4a6a });
  if (style === 'tower') {
    box(4.2, 1.1, 1, '#5a4a3a', x + iw * 0.15, 0.85, z - d / 2 + 2.2);
    box(4.6, 0.08, 1.3, '#7a6a54', x + iw * 0.15, 1.45, z - d / 2 + 2.2);
    solid(x + iw * 0.15 - 2.3, z - d / 2 + 1.7, x + iw * 0.15 + 2.3, z - d / 2 + 2.7);
    box(1.4, 0.5, 0.5, '#24344a', x + iw * 0.15 - 1, 1.75, z - d / 2 + 2.2, { noShadow: true });
    for (const sf of [-1, 1]) {
      box(2.6, 0.55, 1.1, '#4a5a7a', x - iw * 0.2 + sf * 1.6, 0.5, z + id2 * 0.18);
      box(2.6, 0.7, 0.3, '#4a5a7a', x - iw * 0.2 + sf * 1.6, 1.05, z + id2 * 0.18 + 0.45);
    }
    solid(x - iw * 0.2 - 3.1, z + id2 * 0.18 - 0.6, x - iw * 0.2 + 3.1, z + id2 * 0.18 + 0.75);
    box(1.6, 0.4, 0.9, woodM, x - iw * 0.2, 0.45, z + id2 * 0.18 - 1.5);
    box(2.2, 2.6, 0.15, '#b8bec6', x, 1.5, z - d / 2 + wt + 0.1, { noShadow: true });
    box(1.8, 2.4, 0.06, '#8a94a2', x, 1.45, z - d / 2 + wt + 0.2, { noShadow: true });
    box(1.6, 1, 0.06, '#101820', x + 2.4, 2, z - d / 2 + wt + 0.12, { noShadow: true });
    box(0.5, 0.3, 0.08, screenM, x + 2.4, 2.1, z - d / 2 + wt + 0.2, { noShadow: true });
  } else if (style === 'office') {
    for (let di = 0; di < 4; di++) {
      const dpx = x - iw * 0.28 + (di % 2) * iw * 0.55;
      const dpz = z - id2 * 0.22 + Math.floor(di / 2) * id2 * 0.44;
      box(2.4, 0.08, 1.2, woodM, dpx, 0.95, dpz);
      for (const lx of [-1, 1]) for (const lz of [-0.45, 0.45]) addBoxSolid(0.1, 0.9, 0.1, darkM, dpx + lx * 1.05, 0.45, dpz + lz);
      box(0.85, 0.5, 0.06, darkM, dpx, 1.45, dpz - 0.35, { noShadow: true });
      box(0.75, 0.42, 0.04, screenM, dpx, 1.45, dpz - 0.31, { noShadow: true });
      box(0.55, 0.12, 0.55, darkM, dpx, 0.55, dpz + 0.75, { noShadow: true });
      box(0.55, 0.7, 0.1, '#3a4a5c', dpx, 1.05, dpz + 1.02, { noShadow: true });
    }
    box(3, 0.1, 1.4, woodM, x + iw * 0.15, 1, z + id2 * 0.25);
    for (const mtx of [-1.2, 1.2]) addBoxSolid(0.12, 0.95, 0.12, darkM, x + iw * 0.15 + mtx, 0.5, z + id2 * 0.25);
    box(2.6, 1.4, 0.08, '#f4f4f0', x - w / 2 + wt + 0.1, 2, z, { noShadow: true });
    box(2.2, 0.06, 0.05, '#c23b3b', x - w / 2 + wt + 0.16, 2.3, z, { noShadow: true });
  } else if (style === 'shop') {
    for (let si2 = 0; si2 < 3; si2++) {
      const spx = x - iw * 0.3 + si2 * iw * 0.3, spz = z - d / 2 + 2.6;
      box(1, 2.2, 3.6, '#a8a49a', spx, 1.1, spz);
      solid(spx - 0.5, spz - 1.8, spx + 0.5, spz + 1.8);
      for (let lv2 = 0; lv2 < 3; lv2++) {
        box(1.04, 0.06, 3.6, '#c8c4ba', spx, 0.6 + lv2 * 0.7, spz, { noShadow: true });
        for (let pi3 = 0; pi3 < 4; pi3++) box(0.34, 0.4, 0.34, ['#e05a5a', '#4a8ad8', '#e0b030', '#4aa85a', '#c86ad8'][(si2 + lv2 + pi3) % 5], spx, 0.85 + lv2 * 0.7, spz - 1.3 + pi3 * 0.85, { noShadow: true });
      }
    }
    box(3, 1.05, 0.9, woodM, x + iw * 0.2, 0.52, z + d / 2 - 2.2);
    box(3.3, 0.08, 1.1, '#a8845a', x + iw * 0.2, 1.1, z + d / 2 - 2.2);
    solid(x + iw * 0.2 - 1.6, z + d / 2 - 2.7, x + iw * 0.2 + 1.6, z + d / 2 - 1.7);
    box(0.5, 0.4, 0.4, darkM, x + iw * 0.2 + 0.8, 1.35, z + d / 2 - 2.2, { noShadow: true });
    box(0.4, 0.3, 0.05, screenM, x + iw * 0.2 + 0.8, 1.4, z + d / 2 - 2.44, { noShadow: true });
    box(1, 0.9, 1, '#c8b89a', x - iw * 0.35, 0.45, z + d / 2 - 2.6);
    box(0.8, 0.6, 0.8, '#b8a888', x - iw * 0.35, 1.2, z + d / 2 - 2.5, { noShadow: true });
  } else {
    box(3, 0.55, 1.3, '#7a5a6a', x - iw * 0.2, 0.5, z + id2 * 0.2);
    box(3, 0.8, 0.3, '#7a5a6a', x - iw * 0.2, 1.05, z + id2 * 0.2 + 0.55);
    solid(x - iw * 0.2 - 1.7, z + id2 * 0.2 - 0.7, x - iw * 0.2 + 1.7, z + id2 * 0.2 + 0.75);
    box(1.8, 0.45, 1, woodM, x - iw * 0.2, 0.45, z + id2 * 0.2 - 1.5);
    box(2.2, 1.3, 0.12, darkM, x + iw * 0.22, 1.5, z - d / 2 + wt + 0.12, { noShadow: true });
    box(2, 1.15, 0.05, screenM, x + iw * 0.22, 1.5, z - d / 2 + wt + 0.2, { noShadow: true });
    box(1.2, 0.5, 0.5, '#4a4a4e', x + iw * 0.22, 0.3, z - d / 2 + wt + 0.4, { noShadow: true });
    box(w * 0.32, 1, 1.1, '#e0e0da', x + w / 2 - wt - w * 0.17, 0.8, z - d / 2 + 1.8);
    box(0.7, 0.14, 0.5, '#9aa4aa', x + w / 2 - wt - w * 0.17, 1.34, z - d / 2 + 1.7, { noShadow: true });
    solid(x + w / 2 - wt - w * 0.17 - w * 0.16, z - d / 2 + 1.25, x + w / 2 - wt - w * 0.17 + w * 0.16, z - d / 2 + 2.35);
    box(2.4, 0.55, 3.2, '#c8d0e0', x - w / 2 + 2.2, 0.5, z - d / 2 + 2.8);
    box(1.8, 0.25, 0.5, '#f4f4f8', x - w / 2 + 2.2, 0.9, z - d / 2 + 1.6, { noShadow: true });
    solid(x - w / 2 + 1, z - d / 2 + 1.2, x - w / 2 + 3.4, z - d / 2 + 4.4);
    for (let stp = 0; stp < 5; stp++) box(2.2, 0.35, 0.7, woodM, x + iw * 0.3, 0.18 + stp * 0.35, z + d / 2 - 1.4 - stp * 0.7);
  }
  const plantX = x + w / 2 - 1.7, plantZ = z + d / 2 - 1.7;
  addBoxSolid(0.3, 0.5, 0.3, '#a06a3a', plantX, 0.55, plantZ);
  const plantTop = new THREE.Mesh(new THREE.SphereGeometry(0.55, 7, 6), mat('#3e8a38', { flatShading: true }));
  plantTop.position.set(plantX, 1.4, plantZ);
  scene.add(plantTop);
  interiorLights.push({ x, z });
  if (name && style !== 'house') textPanel(name, Math.min(w * 0.5, 8), 1.3, accent || '#223047', '#ffe9a8', x, 4.7, front + 0.14);
  return roofBox;
}
const citySpecs = [
  [-80, -90, 24, 22, 34, '#d3dde3', 'tower', 'TOUR HORIZON', '#2a5ca8'], [-80, 90, 22, 20, 18, '#e8b4b8', 'house', null, '#a0432e'],
  [80, -90, 26, 24, 46, '#b9cfe4', 'tower', 'TOUR MIRADOR', '#c23b3b'], [80, 90, 20, 20, 14, '#cde6d0', 'house', null, '#7a5a8c'],
  [-190, -90, 22, 20, 26, '#e8d8a0', 'office', 'AGENCE IMMO', '#2f6fc2'], [-190, 90, 24, 22, 40, '#c3d5e8', 'tower', 'TOUR AZUR', '#2a5ca8'],
  [190, -90, 24, 22, 30, '#d8e0c8', 'office', 'SIÈGE DU PARC', '#1d4a2f'], [190, 90, 22, 20, 22, '#f2cfa0', 'house', null, '#3aa05a'],
  [-80, -200, 22, 22, 22, '#e6d2f0', 'house', null, '#c88a2a'], [-80, 200, 26, 22, 52, '#a9d8dc', 'tower', 'TOUR CRISTAL', '#4ab8b8'],
  [80, -200, 24, 22, 26, '#d2ead8', 'office', 'PHARMACIE CENTRALE', '#2f8a5a'], [80, 200, 20, 20, 16, '#f0d8c0', 'house', null, '#8a3a22'],
  [-190, -200, 22, 22, 36, '#cfc6e4', 'tower', 'TOUR OPALINE', '#9a5ac8'], [-190, 200, 24, 22, 20, '#f4e8bc', 'house', null, '#5a8ac8'],
  [190, -200, 22, 22, 44, '#c2ded4', 'tower', 'TOUR VERTE', '#3aa05a'], [190, 200, 24, 20, 28, '#f2d0a0', 'shop', 'BOULANGERIE MARCEL', '#e0645a'],
  [-80, -310, 24, 22, 30, '#e0d8c8', 'office', 'CLINIQUE SAINT-PAUL', '#2f8a6a'], [80, -310, 22, 20, 42, '#c9d8e8', 'tower', 'TOUR AQUILON', '#2a5ca8'],
  [-190, -310, 24, 22, 16, '#f0b8a0', 'house', null, '#b85a2a'], [190, -310, 26, 22, 38, '#d8c8e8', 'tower', 'TOUR BORÉALE', '#3a5a8a'],
  [-80, 310, 22, 20, 26, '#d4d8a8', 'office', 'CONSERVATOIRE', '#8a4a2a'], [80, 310, 24, 22, 48, '#b8ccd8', 'tower', 'TOUR MISTRAL', '#2f6fc2'],
  [-190, 310, 24, 20, 18, '#bcd8e8', 'house', null, '#7a8a3a'], [190, 310, 22, 22, 34, '#d4dcc8', 'office', 'HÔTEL DE VILLE', '#2a4a3a'],
  [330, -200, 24, 22, 40, '#d8c8b8', 'tower', 'TOUR LEVANT', '#2a7a9a'], [330, -90, 22, 20, 15, '#f2e4cc', 'house', null, '#a05a3a'],
  [330, 90, 24, 22, 28, '#e2d6c2', 'office', 'BIBLIOTHÈQUE', '#5a4a8a'], [330, 200, 22, 20, 44, '#b8c8d8', 'tower', 'TOUR PONANT', '#4a5aa8'],
  [-330, 150, 24, 22, 20, '#d8e8c0', 'house', null, '#8a5a8a'], [-330, -90, 26, 22, 36, '#c8e0d0', 'tower', 'TOUR TRAMONTANE', '#3a6a5a'],
];
for (const s of citySpecs) buildCityBuilding(s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7], s[8]);
const lobbyLight = new THREE.PointLight(0xffe8c0, 0, 42);
scene.add(lobbyLight);

hollowBuilding(28, -112, 36, 26, 15, '#e6e0d2', 'w', 7, { roof: '#b8a86a', floor: '#e2ddd4', material: new THREE.MeshStandardMaterial({ map: windowTexture('#e6e0d2', '#ffe9a8', 11), roughness: 0.5, metalness: 0.15 }) });
textPanel('BANQUE POPULAIRE', 10, 1.8, '#1d2a3f', '#ffd34d', 9.2, 13.5, -112, -Math.PI / 2);
for (let ci = 0; ci < 6; ci++) {
  const cz2 = -122.5 + ci * 4.2;
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 12, 12), mat('#f0ebe0', { roughness: 0.4 }));
  col.position.set(8.8, 6, cz2);
  col.castShadow = true;
  scene.add(col);
  solidCyl(8.8, cz2, 0.95);
  box(1.9, 0.3, 1.9, '#e0dacb', 8.8, 0.15, cz2, { noShadow: true });
  box(1.7, 0.35, 1.7, '#e0dacb', 8.8, 12.15, cz2, { noShadow: true });
}
box(2, 1.4, 24, '#e8e2d4', 8.8, 13.7, -112);
box(2.6, 0.5, 25, '#d8d2c4', 8.8, 14.6, -112);
box(0.2, 0.25, 23.6, mat('#d4af37', { metalness: 0.8, roughness: 0.3 }), 9.6, 12.9, -112, { noShadow: true });
box(2.4, 0.26, 13, '#d8d2c4', 8.3, 0.13, -112, { noShadow: true });
box(2.4, 0.26, 13, '#e2dcd0', 6.6, 0.13, -112, { noShadow: true });
for (const bz2 of [-106.5, -117.5]) {
  addBoxSolid(0.15, 4, 0.15, '#6a5a3a', 9.4, 2, bz2);
  box(1.1, 2.4, 0.08, '#a03030', 9.4, 3.4, bz2, { noShadow: true });
}
for (const [kx2, kz2] of [[20, -106], [20, -118], [36, -106], [36, -118]]) {
  const kcol = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 15, 12), mat('#ece7db', { roughness: 0.4 }));
  kcol.position.set(kx2, 7.5, kz2);
  kcol.castShadow = true;
  scene.add(kcol);
  solidCyl(kx2, kz2, 0.9);
}
for (const chx of [22, 34]) {
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 6), mat('#8a7a30', { metalness: 0.7 }));
  chain.position.set(chx, 13.2, -112);
  scene.add(chain);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), mat('#ffe9a8', { emissive: 0xaa8833 }));
  glow.position.set(chx, 11.4, -112);
  scene.add(glow);
}
const bankLight = new THREE.PointLight(0xffe8c0, 80, 110);
bankLight.position.set(28, 11, -112);
scene.add(bankLight);
for (const dz2 of [-104, -112, -120]) {
  box(1.8, 1.1, 4, '#7a5230', 42.6, 0.55, dz2);
  solid(41.7, dz2 - 2, 43.5, dz2 + 2);
  const bg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 4), glassMat);
  bg.position.set(42.6, 2.4, dz2);
  scene.add(bg);
  box(0.7, 0.5, 0.6, '#20242c', 42.6, 1.4, dz2 + 1, { noShadow: true });
  for (const ms of [-1, 1]) box(0.5, 0.22, 0.9, '#4a8a4a', 42.6, 1.2, dz2 + ms * 1.4, { noShadow: true });
}
for (let ri = 0; ri < 4; ri++) {
  const rz2 = -106 - ri * 4;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1, 8), mat('#c8b060', { metalness: 0.7 }));
  post.position.set(24, 0.5, rz2);
  scene.add(post);
  solidCyl(24, rz2, 0.15);
  if (ri < 3) box(0.08, 0.07, 3.9, '#a03030', 24, 0.85, rz2 - 2, { noShadow: true });
}
box(0.6, 10, 10.6, '#d0cabd', 36, 5, -120);
solid(35.7, -125.3, 36.3, -114.7);
box(5.5, 10, 0.6, '#d0cabd', 38.75, 5, -115);
solid(36, -115.3, 41.5, -114.7);
box(1.7, 10, 0.6, '#d0cabd', 44.85, 5, -115);
solid(44, -115.3, 45.7, -114.7);
const vaultRim = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.25, 24), mat('#8a7a30', { metalness: 0.8, roughness: 0.3 }));
vaultRim.rotation.x = Math.PI / 2;
vaultRim.position.set(42.75, 2.8, -114.9);
scene.add(vaultRim);
const vaultDoor = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 0.5, 24), mat('#c8a832', { metalness: 0.85, roughness: 0.25 }));
vaultDoor.rotation.x = Math.PI / 2;
vaultDoor.rotation.y = 0.5;
vaultDoor.position.set(40.8, 2.8, -113.4);
vaultDoor.castShadow = true;
scene.add(vaultDoor);
for (const sp of [0, 2.1, 4.2]) {
  const spoke = box(0.18, 3.6, 0.12, '#8a7a30', 40.8, 2.8, -113.1, { noShadow: true });
  spoke.rotation.z = sp;
}
textPanel('SALLE DES COFFRES', 4.4, 0.8, '#1d2a3f', '#ffd34d', 42.75, 6.6, -114.6);
for (let gs = 0; gs < 3; gs++) {
  const gx2 = 39.5 + gs * 2.2, gz2 = -121.5 - (gs % 2);
  for (let gb = 0; gb < 4; gb++) box(0.5, 0.16, 0.26, mat('#e8c23a', { metalness: 0.85, roughness: 0.25 }), gx2 + (gb % 2) * 0.55, 0.28 + Math.floor(gb / 2) * 0.17, gz2, { noShadow: true });
}
for (let ms2 = 0; ms2 < 4; ms2++) box(0.42, 0.24, 0.8, '#4a8a4a', 40 + (ms2 % 2) * 0.6, 0.14 + Math.floor(ms2 / 2) * 0.26, -118.5, { noShadow: true });
const pedestal = box(1, 1.2, 1, '#d0cabd', 44.5, 0.6, -121.5);
solid(44, -122, 45, -121);
const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), mat('#4ae0d8', { emissive: 0x1a6a66, metalness: 0.6, roughness: 0.2 }));
gem.position.set(44.5, 1.7, -121.5);
gem.castShadow = true;
scene.add(gem);

const MALL = { x: -370, z: 20, w: 80, d: 60 };
hollowBuilding(MALL.x, MALL.z, MALL.w, MALL.d, 18, '#ece7dc', 'e', 10, { roof: '#b8b2a4', floor: '#d8d2c6' });
textPanel('GRAND CENTRE COMMERCIAL', 20, 2.6, '#1d2a3f', '#ffd34d', MALL.x + MALL.w / 2 + 0.2, 15, MALL.z, Math.PI / 2);
box(26, 0.5, 0.5, '#2a3f5f', MALL.x + MALL.w / 2 + 0.2, 13.2, MALL.z, { noShadow: true });
for (let pi = 0; pi < 6; pi++) box(0.3, 0.06, 5, '#f2f2ec', -318 - (pi % 2) * 6, 0.05, 0 + Math.floor(pi / 2) * 18, { noShadow: true });
const mallLight = new THREE.PointLight(0xfff2d8, 110, 150);
mallLight.position.set(MALL.x, 12, MALL.z);
scene.add(mallLight);
box(34, 0.25, 46, mat('#fff8e0', { emissive: 0x777055 }), MALL.x - 4, 16.4, MALL.z, { noShadow: true });
PLATFORMS.push({ x1: MALL.x, z1: MALL.z - 29, x2: MALL.x + 44, z2: MALL.z + 29, h: 9.05 });
box(44, 0.5, 58, '#cfc8ba', MALL.x + 22, 8.8, MALL.z);
RAMPS.push({ x1: MALL.x - 38, z1: MALL.z - 3, x2: MALL.x, z2: MALL.z + 3, hA: 0, hB: 9.05, axis: 'x' });
const esc = box(38.5, 0.4, 6.4, '#b8b2a4', MALL.x - 19, 4.3, MALL.z);
esc.rotation.z = -Math.atan2(9.05, 38);
for (const ez of [-3.2, 3.2]) {
  const rail = box(38.5, 0.9, 0.15, glassMat, MALL.x - 19, 4.75, MALL.z + ez);
  rail.rotation.z = -Math.atan2(9.05, 38);
}
box(0.25, 1, 12, glassMat, MALL.x + 0.1, 9.5, MALL.z - 9.5, { noShadow: true });
box(0.25, 1, 12, glassMat, MALL.x + 0.1, 9.5, MALL.z + 9.5, { noShadow: true });
box(0.25, 1, 6, glassMat, MALL.x + 0.1, 9.5, MALL.z + 25.5, { noShadow: true });
textPanel('FOOD COURT', 8, 1.2, '#2c5a2c', '#ffe9a8', MALL.x + 30, 6.4, MALL.z + 26);
box(10, 1.1, 2.4, '#8a6a44', MALL.x + 32, 9.6, MALL.z + 27);
for (let fi2 = 0; fi2 < 4; fi2++) {
  const ftx = MALL.x + 12 + (fi2 % 2) * 20, ftz = MALL.z - 16 + Math.floor(fi2 / 2) * 30;
  box(3, 0.2, 3, '#f2efe6', ftx, 9.6, ftz);
  addBoxSolid(0.3, 0.9, 0.3, '#5a4a3a', ftx, 9.25, ftz);
  for (const [chx2, chz2] of [[-2.2, 0], [2.2, 0]]) addBoxSolid(0.9, 0.85, 0.9, '#c23b3b', ftx + chx2, 9.45, ftz + chz2);
}
for (let si2 = 0; si2 < 4; si2++) {
  const sx3 = MALL.x - 38 + (si2 % 2) * 12, sz3 = MALL.z - 26 + Math.floor(si2 / 2) * 12;
  textPanel(['VÊTEMENTS', 'SPORT', 'JEUX VIDÉO', 'PARFUMS'][si2], 6, 1.1, ['#8a3a5a', '#2f6fc2', '#4a4a8a', '#a85a9a'][si2], '#ffe9a8', sx3, 4.4, sz3 - 3.4);
  box(7, 1.1, 2, '#7a5230', sx3, 0.55, sz3 - 2.4);
  solid(sx3 - 3.5, sz3 - 3.4, sx3 + 3.5, sz3 - 1.4);
  for (let mi = 0; mi < 3; mi++) {
    const man = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.1, 4, 8), mat(['#c23b3b', '#2f6fc2', '#e0a030'][mi]));
    man.position.set(sx3 - 2 + mi * 2, 1.25, sz3 - 0.8);
    man.castShadow = true;
    scene.add(man);
  }
  const rack = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 8), mat('#8a8f96', { metalness: 0.6 }));
  rack.rotation.z = Math.PI / 2;
  rack.position.set(sx3, 1.8, sz3 + 1.6);
  scene.add(rack);
  for (let ci3 = 0; ci3 < 5; ci3++) box(0.1, 0.9, 0.5, ['#c23b3b', '#2f6fc2', '#e0a030', '#3aa05a', '#d8d8d8'][ci3], sx3 - 1.6 + ci3 * 0.8, 1.25, sz3 + 1.6, { noShadow: true });
}
textPanel('SUPERMARCHÉ', 7, 1.1, '#2c7a3a', '#ffe9a8', MALL.x - 12, 4.4, MALL.z + 26.6);
box(12, 2.6, 3, '#4a8a5a', MALL.x - 12, 1.3, MALL.z + 28);
solid(MALL.x - 18, MALL.z + 26.5, MALL.x - 6, MALL.z + 29.5);
const fountain = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 1.2, 20), mat('#cfc8ba'));
fountain.position.set(MALL.x - 16, 0.6, MALL.z - 14);
fountain.castShadow = true;
scene.add(fountain);
solidCyl(MALL.x - 16, MALL.z - 14, 4.8);
const fwater = new THREE.Mesh(new THREE.CircleGeometry(3.8, 20), new THREE.MeshStandardMaterial({ color: 0x3fa8d8, roughness: 0.15, metalness: 0.4, transparent: true, opacity: 0.85 }));
fwater.rotation.x = -Math.PI / 2;
fwater.position.set(MALL.x - 16, 1.15, MALL.z - 14);
scene.add(fwater);
const jet = new THREE.Mesh(new THREE.ConeGeometry(0.5, 3.4, 10), new THREE.MeshStandardMaterial({ color: 0xa8dcf0, transparent: true, opacity: 0.6 }));
jet.position.set(MALL.x - 16, 2.8, MALL.z - 14);
scene.add(jet);
for (const [plx2, plz2] of [[MALL.x - 30, MALL.z - 8], [MALL.x - 30, MALL.z + 8], [MALL.x + 8, MALL.z + 14], [MALL.x + 20, MALL.z + 14]]) {
  box(2, 0.9, 2, '#8a7a5e', plx2, 0.45, plz2);
  const pt = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), mat('#3e8a38', { flatShading: true }));
  pt.position.set(plx2, 1.9, plz2);
  pt.castShadow = true;
  scene.add(pt);
  solidCyl(plx2, plz2, 1.2);
}

hollowBuilding(0, 110, 30, 20, 9, '#e8dcc8', 'n', 6, { roof: '#c23b3b', material: new THREE.MeshStandardMaterial({ map: windowTexture('#e8dcc8', '#ffe9a8', 12), roughness: 0.7 }) });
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

const MT = { x: -500, z: -540 };
const peaks = [{ x: -585, z: -540, r: 62, h: 118 }, { x: -415, z: -540, r: 58, h: 105 }];
const rockTones = ['#847f72', '#8d897c', '#97917f', '#a29a86'];
for (const p of peaks) {
  const cone = new THREE.Mesh(new THREE.ConeGeometry(p.r, p.h, 12), mat(rockTones[0], { flatShading: true }));
  cone.position.set(p.x, p.h / 2, p.z);
  cone.castShadow = true; cone.receiveShadow = true;
  scene.add(cone);
  for (let s2 = 0; s2 < 3; s2++) {
    const band = new THREE.Mesh(new THREE.ConeGeometry(p.r * (0.88 - s2 * 0.2), p.h * 0.17, 12), mat(rockTones[s2 + 1], { flatShading: true }));
    band.position.set(p.x, p.h * (0.22 + s2 * 0.2), p.z);
    scene.add(band);
  }
  for (let ri = 0; ri < 4; ri++) {
    const ra = ri / 4 * Math.PI * 2 + wRand() * 0.5;
    const rr2 = p.r * 0.52;
    const ridge = new THREE.Mesh(new THREE.ConeGeometry(p.r * (0.26 + wRand() * 0.08), p.h * (0.34 + wRand() * 0.1), 7), mat('#7d786b', { flatShading: true }));
    ridge.position.set(p.x + Math.cos(ra) * rr2, p.h * 0.17, p.z + Math.sin(ra) * rr2);
    ridge.castShadow = true;
    scene.add(ridge);
  }
  const snow = new THREE.Mesh(new THREE.ConeGeometry(p.r * 0.44, p.h * 0.3, 10), mat('#f8fafc', { flatShading: true }));
  snow.position.set(p.x, p.h * 0.85, p.z);
  snow.castShadow = true;
  scene.add(snow);
  for (let si = 0; si < 7; si++) {
    const sa = wRand() * Math.PI * 2, sr = p.r * (0.25 + wRand() * 0.3);
    const patch = new THREE.Mesh(new THREE.SphereGeometry(2.5 + wRand() * 3, 7, 5), mat('#f2f5f8', { flatShading: true }));
    patch.scale.y = 0.35;
    patch.position.set(p.x + Math.cos(sa) * sr, p.h * (0.5 + wRand() * 0.2), p.z + Math.sin(sa) * sr);
    scene.add(patch);
  }
  for (let ci4 = 0; ci4 < 6; ci4++) {
    const ca = wRand() * Math.PI * 2, cr = p.r * (0.08 + wRand() * 0.22);
    const spike = new THREE.Mesh(new THREE.ConeGeometry(1.2 + wRand() * 1.6, 4 + wRand() * 5, 6), mat('#eef3f7', { flatShading: true }));
    spike.position.set(p.x + Math.cos(ca) * cr, p.h * (0.9 + wRand() * 0.06), p.z + Math.sin(ca) * cr);
    scene.add(spike);
  }
  solidCyl(p.x, p.z, p.r * 0.85);
}
const summitCrossV = box(0.5, 7, 0.5, mat('#d4af37', { metalness: 0.85, roughness: 0.25 }), peaks[0].x, peaks[0].h + 3.2, peaks[0].z);
summitCrossV.castShadow = true;
const summitCrossH = box(3.6, 0.5, 0.5, mat('#d4af37', { metalness: 0.85, roughness: 0.25 }), peaks[0].x, peaks[0].h + 5, peaks[0].z);
summitCrossH.castShadow = true;
for (let mi2 = 0; mi2 < 2; mi2++) {
  const foot = new THREE.Mesh(new THREE.ConeGeometry(34 + mi2 * 8, 26 + mi2 * 8, 9), mat('#8a8578', { flatShading: true }));
  foot.position.set(-650 + mi2 * 40, (26 + mi2 * 8) / 2, -670 + mi2 * 280);
  foot.castShadow = true;
  scene.add(foot);
}
for (let i = 0; i < 22; i++) {
  const a = i / 22 * Math.PI * 2 + wRand() * 0.2;
  const rr = 120 + wRand() * 60;
  const rx = MT.x + Math.cos(a) * rr, rz = MT.z + Math.sin(a) * rr;
  if (Math.abs(rx - MT.x) < 90 && rz > -740 && rz < -240) continue;
  if (rx > -520 && rx < -340 && rz > -660 && rz < -330) continue;
  const w = 45 + wRand() * 45, h = 45 + wRand() * 60, d = 45 + wRand() * 45;
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), mat('#7d7a70', { flatShading: true }));
  rock.scale.set(w / 2, h / 2, d / 2);
  rock.position.set(rx, h / 3, rz);
  rock.rotation.set(wRand(), wRand() * 3, wRand());
  rock.castShadow = true; rock.receiveShadow = true;
  scene.add(rock);
  solid(rx - w / 2.4, rz - d / 2.4, rx + w / 2.4, rz + d / 2.4);
}
const TUN = { x1: -522, x2: -478, z1: -720, z2: -280 };
box(TUN.x2 - TUN.x1, 0.4, TUN.z2 - TUN.z1, '#43484f', -500, 0.15, -500, { noShadow: true });
for (const zz of [-300, -480, -660]) {
  addBoxSolid(4, 22, 5, '#8b8578', -524, 11, zz);
  addBoxSolid(4, 22, 5, '#8b8578', -476, 11, zz);
  addBoxSolid(56, 6, 5, '#8b8578', -500, 24, zz);
  const lampM = mat('#fff6c8', { emissive: 0x887744 });
  for (const lx of [-510, -490]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 8), lampM);
    lamp.position.set(lx, 19.5, zz);
    scene.add(lamp);
  }
}
road(-500, -275, 44, 60);
road(-500, -715, 44, 60);

hollowBuilding(-500, -790, 72, 48, 20, '#e2ddd2', 's', 12, { roof: '#6a5f55', material: new THREE.MeshStandardMaterial({ map: windowTexture('#e2ddd2', '#ffe9a8', 13), roughness: 0.6 }) });
textPanel('REFUGE DU SOMMET', 15, 2.4, '#4a3020', '#ffe9a8', -500, 6, -765.6);
for (const wx of [-535.4, -464.6]) {
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.15, 10, 40), glassMat);
  win.position.set(wx, 7, -790);
  scene.add(win);
}
const cafeLight = new THREE.PointLight(0xffe0b0, 70, 140);
cafeLight.position.set(-500, 15, -790);
scene.add(cafeLight);
box(18, 1.1, 2.6, '#7a5230', -538, 0.55, -776);
solid(-547, -777.3, -529, -774.7);
box(18, 0.9, 1.4, '#5a3a22', -538, 2.7, -778.5);
for (let i = 0; i < 5; i++) box(2, 0.6, 1, ['#c23b3b', '#e0a030', '#3aa05a', '#2f6fc2', '#d8d8d8'][i], -544 + i * 3, 3.6, -778.4, { noShadow: true });
textPanel('CAFÉTÉRIA', 7, 1.6, '#2c1c10', '#ffd34d', -538, 5.6, -813.5, Math.PI);
for (let i = 0; i < 4; i++) {
  const tx = -526 + (i % 2) * 26, tz = -782 - Math.floor(i / 2) * 18;
  box(3.4, 0.2, 3.4, '#9a6a3c', tx, 1.05, tz);
  addBoxSolid(0.3, 1, 0.3, '#5a4a3a', tx, 0.5, tz);
  for (const [cx2, cz2] of [[-2.3, 0], [2.3, 0]]) addBoxSolid(1, 0.9, 1, '#6a4a2e', tx + cx2, 0.45, tz + cz2);
}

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

hollowBuilding(-380, -620, 50, 34, 14, '#8a8f96', 's', 8, { roof: '#5a5f66', material: new THREE.MeshStandardMaterial({ map: windowTexture('#9aa0a8', '#ffd88a', 14), roughness: 0.6, metalness: 0.3 }) });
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
hollowBuilding(480, -392, 132, 40, 17, '#dfe6ec', 's', 12, { roof: '#5a6570', material: new THREE.MeshStandardMaterial({ map: windowTexture('#dfe6ec', '#bfe4ff', 15), roughness: 0.3, metalness: 0.4 }) });
textPanel('AÉROPORT INTERNATIONAL', 14, 2.4, '#1d2f4f', '#bfe4ff', 480, 5, -371.4);
box(14.4, 0.5, 0.4, '#2a3f5f', 480, 3.6, -371.6);
for (const wx of [414.8, 545.2]) {
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.15, 9, 34), glassMat);
  win.position.set(wx, 6, -392);
  scene.add(win);
}
const departures = box(16, 3, 0.3, '#101820', 480, 9.5, -411.3, { noShadow: true });
for (let i = 0; i < 4; i++) box(3.4, 0.5, 0.1, i % 2 ? '#7fe08a' : '#ffd34d', 480 + (i - 1.5) * 3.8, 9.5, -411.15, { noShadow: true }).material = mat(i % 2 ? '#7fe08a' : '#ffd34d', { emissive: 0x333311 });
for (let i = 0; i < 3; i++) {
  const dx2 = 436 + i * 22;
  box(8, 1.1, 1.8, '#8a7a5e', dx2, 0.55, -398);
  solid(dx2 - 4, -398.9, dx2 + 4, -397.1);
  const glassP = new THREE.Mesh(new THREE.BoxGeometry(8, 1.6, 0.12), glassMat);
  glassP.position.set(dx2, 2.2, -398);
  scene.add(glassP);
  textPanel('DOUANES', 2.6, 0.8, '#2a4a1d', '#bfe89f', dx2, 3.6, -397.7);
  for (let pi = 0; pi < 3; pi++) box(0.3, 1, 0.3, '#3a4a5c', dx2 - 3 + pi * 3, 0.5, -393.5);
}
for (let i = 0; i < 3; i++) {
  const gx = 428 + i * 52;
  box(4, 1.1, 1.4, '#5a7a9a', gx, 0.55, -404);
  solid(gx - 2, -404.7, gx + 2, -403.3);
  textPanel('PORTE A' + (i + 1), 4, 1.2, '#1d2f4f', '#bfe4ff', gx, 3.4, -411.3);
  textPanel('EMBARQUEMENT', 4.6, 0.7, '#0f2a18', '#7fe08a', gx, 4.4, -411.3);
  const jetway = box(3, 2.6, 2, '#c8ccd2', gx, 1.3, -414.5, { noShadow: true });
  jetway.castShadow = false;
}
for (let i = 0; i < 6; i++) {
  const sx2 = 424 + i * 22;
  box(6, 0.5, 1.6, '#2c3e56', sx2, 0.65, -384);
  box(6, 1.2, 0.25, '#2c3e56', sx2, 1.35, -384.9);
  solid(sx2 - 3, -385.3, sx2 + 3, -383.2);
}
for (let i = 0; i < 2; i++) {
  const px = 446 + i * 68;
  box(10, 1, 2, '#6b4f33', px, 0.5, -378);
  for (let pi = 0; pi < 3; pi++) box(1.6, 3, 1.2, '#4a7a3a', px - 3 + pi * 3, 2, -378, { noShadow: true });
}
const airportLight = new THREE.PointLight(0xfff2d0, 70, 150);
airportLight.position.set(480, 13, -392);
scene.add(airportLight);
const towerCtrl = new THREE.Mesh(new THREE.CylinderGeometry(4, 5, 30, 10), mat('#d8dde2'));
towerCtrl.position.set(560, 15, -395);
towerCtrl.castShadow = true;
scene.add(towerCtrl);
solidCyl(560, -395, 5);
const towerTop = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 5, 10), new THREE.MeshStandardMaterial({ map: windowTexture('#3a5a78', '#a8e0ff', 16), metalness: 0.5, roughness: 0.2 }));
towerTop.position.set(560, 32.5, -395);
scene.add(towerTop);
box(15, 1.2, 1.2, '#c23b3b', 560, 36, -395);
for (let i = 0; i < 4; i++) addBoxSolid(0.9, 13, 0.9, '#c8cdd2', 445 + i * 22, 6.5, -412);
for (let i = 0; i < 9; i++) {
  box(1.8, 0.06, 2.6, '#eceade', 420 + i * 54, 0.03, -480, { noShadow: true });
  box(1.8, 0.06, 2.6, '#eceade', 420 + i * 54, 0.03, -520, { noShadow: true });
}
box(1.2, 0.06, 24, '#e8c832', 480, 0.03, -466, { noShadow: true });
box(1.2, 0.06, 20, '#e8c832', 660, 0.03, -468, { noShadow: true });
for (let i = 0; i < 4; i++) {
  const papi = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), mat(i < 2 ? '#ff3b30' : '#f8f8f2', { emissive: 0x332211 }));
  papi.position.set(902, 0.8, -476 + i * 5);
  scene.add(papi);
}
const windPole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 8, 8), mat('#d8d8d8'));
windPole.position.set(430, 4, -460); scene.add(windPole);
const sock = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.4, 8), mat('#ff7a1e'));
sock.rotation.z = Math.PI / 2;
sock.position.set(431.4, 7.8, -460); scene.add(sock);
for (let i = 0; i < 4; i++) {
  const cx3 = 660 + i * 3.2;
  box(2.6, 1.1, 1.8, '#c8ccd2', cx3, 0.75, -455);
  box(2.6, 0.5, 1.8, '#3a4a5c', cx3, 1.55, -455);
  solid(cx3 - 1.3, -455.9, cx3 + 1.3, -454.1);
}
box(3.2, 1.6, 2, '#e05a2a', 650, 1, -452); solid(648.4, -453, 651.6, -451);
box(2.4, 0.9, 1.8, '#3a4a5c', 650, 2.25, -452);
box(2, 1.2, 1.6, '#4a5a6a', 620, 0.8, -450); solid(619, -450.8, 621, -449.2);
for (const px2 of [412, 470, 528, 620]) {
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 8), mat('#ff7a1e'));
  cone.position.set(px2, 0.35, -452); scene.add(cone);
}
const radar = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.5, 0.7), mat('#dfe4e8', { metalness: 0.5 }));
radar.position.set(560, 37.4, -395); scene.add(radar);
function buildAirliner(bodyC, accentC, labelText) {
  const g = new THREE.Group();
  const white = mat(bodyC, { metalness: 0.35, roughness: 0.25 });
  const blue = mat(accentC, { metalness: 0.4, roughness: 0.3 });
  const dark = mat('#1c2836', { metalness: 0.6, roughness: 0.15 });
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 22, 16), white);
  fus.rotation.z = Math.PI / 2;
  fus.castShadow = true;
  g.add(fus);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.9, 16, 12), white);
  nose.scale.set(2.2, 1, 1);
  nose.position.x = 11;
  nose.castShadow = true;
  g.add(nose);
  const tailCone = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 0.5, 4.5, 16), white);
  tailCone.rotation.z = -Math.PI / 2;
  tailCone.position.x = -13.2;
  g.add(tailCone);
  for (const sz of [1.86, -1.86]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(26, 0.55, 0.12), blue);
    stripe.position.set(-1, -0.45, sz);
    g.add(stripe);
    const wins = new THREE.Mesh(new THREE.BoxGeometry(20, 0.26, 0.1), dark);
    wins.position.set(0.5, 0.62, sz);
    g.add(wins);
  }
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 1.7), dark);
  cockpit.position.set(10.2, 0.72, 0);
  g.add(cockpit);
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(8, 0.35, 3.6), white);
    wing.position.set(-0.6, -0.85, s * 7.2);
    wing.rotation.y = s * 0.45;
    wing.castShadow = true;
    g.add(wing);
    const winglet = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.7, 0.18), blue);
    winglet.position.set(-3.6, 0.15, s * 12.1);
    winglet.rotation.y = s * 0.45;
    g.add(winglet);
    const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.85, 3.8, 12), mat('#d8dde2', { metalness: 0.5, roughness: 0.3 }));
    nacelle.rotation.z = Math.PI / 2;
    nacelle.position.set(1.2, -1.75, s * 5.2);
    nacelle.castShadow = true;
    g.add(nacelle);
    const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.3, 12), dark);
    intake.rotation.z = Math.PI / 2;
    intake.position.set(3.2, -1.75, s * 5.2);
    g.add(intake);
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 0.3), white);
    pylon.position.set(1, -1.1, s * 5.2);
    g.add(pylon);
  }
  const vstab = new THREE.Mesh(new THREE.BoxGeometry(3.6, 4.8, 0.35), blue);
  vstab.position.set(-13.6, 2.6, 0);
  vstab.rotation.z = 0.4;
  vstab.castShadow = true;
  g.add(vstab);
  const hstab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 7), white);
  hstab.position.set(-14, 0.9, 0);
  hstab.castShadow = true;
  g.add(hstab);
  for (const s of [-1, 1]) {
    const fan = new THREE.Mesh(new THREE.CircleGeometry(0.78, 14), mat('#20262c', { metalness: 0.7, roughness: 0.3 }));
    fan.position.set(3.37, -1.75, s * 5.2);
    fan.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(fan);
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.4, 8), mat('#3a4148', { metalness: 0.6 }));
    spinner.rotation.z = -Math.PI / 2;
    spinner.position.set(3.45, -1.75, s * 5.2);
    g.add(spinner);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 1.2), mat('#d4d9de', { metalness: 0.3, roughness: 0.4 }));
    flap.position.set(-2.4, -1.02, s * 10.4);
    flap.rotation.y = s * 0.45;
    flap.rotation.x = 0.22;
    g.add(flap);
  }
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat('#ff3030', { emissive: 0xcc1010 }));
  beacon.position.set(-1, 1.96, 0); g.add(beacon);
  const antennaBlade = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 0.07), dark);
  antennaBlade.position.set(2, 2, 0); g.add(antennaBlade);
  const apu = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 8), dark);
  apu.rotation.z = Math.PI / 2;
  apu.position.set(-15.6, 0.5, 0); g.add(apu);
  for (const cz of [-0.75, 0.75]) {
    const cwin = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.55, 0.08), dark);
    cwin.position.set(10.9, 0.95, cz);
    cwin.rotation.y = cz > 0 ? -0.5 : 0.5;
    g.add(cwin);
  }
  for (const gz of [-1.2, 1.2]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.8, 8), mat('#9aa2a8', { metalness: 0.6 }));
    strut.position.set(gz * 4, -2.0, gz);
    g.add(strut);
    for (const gx of [-0.36, 0.36]) {
      const gearW = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.26, 12), mat('#17181a', { roughness: 0.9 }));
      gearW.rotation.z = Math.PI / 2;
      gearW.position.set(gz * 4 + gx, -2.11, gz);
      g.add(gearW);
    }
  }
  const strutN = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.8, 8), mat('#9aa2a8', { metalness: 0.6 }));
  strutN.position.set(8.5, -2.0, 0);
  g.add(strutN);
  for (const nz of [-0.3, 0.3]) {
    const noseW = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12), mat('#17181a', { roughness: 0.9 }));
    noseW.rotation.z = Math.PI / 2;
    noseW.position.set(8.5, -2.11, nz);
    g.add(noseW);
  }
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 512; labelCanvas.height = 128;
  const lg = labelCanvas.getContext('2d');
  lg.fillStyle = '#f4f6f8'; lg.fillRect(0, 0, 512, 128);
  lg.fillStyle = accentC; lg.font = 'bold 84px Arial'; lg.textAlign = 'center'; lg.textBaseline = 'middle';
  lg.fillText(labelText, 256, 66);
  const labelTex = new THREE.CanvasTexture(labelCanvas);
  for (const sz of [-1.94, 1.94]) {
    const label = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), new THREE.MeshBasicMaterial({ map: labelTex }));
    label.position.set(5.5, 0.05, sz);
    if (sz < 0) label.rotation.y = Math.PI;
    g.add(label);
  }
  const doorF = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.9), dark);
  doorF.position.set(8.6, 0.1, 1.87); g.add(doorF);
  const doorR = doorF.clone(); doorR.position.x = -6.5; g.add(doorR);
  return g;
}
const plane = buildAirliner('#f4f6f8', '#2a5ca8', '737');
plane.position.set(410, 3.4, -500);
scene.add(plane);
const parkedPlanes = [];
function addParkedAirliner(x, z, ry, bodyC, accentC, label) {
  const g = buildAirliner(bodyC, accentC, label);
  g.position.set(x, 2.55, z);
  g.rotation.y = ry;
  g.userData.home = { x, y: 2.55, z, ry };
  scene.add(g);
  solidCyl(x, z, 8);
  parkedPlanes.push(g);
  return g;
}
addParkedAirliner(700, -432, -Math.PI / 2, '#f7f2ea', '#c23b3b', 'A320');
addParkedAirliner(560, -436, -Math.PI / 2, '#eef4f0', '#2f8a5a', 'E190');
const fenceMat = new THREE.MeshStandardMaterial({ color: 0x9aa4ad, transparent: true, opacity: 0.4, metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide });
const fencePostGeo = new THREE.BoxGeometry(0.25, 4.2, 0.25);
const fencePostMat = mat('#6a7076', { metalness: 0.5, roughness: 0.5 });
function fenceSide(x1, z1, x2, z2, gap) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const steps = Math.ceil(len / 12);
  const segLen = len / steps;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const post = new THREE.Mesh(fencePostGeo, fencePostMat);
    post.position.set(x1 + (x2 - x1) * t, 2.1, z1 + (z2 - z1) * t);
    post.castShadow = true;
    scene.add(post);
  }
  for (let i = 0; i < steps; i++) {
    const mid = (i + 0.5) / steps;
    const mx = x1 + (x2 - x1) * mid, mz = z1 + (z2 - z1) * mid;
    if (gap && mx > gap[0] && mx < gap[1]) continue;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(segLen, 3.4, 0.08), fenceMat);
    panel.position.set(mx, 1.9, mz);
    panel.rotation.y = Math.atan2(x2 - x1, z2 - z1) + Math.PI / 2;
    scene.add(panel);
  }
}
fenceSide(378, -548, 922, -548);
fenceSide(378, -352, 922, -352, [452, 508]);
fenceSide(378, -548, 378, -352);
fenceSide(922, -548, 922, -352);
solid(378, -548.4, 922, -547.6);
solid(377.6, -548, 378.4, -352);
solid(921.6, -548, 922.4, -352);
solid(378, -352.4, 452, -351.6);
solid(508, -352.4, 922, -351.6);
scene.add(plane);
const planeCtl = { speed: 0, heading: 0 };

const zoo = { x: 540, z: 260, w: 240, d: 180 };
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
  animal('elephant', 490, 310), animal('elephant', 510, 330), animal('giraffe', 590, 310), animal('giraffe', 610, 290),
  animal('lion', 490, 210), animal('zebra', 590, 210), animal('zebra', 570, 200), animal('monkey', 550, 270),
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
    const tx = zx + (wRand() - 0.5) * zw, tz = zz + (wRand() - 0.5) * zd;
    if (Math.abs(tx) < 330 && Math.abs(tz) < 330) continue;
    treePos.push([tx, tz]);
  }
}
const trunks = new THREE.InstancedMesh(treeTrunkGeo, mat('#6b4a2e'), treePos.length);
const leaves = new THREE.InstancedMesh(treeLeafGeo, mat('#3f7c34', { flatShading: true }), treePos.length);
leaves.castShadow = true;
treePos.forEach(([tx, tz], i) => {
  const sc = 0.8 + wRand() * 0.8;
  dummy.position.set(tx, 1.6 * sc, tz);
  dummy.scale.set(sc, sc, sc);
  dummy.rotation.set(0, wRand() * 3, 0);
  dummy.updateMatrix();
  trunks.setMatrixAt(i, dummy.matrix);
  dummy.position.set(tx, 3.6 * sc, tz);
  dummy.updateMatrix();
  leaves.setMatrixAt(i, dummy.matrix);
});
scene.add(trunks); scene.add(leaves);

function clearGround(x, z) {
  if (Math.abs(x) < 340 && Math.abs(z) < 340) return false;
  if (z > 690) return false;
  if (x > 340 && x < 960 && z > -660 && z < -340) return false;
  if (x > 320 && x < 580 && z > 150 && z < 350) return false;
  if (x > -470 && x < -290 && z > 340 && z < 500) return false;
  if (x > -860 && x < -440 && z > -750 && z < -230) return false;
  if (Math.abs(x - 430) < 30 && Math.abs(z) < 90) return false;
  if (Math.abs(x + 430) < 30 && Math.abs(z) < 90) return false;
  return true;
}
const meadowColors = ['#5f8f42', '#6fa24c', '#55853c', '#77ab55', '#63994a'];
let meadowCount = 0, meadowTries = 0;
while (meadowCount < 46 && meadowTries < 400) {
  meadowTries++;
  const mx = (wRand() - 0.5) * 2500, mz = (wRand() - 0.5) * 1300;
  if (!clearGround(mx, mz)) continue;
  const patch = new THREE.Mesh(new THREE.CircleGeometry(25 + wRand() * 65, 20), mat(meadowColors[meadowCount % 5], { roughness: 1 }));
  patch.rotation.x = -Math.PI / 2;
  patch.position.set(mx, 0.03, mz);
  patch.receiveShadow = true;
  scene.add(patch);
  meadowCount++;
}
const bushGeo = new THREE.SphereGeometry(1, 7, 6);
const bushMat = mat('#3e6a30', { flatShading: true });
const bushPts = [];
let bushTries = 0;
while (bushPts.length < 150 && bushTries < 3000) {
  bushTries++;
  const bx = (wRand() - 0.5) * 2600, bz = (wRand() - 0.5) * 2600;
  if (clearGround(bx, bz)) bushPts.push([bx, bz]);
}
const bushes = new THREE.InstancedMesh(bushGeo, bushMat, bushPts.length);
bushPts.forEach(([bx, bz], i) => {
  const s = 0.7 + wRand() * 1.3;
  dummy.position.set(bx, s * 0.45, bz);
  dummy.scale.set(s, s * 0.6, s);
  dummy.rotation.set(0, wRand() * 3, 0);
  dummy.updateMatrix();
  bushes.setMatrixAt(i, dummy.matrix);
});
bushes.castShadow = true;
scene.add(bushes);
const rockGeoS = new THREE.DodecahedronGeometry(1, 0);
const rockMatS = mat('#8a877e', { flatShading: true });
const rockPts = [];
let rockTries = 0;
while (rockPts.length < 90 && rockTries < 2000) {
  rockTries++;
  const rx = (wRand() - 0.5) * 2600, rz = (wRand() - 0.5) * 2600;
  if (clearGround(rx, rz)) rockPts.push([rx, rz]);
}
const rocksS = new THREE.InstancedMesh(rockGeoS, rockMatS, rockPts.length);
rockPts.forEach(([rx, rz], i) => {
  const s = 0.4 + wRand() * 0.9;
  dummy.position.set(rx, s * 0.4, rz);
  dummy.scale.set(s, s * 0.7, s);
  dummy.rotation.set(wRand(), wRand() * 3, wRand());
  dummy.updateMatrix();
  rocksS.setMatrixAt(i, dummy.matrix);
});
rocksS.castShadow = true;
scene.add(rocksS);

const clouds = [];
for (let i = 0; i < 14; i++) {
  const g = new THREE.Group();
  for (let j = 0; j < 3 + wRand() * 3; j++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(9 + wRand() * 10, 8, 7), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, roughness: 1 }));
    puff.position.set(j * 12 - 12, wRand() * 4, wRand() * 10 - 5);
    puff.scale.y = 0.5;
    g.add(puff);
  }
  g.position.set((wRand() - 0.5) * 2400, 160 + wRand() * 90, (wRand() - 0.5) * 2400);
  scene.add(g);
  clouds.push(g);
}

function makePerson(x, z, opts = {}) {
  const g = new THREE.Group();
  const skin = mat(skinTones[(wRand() * skinTones.length) | 0]);
  const shirt = mat(opts.shirt || shirtTones[(wRand() * shirtTones.length) | 0], { roughness: 0.75 });
  const pants = mat(opts.pants || pantTones[(wRand() * pantTones.length) | 0]);
  const hair = mat(hairTones[(wRand() * hairTones.length) | 0]);
  const swimC = mat(swimTones[(wRand() * swimTones.length) | 0], { roughness: 0.7 });
  const torso = new THREE.Mesh(personGeos.torso, opts.swim ? skin : shirt);
  torso.position.y = 1.42;
  torso.castShadow = true;
  g.add(torso);
  if (opts.swim) {
    if (opts.female) {
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.46), swimC);
      top.position.y = 1.66;
      g.add(top);
      const bottom = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.42), swimC);
      bottom.position.y = 1.02;
      g.add(bottom);
    } else {
      const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.4, 0.44), swimC);
      shorts.position.y = 0.95;
      g.add(shorts);
    }
  }
  const armMat = opts.swim ? skin : shirt;
  const legMat = opts.swim ? skin : pants;
  const shoeM = mat('#2a2a2e');
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.14, 0.46), opts.swim ? swimC : pants);
  belt.position.y = 1.0;
  g.add(belt);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.18, 8), skin);
  neck.position.y = 2.12;
  g.add(neck);
  const head = new THREE.Mesh(personGeos.head, skin);
  head.position.y = 2.32;
  g.add(head);
  for (const ex of [-0.12, 0.12]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), mat('#20242c'));
    eye.position.set(ex, 2.36, 0.28);
    g.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 6), skin);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 2.3, 0.32);
  g.add(nose);
  for (const earX of [-0.31, 0.31]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), skin);
    ear.position.set(earX, 2.32, 0);
    ear.scale.z = 0.6;
    g.add(ear);
  }
  if (opts.gang) {
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.06), mat('#0c0c10'));
    shades.position.set(0, 2.36, 0.3);
    g.add(shades);
  }
  const hairM = new THREE.Mesh(personGeos.hair, hair);
  hairM.position.set(0, 2.38, -0.03);
  g.add(hairM);
  if (opts.female) {
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.62, 0.16), hair);
    hairBack.position.set(0, 2.04, -0.22);
    g.add(hairBack);
  }
  const arms = [], elbows = [], legs = [], knees = [];
  for (const side of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(side * 0.56, 1.76, 0);
    const up = new THREE.Mesh(personGeos.armU, armMat);
    up.position.y = -0.26; up.castShadow = true; sh.add(up);
    const el = new THREE.Group();
    el.position.y = -0.5; sh.add(el);
    const fo = new THREE.Mesh(personGeos.armF, armMat);
    fo.position.y = -0.2; el.add(fo);
    const hand = new THREE.Mesh(personGeos.hand, skin);
    hand.position.y = -0.42; el.add(hand);
    sh.rotation.z = -side * 0.08;
    g.add(sh);
    arms.push(sh); elbows.push(el);
    const hip = new THREE.Group();
    hip.position.set(side * 0.18, 1.03, 0);
    const th = new THREE.Mesh(personGeos.legU, legMat);
    th.position.y = -0.27; th.castShadow = true; hip.add(th);
    const kn = new THREE.Group();
    kn.position.y = -0.54; hip.add(kn);
    const shin = new THREE.Mesh(personGeos.legF, legMat);
    shin.position.y = -0.22; kn.add(shin);
    const foot = new THREE.Mesh(opts.swim ? personGeos.footSwim : personGeos.shoe, opts.swim ? skin : shoeM);
    foot.position.set(0, -0.42, 0.08);
    kn.add(foot);
    g.add(hip);
    legs.push(hip); knees.push(kn);
  }
  if (opts.female && !opts.swim) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.44), shirt);
    skirt.position.y = 0.98;
    g.add(skirt);
  }
  const s = 0.92 + wRand() * 0.18;
  g.scale.set(opts.female ? s * 0.94 : s, s, s);
  g.position.set(x, 0, z);
  scene.add(g);
  g.userData.legs = legs;
  g.userData.arms = arms;
  g.userData.knees = knees;
  g.userData.elbows = elbows;
  return g;
}
const personGeos = {
  head: new THREE.SphereGeometry(0.32, 12, 10),
  hair: new THREE.SphereGeometry(0.345, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.15),
  torso: new THREE.CapsuleGeometry(0.35, 0.82, 4, 10),
  arm: new THREE.CapsuleGeometry(0.1, 0.72, 3, 8),
  leg: new THREE.CapsuleGeometry(0.135, 0.68, 3, 8),
  shoe: new THREE.BoxGeometry(0.26, 0.16, 0.48),
  armU: new THREE.CapsuleGeometry(0.105, 0.34, 3, 8),
  armF: new THREE.CapsuleGeometry(0.095, 0.3, 3, 8),
  hand: new THREE.SphereGeometry(0.11, 8, 6),
  legU: new THREE.CapsuleGeometry(0.14, 0.34, 3, 8),
  legF: new THREE.CapsuleGeometry(0.125, 0.32, 3, 8),
  footSwim: new THREE.BoxGeometry(0.22, 0.12, 0.36),
};
const skinTones = ['#f2cfa5', '#e6bd93', '#cf9a6a', '#a06a42', '#7a4e2e'];
const shirtTones = ['#c85a5a', '#5a8ac8', '#5ac87a', '#c8a85a', '#9a5ac8', '#e08a4a', '#4ab8b8', '#d8d8d8', '#7a8ca0', '#b06a8a'];
const pantTones = ['#33404f', '#4a4038', '#5a5a66', '#3a4a3a', '#6b5a45'];
const hairTones = ['#2a1d12', '#4a2f1d', '#7a5a33', '#b8a070', '#1d1d22', '#8a3a22'];
const swimTones = ['#e05a7a', '#3aa0c8', '#e0a030', '#7a4ec8', '#3aa05a', '#e8e8e8'];
const NPC_ZONES = [
  { x: 0, z: 0, r: 300 }, { x: 460, z: 0, r: 70 }, { x: -460, z: 0, r: 70 },
  { x: 480, z: -400, r: 80 }, { x: 540, z: 260, r: 110 }, { x: -380, z: 420, r: 70 },
  { x: 0, z: 700, r: 110 }, { x: 150, z: -320, r: 90 }, { x: -150, z: 320, r: 90 },
  { x: 220, z: 100, r: 60 }, { x: -220, z: -100, r: 60 },
];
const npcs = [];
for (let i = 0; i < 80; i++) {
  const zone = NPC_ZONES[i % NPC_ZONES.length];
  const p = makePerson(zone.x + (wRand() - 0.5) * zone.r, zone.z + (wRand() - 0.5) * zone.r, { female: (i % 5) < 2 });
  npcs.push({ g: p, zone, target: null, speed: 1.6 + wRand() * 1.4 });
}
for (let i = 0; i < 16; i++) {
  const bx2 = -300 + i * 40 + (wRand() - 0.5) * 10;
  const p = makePerson(bx2, 436 + (wRand() - 0.5) * 8, { female: (i % 3) !== 2, swim: true });
  npcs.push({ g: p, zone: { x: bx2, z: 436, r: 6 }, target: null, speed: 0.6 + wRand() * 0.7 });
}
const sniperSpots = [[-500, -390], [-590, -390], [560, -385], [650, -545], [-500, -745], [-320, 380]];
for (const [sx, sz] of sniperSpots) {
  const p = makePerson(sx + (wRand() - 0.5) * 4, sz + (wRand() - 0.5) * 4);
  const rifle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 1.7), mat('#23262b', { roughness: 0.5 }));
  rifle.position.set(0.3, 1.55, -0.6);
  p.add(rifle);
  const scope = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.35), mat('#111318'));
  scope.position.set(0.3, 1.68, -0.45);
  p.add(scope);
  npcs.push({ g: p, zone: { x: sx, z: sz, r: 2 }, target: null, speed: 0 });
}
const GANG_ZONE = { x: -250, z: -460, r: 90 };
for (let i = 0; i < 10; i++) {
  const gp = makePerson(GANG_ZONE.x + (wRand() - 0.5) * GANG_ZONE.r, GANG_ZONE.z + (wRand() - 0.5) * GANG_ZONE.r, { gang: true, shirt: '#1e1e2a', pants: '#14141c' });
  const chain = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 6, 12), mat('#e8c23a', { metalness: 0.85, roughness: 0.3 }));
  chain.position.y = 1.9;
  gp.add(chain);
  npcs.push({ g: gp, zone: GANG_ZONE, target: null, speed: 2 + wRand(), gang: true, hp: 3 });
}

function makeCar(color, x, z, heading, drivable, kind) {
  kind = kind || 'normal';
  const g = new THREE.Group();
  const paint = mat(color, { metalness: 0.78, roughness: 0.16 });
  const glass = mat('#0e1a24', { metalness: 0.85, roughness: 0.05 });
  const trim = mat('#e8e8ea', { metalness: 0.4, roughness: 0.4 });
  const chrome = mat('#d8dce0', { metalness: 0.9, roughness: 0.15 });
  const darkTrim = mat('#1a1c20', { roughness: 0.6, metalness: 0.3 });
  const prof = new THREE.Shape();
  prof.moveTo(-2.42, 0.42);
  prof.lineTo(-2.5, 0.85);
  prof.lineTo(-2.34, 1.06);
  prof.lineTo(-1.2, 1.2);
  prof.lineTo(-0.55, 1.84);
  prof.lineTo(0.72, 1.88);
  prof.lineTo(1.62, 1.3);
  prof.lineTo(2.4, 1.24);
  prof.lineTo(2.5, 0.85);
  prof.lineTo(2.42, 0.42);
  prof.closePath();
  const bodyGeo = new THREE.ExtrudeGeometry(prof, { depth: 1.76, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2, steps: 1 });
  bodyGeo.translate(0, 0, -0.88);
  const body = new THREE.Mesh(bodyGeo, paint);
  body.rotation.y = -Math.PI / 2;
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.22, 4.7), darkTrim);
  skirt.position.y = 0.42; g.add(skirt);
  const glassBand = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.5, 1.5), glass);
  glassBand.position.set(0, 1.6, 0.25); glassBand.castShadow = true; g.add(glassBand);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.06, 0.95), glass);
  windshield.position.set(0, 1.52, -0.87); windshield.rotation.x = -0.78; g.add(windshield);
  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.06, 1.05), glass);
  rearGlass.position.set(0, 1.59, 1.17); rearGlass.rotation.x = 0.57; g.add(rearGlass);
  for (const sx2 of [-0.42, 0.34]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.55, 0.16), darkTrim);
    seat.position.set(sx2, 1.42, 0.45); seat.rotation.x = 0.15; g.add(seat);
    const seatB = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.45), darkTrim);
    seatB.position.set(sx2, 1.14, 0.62); g.add(seatB);
  }
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.26, 0.12), darkTrim);
  grille.position.set(0, 0.78, -2.46); g.add(grille);
  for (let gi = 0; gi < 4; gi++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.03, 0.05), chrome);
    slat.position.set(0, 0.69 + gi * 0.07, -2.52); g.add(slat);
  }
  const chromeStrip = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.05, 0.07), chrome);
  chromeStrip.position.set(0, 0.95, -2.47); g.add(chromeStrip);
  const bumperF = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.32, 0.24), paint);
  bumperF.position.set(0, 0.6, -2.44); g.add(bumperF);
  const lipF = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.3), darkTrim);
  lipF.position.set(0, 0.4, -2.4); g.add(lipF);
  const bumperR = bumperF.clone(); bumperR.position.z = 2.44; g.add(bumperR);
  const lipR = lipF.clone(); lipR.position.z = 2.4; g.add(lipR);
  for (const lx of [-0.78, 0.78]) {
    const bez = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.2, 0.1), chrome);
    bez.position.set(lx, 0.97, -2.42); g.add(bez);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.08), mat('#f8f4e0', { emissive: 0x777044 }));
    hl.position.set(lx, 0.97, -2.49); g.add(hl);
    const fog = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.06), mat('#ffe9b0', { emissive: 0x332211 }));
    fog.position.set(lx, 0.56, -2.48); g.add(fog);
  }
  for (const lx of [-0.75, 0.75]) {
    const tlIn = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.22, 0.08), darkTrim);
    tlIn.position.set(lx, 1.02, 2.44); g.add(tlIn);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.06), mat('#b81c1c', { emissive: 0x660d0d }));
    tl.position.set(lx, 1.02, 2.5); g.add(tl);
  }
  const brake3 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.05), mat('#c22222', { emissive: 0x550f0f }));
  brake3.position.set(0, 1.34, 2.42); g.add(brake3);
  for (const mx of [-1.0, 1.0]) {
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.07), darkTrim);
    stalk.position.set(mx * 0.88, 1.45, -0.72); g.add(stalk);
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.11), paint);
    mir.position.set(mx, 1.47, -0.72); g.add(mir);
    const mirGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.09), mat('#aac4d0', { metalness: 0.9, roughness: 0.1 }));
    mirGlass.position.set(mx + (mx > 0 ? 0.14 : -0.14), 1.47, -0.72); g.add(mirGlass);
  }
  for (const sx2 of [-0.965, 0.965]) {
    for (const dz of [-0.1, 0.85]) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.6, 0.03), darkTrim);
      seam.position.set(sx2, 0.82, dz); g.add(seam);
    }
    for (const hz of [-0.35, 0.6]) {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.22), chrome);
      handle.position.set(sx2, 1.14, hz); g.add(handle);
    }
  }
  const plateF = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.05), mat('#f2f2ef', { roughness: 0.6 }));
  plateF.position.set(0, 0.6, -2.58); g.add(plateF);
  const plateR = plateF.clone(); plateR.position.z = 2.58; g.add(plateR);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 8), chrome);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(-0.62, 0.42, 2.52); g.add(exhaust);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 4), paint);
  fin.rotation.x = -0.5;
  fin.position.set(0.5, 1.98, 0.55); g.add(fin);
  if (kind === 'taxi') {
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.26, 0.34), mat('#f8d21a', { emissive: 0x8a6a00 }));
    sign.position.set(0, 2.03, 0.1); g.add(sign);
    for (const sx of [-0.93, 0.93]) {
      const check = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 1.9), mat('#1c1c1f'));
      check.position.set(sx, 0.95, 0.15); g.add(check);
    }
  } else if (kind === 'police') {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.36), mat('#202226'));
    bar.position.set(0, 1.99, 0.1); g.add(bar);
    const red = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.34), mat('#e02020', { emissive: 0xaa0808 }));
    red.position.set(-0.34, 1.99, 0.1); g.add(red);
    const blu = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.34), mat('#2050e0', { emissive: 0x1030aa }));
    blu.position.set(0.34, 1.99, 0.1); g.add(blu);
    for (const sx of [-0.97, 0.97]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 2.2), mat('#f2f2f2'));
      side.position.set(sx, 0.9, 0.15); g.add(side);
    }
  }
  const wheels = [];
  const tireMat = mat('#141416', { roughness: 0.92 });
  const rimMat = mat('#c8ccd2', { metalness: 0.85, roughness: 0.25 });
  for (const [wx, wz] of [[-1.0, -1.5], [1.0, -1.5], [-1.0, 1.55], [1.0, 1.55]]) {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.34, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wg.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.36, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    wg.add(rim);
    for (let sp = 0; sp < 5; sp++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.06), rimMat);
      spoke.rotation.x = sp * Math.PI / 5;
      wg.add(spoke);
    }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.38, 8), chrome);
    cap.rotation.z = Math.PI / 2;
    wg.add(cap);
    wg.position.set(wx, 0.44, wz);
    g.add(wg);
    wheels.push(wg);
  }
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.32, 0.5), darkTrim);
  dash.position.set(0, 1.3, -0.62); g.add(dash);
  const dial = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.04), mat('#0c0f14', { emissive: 0x0a1420 }));
  dial.position.set(-0.42, 1.42, -0.5); g.add(dial);
  const steer = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 6, 14), darkTrim);
  steer.position.set(-0.42, 1.44, -0.42);
  steer.rotation.x = 1.15; g.add(steer);
  const mirrorIn = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.05), darkTrim);
  mirrorIn.position.set(0, 1.68, -0.3); g.add(mirrorIn);
  for (const wx2 of [-0.42, 0.34]) {
    const wip = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.025, 0.03), darkTrim);
    wip.position.set(wx2, 1.4, -0.78);
    wip.rotation.y = 0.55;
    g.add(wip);
  }
  const fuelCap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 10), chrome);
  fuelCap.rotation.z = Math.PI / 2;
  fuelCap.position.set(0.99, 1.05, 1.3); g.add(fuelCap);
  const plateLight = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.06), mat('#fff2c0', { emissive: 0x554422 }));
  plateLight.position.set(0, 0.74, 2.56); g.add(plateLight);
  g.position.set(x, 0, z);
  g.rotation.order = 'YXZ';
  g.rotation.y = heading;
  scene.add(g);
  return { g, x, z, heading, speed: 0, drivable, path: null, pathIdx: 0, wheels, color, hp: 100, wrecked: false, home: { x, z, heading }, respawnT: 0, fire: null, kind, roll: 0, pitch: 0 };
}
const effects = [];
const tracers = [];
function createExplosion(x, y, z) {
  const group = new THREE.Group();
  const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffcc66, transparent: true, opacity: 0.9 }));
  group.add(flash);
  const parts = [];
  for (let i = 0; i < 14; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.22 + Math.random() * 0.2, 6, 6), new THREE.MeshBasicMaterial({ color: Math.random() < 0.5 ? 0xff7722 : 0xffbb33 }));
    p.position.set(0, 0.5, 0);
    group.add(p);
    parts.push({ m: p, vx: (Math.random() - 0.5) * 14, vy: 4 + Math.random() * 9, vz: (Math.random() - 0.5) * 14 });
  }
  group.position.set(x, y, z);
  scene.add(group);
  effects.push({ group, flash, parts, life: 1.6 });
  beep(60, 0.6, 'sawtooth', 0.12);
  setTimeout(() => beep(45, 0.9, 'square', 0.08), 60);
}
function damageCar(c, amt) {
  if (c.wrecked) return;
  c.hp = Math.max(0, c.hp - amt);
  if (c.hp <= 0) {
    c.wrecked = true;
    c.respawnT = 20;
    c.speed = 0;
    createExplosion(c.x, 1.2, c.z);
    c.g.traverse(o => { if (o.isMesh && o.material && !o.material.transparent && !o.material.basic) o.material = mat('#1f1f22', { roughness: 1 }); });
    const fire = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff7722, transparent: true, opacity: 0.8 }));
    fire.position.set(0, 1.2, 0);
    c.g.add(fire);
    c.fire = fire;
  }
}
function ejectFromCar(p, dmg) {
  const c = p.car;
  p.car = null;
  p.g.visible = true;
  p.x = c.x + Math.cos(c.heading) * 3.4;
  p.z = c.z - Math.sin(c.heading) * 3.4;
  p.y = groundHeight(p.x, p.z) + 0.5;
  p.vy = 6;
  p.invuln = 1.5;
  if (dmg) damage(p, dmg);
}
const carColors = ['#c23b3b', '#2f6fc2', '#e0a030', '#3aa05a', '#d8d8d8', '#30343a'];
const cars = [];
const parkedSpots = [[30, 60, 0, 'taxi'], [-30, -60, Math.PI, 'normal'], [150, 30, Math.PI / 2, 'normal'], [-150, -30, -Math.PI / 2, 'normal'], [420, -200, 0, 'normal'], [600, -430, 0, 'police'], [-320, 380, Math.PI / 2, 'normal'], [380, 120, Math.PI / 2, 'normal']];
parkedSpots.forEach(([x, z, h, k], i) => cars.push(makeCar(k === 'taxi' ? '#f2b80e' : (k === 'police' ? '#2a3f8f' : carColors[i % carColors.length]), x, z, h, true, k)));
cars.push(makeCar('#e0a030', -322, 8, Math.PI / 2, true, 'normal'));
cars.push(makeCar('#3aa05a', -322, 40, Math.PI / 2, true, 'normal'));
const npcCarPaths = [
  [[-300, 0], [300, 0]], [[0, -300], [0, 300]],
  [[-560, 0], [560, 0]], [[430, -180], [430, -370], [660, -370]],
];
const npcCars = [];
npcCarPaths.forEach((path, i) => {
  const c = makeCar(carColors[(i + 3) % carColors.length], path[0][0], path[0][1], 0, false);
  c.path = path;
  c.pathIdx = 1 % path.length;
  c.speed = 10 + i * 1.5;
  npcCars.push(c);
});

const PLAINS = { x: 820, z: 240, w: 300, d: 340 };
const plainsGround = new THREE.Mesh(new THREE.PlaneGeometry(PLAINS.w, PLAINS.d), new THREE.MeshStandardMaterial({ map: noiseTexture('#a4b05a', 'g', ['#96a44e', '#b2bc66', '#8ca04e', '#9cb058']), roughness: 1 }));
plainsGround.rotation.x = -Math.PI / 2;
plainsGround.position.set(PLAINS.x, 0.07, PLAINS.z);
plainsGround.receiveShadow = true;
scene.add(plainsGround);
box(PLAINS.w - 40, 0.06, 7, '#b89a6a', PLAINS.x, 0.1, PLAINS.z, { noShadow: true });
const turbines = [];
for (let ti = 0; ti < 5; ti++) {
  const tx = PLAINS.x - 110 + ti * 58, tz = PLAINS.z - 130 + (ti % 2) * 90;
  const pole = addBoxSolid(1.6, 30, 1.6, '#e8eaec', tx, 15, tz);
  pole.castShadow = true;
  solidCyl(tx, tz, 1.3);
  box(4, 1.8, 2, '#d8dce0', tx, 30.6, tz);
  const hub = new THREE.Group();
  hub.position.set(tx, 30.6, tz + 1.4);
  scene.add(hub);
  for (let bi = 0; bi < 3; bi++) {
    const holder = new THREE.Group();
    holder.rotation.z = bi / 3 * Math.PI * 2;
    const blade = box(1.1, 13, 0.3, '#f2f4f6', 0, 6.5, 0, { noShadow: true });
    holder.add(blade);
    hub.add(holder);
  }
  turbines.push(hub);
}
for (let hi = 0; hi < 12; hi++) {
  const hx = PLAINS.x - 120 + wRand() * 220, hz = PLAINS.z - 60 + wRand() * 200;
  const hay = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.4, 12), mat('#d8c070', { roughness: 1 }));
  hay.rotation.z = Math.PI / 2;
  hay.rotation.y = wRand() * Math.PI;
  hay.position.set(hx, 1.5, hz);
  hay.castShadow = true;
  scene.add(hay);
  solidCyl(hx, hz, 1.9);
}
for (let pti = 0; pti < 14; pti++) {
  const ptx = PLAINS.x + (wRand() - 0.5) * (PLAINS.w - 50), ptz = PLAINS.z + (wRand() - 0.5) * (PLAINS.d - 50);
  if (Math.abs(ptx - PLAINS.x) < 12 && Math.abs(ptz - PLAINS.z) < 12) continue;
  addBoxSolid(0.8, 5, 0.8, '#7a5c3a', ptx, 2.5, ptz);
  const leaf1 = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5.5, 8), mat('#4a9a42', { flatShading: true }));
  leaf1.position.set(ptx, 7, ptz);
  leaf1.castShadow = true;
  scene.add(leaf1);
}
for (let fci = 0; fci < 26; fci++) {
  const fcx = PLAINS.x + (wRand() - 0.5) * (PLAINS.w - 30), fcz = PLAINS.z + (wRand() - 0.5) * (PLAINS.d - 30);
  box(0.3, 0.5, 0.3, ['#e05a5a', '#f0d060', '#d8d8f0', '#e0a030'][fci % 4], fcx, 0.3, fcz, { noShadow: true });
}
for (let cwi = 0; cwi < 6; cwi++) {
  const cwx = PLAINS.x + 60 + (cwi % 3) * 34, cwz = PLAINS.z + 90 + Math.floor(cwi / 3) * 30;
  const cow = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 1.2), mat('#f2f0ea', { roughness: 0.9 }));
  body.position.y = 1.15;
  body.castShadow = true;
  cow.add(body);
  for (let pgi = 0; pgi < 3; pgi++) {
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 1.26), mat('#2a2a2e'));
    patch.position.set(-0.7 + pgi * 0.7, 1.25, 0);
    cow.add(patch);
  }
  const chead = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.8), mat('#f2f0ea'));
  chead.position.set(1.3, 1.5, 0);
  cow.add(chead);
  for (const clx of [-0.8, 0.8]) for (const clz of [-0.4, 0.4]) {
    const cleg = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1, 0.25), mat('#e8e4dc'));
    cleg.position.set(clx, 0.5, clz);
    cow.add(cleg);
  }
  cow.position.set(cwx, groundHeight(cwx, cwz), cwz);
  cow.rotation.y = wRand() * Math.PI * 2;
  scene.add(cow);
  solidCyl(cwx, cwz, 1.4);
}
for (let fzi = 0; fzi < 8; fzi++) {
  const fzx = PLAINS.x - 140 + fzi * 20, fzz = PLAINS.z - 168;
  addBoxSolid(0.2, 1.4, 0.2, '#8a6a44', fzx, 0.7, fzz);
  if (fzi < 7) box(20, 0.14, 0.1, '#a8845a', fzx + 10, 1, fzz, { noShadow: true });
}

const stars = [];
const starGeo = new THREE.OctahedronGeometry(0.9, 0);
const starMat = new THREE.MeshStandardMaterial({ color: 0xffd34d, emissive: 0xa87f10, metalness: 0.6, roughness: 0.25 });
const starSpots = [
  [0, 700], [40, 740], [-40, 660], [0, 610], [-70, 505], [70, 505],
  [0, 300], [150, 150], [-150, -150], [220, 0], [-220, 0], [0, -260],
  [430, 30], [-430, 30], [430, -100], [-430, -100],
  [-500, -300], [-500, -500], [-500, -680], [-445, -440], [-425, -425],
  [480, -430], [650, -500], [700, -460], [560, -395],
  [540, 210], [540, 310], [590, 260],
  [-380, 420], [-385, 460],
  [820, 240], [-340, 20],
];
starSpots.forEach(([x, z], i) => {
  const s = new THREE.Mesh(starGeo, starMat);
  s.position.set(x, groundHeight(x, z) + 1.6, z);
  s.castShadow = true;
  scene.add(s);
  stars.push({ mesh: s, x, z, taken: false, phase: i });
});
const TOTAL_STARS = stars.length;

const riflePickups = [];
const rifleBodyGeo = new THREE.BoxGeometry(0.09, 0.12, 1.7);
const rifleMagGeo = new THREE.BoxGeometry(0.07, 0.24, 0.16);
const rifleStockGeo = new THREE.BoxGeometry(0.1, 0.16, 0.55);
const riflePickupMat = mat('#23262b', { roughness: 0.45, metalness: 0.5 });
const rifleWoodMat2 = mat('#6a4a2e', { roughness: 0.75 });
const rifleAnchors = [[0, 60], [60, 0], [-60, 0], [0, -60], [150, 60], [-150, -60], [150, -150], [-150, 150], [220, 60], [-220, -60], [60, 150], [-60, -150], [190, 120], [-190, -120], [220, 180], [-220, -180], [420, -430], [560, -420], [700, -460], [480, -400], [-500, -300], [-500, -500], [-500, -680], [-445, -420], [-380, 420], [540, 260], [820, 240], [860, 120], [760, 360], [-370, 20], [-330, -30], [-390, 60], [0, 440], [160, 436], [-160, 436], [-70, 510], [70, 510], [0, 700], [-40, 660], [40, 740], [300, 300], [-300, 300], [100, -250], [-100, -250], [420, 60], [-420, -60]];
{
  let placed = 0, guard = 0;
  while (placed < 100 && guard < 1200) {
    guard++;
    const a = rifleAnchors[guard % rifleAnchors.length];
    const rx = a[0] + (wRand() - 0.5) * 44;
    const rz = a[1] + (wRand() - 0.5) * 44;
    if (rz > 465 && Math.hypot(rx - ISLAND.x, rz - ISLAND.z) > ISLAND.r + 5) continue;
    if (Math.abs(rx - MT.x) < 60 && Math.abs(rz - MT.z) < 60) continue;
    const rg = new THREE.Group();
    const rb = new THREE.Mesh(rifleBodyGeo, riflePickupMat);
    rg.add(rb);
    const rm = new THREE.Mesh(rifleMagGeo, riflePickupMat);
    rm.position.set(0, -0.16, 0.15);
    rg.add(rm);
    const rs = new THREE.Mesh(rifleStockGeo, rifleWoodMat2);
    rs.position.set(0, -0.02, 1.05);
    rg.add(rs);
    const rsc = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.35), riflePickupMat);
    rsc.position.set(0, 0.11, -0.3);
    rg.add(rsc);
    rg.position.set(rx, groundHeight(rx, rz) + 0.25, rz);
    rg.rotation.y = wRand() * Math.PI * 2;
    rg.rotation.z = 0.1;
    rb.castShadow = true;
    scene.add(rg);
    riflePickups.push({ g: rg, taken: false });
    placed++;
  }
}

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
      if (d2 < 1e-7) {
        const dl = px - c.x1, dr = c.x2 - px, dt = pz - c.z1, db = c.z2 - pz;
        const m = Math.min(dl, dr, dt, db);
        if (m === dl) px = c.x1 - r;
        else if (m === dr) px = c.x2 + r;
        else if (m === dt) pz = c.z1 - r;
        else pz = c.z2 + r;
      } else {
        const d = Math.sqrt(d2);
        const push = (r - d) / d;
        px += dx * push;
        pz += dz * push;
      }
    }
  }
  for (const c of cylCols) {
    const dx = px - c.x, dz = pz - c.z;
    const d = Math.hypot(dx, dz);
    if (d < c.r + r) {
      if (d < 1e-5) {
        px = c.x + c.r + r;
      } else {
        const push = (c.r + r - d) / d;
        px += dx * push;
        pz += dz * push;
      }
    }
  }
  return [px, pz];
}
function resolveCarCollision(x, z, heading) {
  const fx = x - Math.sin(heading) * 1.35, fz = z - Math.cos(heading) * 1.35;
  const bx = x + Math.sin(heading) * 1.35, bz = z + Math.cos(heading) * 1.35;
  const [frx, frz] = resolveCollisions(fx, fz, 1.1);
  const [brx, brz] = resolveCollisions(bx, bz, 1.1);
  return [(frx + brx) / 2, (frz + brz) / 2];
}

const KEYMAPS = {
  1: { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', jump: 'Space', act: 'KeyE', shop: 'KeyB', punch: 'KeyF' },
  2: { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', jump: 'ShiftRight', act: 'Enter', shop: 'NumpadAdd', punch: 'Slash' },
};
let mouseLocked = false, camYaw1 = 0, camPitch1 = 0.22, mouseDragging = false;
canvas.addEventListener('click', () => { if (!mouseLocked && canvas.requestPointerLock) canvas.requestPointerLock(); });
document.addEventListener('pointerlockchange', () => { mouseLocked = document.pointerLockElement === canvas; });
canvas.addEventListener('mousedown', () => mouseDragging = true);
window.addEventListener('mouseup', () => mouseDragging = false);
document.addEventListener('mousemove', e => {
  if (mouseLocked || mouseDragging) {
    camYaw1 += e.movementX * 0.0026;
    camPitch1 = Math.max(-0.05, Math.min(1.2, camPitch1 + e.movementY * 0.0022));
  }
});
const keys = {};
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyP' && players.length < 2 && !netActive) addPlayer2();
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
  const beard = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.14), mat(id === 1 ? '#4a2f1d' : '#1d1d22'));
  beard.position.set(0, 2.18, 0.25); g.add(beard);
  torso.scale.x = 1.14;
  for (const ex of [-0.12, 0.12]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), mat('#20242c'));
    eye.position.set(ex, 2.36, 0.3);
    g.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 6), skin);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 2.3, 0.34);
  g.add(nose);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.15, 0.5), mat('#22262c'));
  belt.position.y = 1.0; g.add(belt);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.2, 8), skin);
  neck.position.y = 2.1; g.add(neck);
  const arms = [], elbows = [], legs = [], knees = [];
  for (const side of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(side * 0.6, 1.76, 0);
    const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.36, 3, 8), shirt);
    up.position.y = -0.27; up.castShadow = true; sh.add(up);
    const el = new THREE.Group();
    el.position.y = -0.52; sh.add(el);
    const fo = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.3, 3, 8), shirt);
    fo.position.y = -0.2; el.add(fo);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 6), skin);
    hand.position.y = -0.42; el.add(hand);
    sh.rotation.z = -side * 0.08;
    g.add(sh); arms.push(sh); elbows.push(el);
    const hip = new THREE.Group();
    hip.position.set(side * 0.2, 1.03, 0);
    const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.36, 3, 8), pants);
    th.position.y = -0.28; th.castShadow = true; hip.add(th);
    const kn = new THREE.Group();
    kn.position.y = -0.56; hip.add(kn);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.32, 3, 8), pants);
    shin.position.y = -0.22; kn.add(shin);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.5), mat('#2a2a2e'));
    shoe.position.set(0, -0.4, 0.08); kn.add(shoe);
    g.add(hip); legs.push(hip); knees.push(kn);
  }
  g.position.set(spawn.x, 0, spawn.z);
  scene.add(g);
  g.userData.legs = legs; g.userData.arms = arms; g.userData.knees = knees; g.userData.elbows = elbows;
  return {
    id, g, x: spawn.x, z: spawn.z, y: 0, vy: 0, yaw: 0,
    hp: 100, coins: 40, starsCollected: 0, onGround: true,
    speedMul: 1, jumpMul: 1, jetpack: false, fuel: 0, shield: 0, x2Until: -99,
    lastDamage: -99, invuln: 0, car: null, walkPhase: 0, moving: false,
    mission: null, missionCd: 0, arrow: null,
    limbs: [legs[0], legs[1], arms[0], arms[1]], spawn
  };
}
players.push(createPlayer(1, '#3a7bd5', { x: 8, z: -30 }));
attachArrow(players[0]);
function addPlayer2() {
  players.push(createPlayer(2, '#e05252', { x: -8, z: -30 }));
  attachArrow(players[1]);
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

let wanted = 0, lastOffense = -999, arrested = false, arrestAnim = -1, arrestFace = 0;
const policeCars = [];
function offense(n) {
  n.down = elapsed + 9;
  n.g.rotation.x = Math.PI / 2;
  n.g.position.y = 0.35;
  wanted++;
  lastOffense = elapsed;
  beep(160, 0.2, 'sawtooth', 0.05);
}
function gangHit(n) {
  n.hp = (n.hp || 3) - 1;
  beep(220, 0.08, 'square', 0.05);
  if (n.hp > 0) { n.g.position.y += 0.12; return; }
  n.down = elapsed + 14;
  n.g.rotation.x = Math.PI / 2;
  n.g.position.y = 0.35;
  let best = null, bd = 25;
  for (const p of players) {
    const d = Math.hypot(p.x - n.g.position.x, p.z - n.g.position.z);
    if (d < bd) { bd = d; best = p; }
  }
  if (best) best.coins += 15 + ((Math.random() * 4) | 0) * 5;
  beep(620, 0.14); setTimeout(() => beep(820, 0.18), 120);
}

const MISSION_SPOTS = [
  { x: 22, z: 26, type: 'delivery' },
  { x: -110, z: 14, type: 'delivery' },
  { x: 240, z: -30, type: 'delivery' },
  { x: 0, z: 448, type: 'delivery' },
  { x: 428, z: -350, type: 'delivery' },
  { x: -310, z: 40, type: 'taxi' },
  { x: 100, z: 20, type: 'taxi' },
];
const MISSION_DROPS = [
  [0, 26], [-190, 14], [240, -30], [0, 448], [428, -350], [-370, 20],
  [130, 20], [-80, 200], [80, -200], [330, 200], [0, 700], [-500, -758],
];
const missionMarkers = [];
for (const ms of MISSION_SPOTS) {
  const col = ms.type === 'taxi' ? '#3aa0e8' : '#ffd34d';
  const colHex = ms.type === 'taxi' ? 0x3aa0e8 : 0xffd34d;
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.6, 24, 1, true), new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
  ring.position.set(ms.x, 0.55, ms.z);
  scene.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(2.4, 24), new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.22 }));
  disc.rotation.x = -Math.PI / 2;
  disc.position.set(ms.x, 0.09, ms.z);
  scene.add(disc);
  if (ms.type === 'delivery') {
    const pkg = box(1.1, 0.9, 1.1, '#b8894a', ms.x, 1.45, ms.z);
    pkg.castShadow = true;
    box(1.18, 0.14, 0.22, '#8a5a2a', ms.x, 1.45, ms.z, { noShadow: true });
    box(0.22, 0.14, 1.18, '#8a5a2a', ms.x, 1.45, ms.z, { noShadow: true });
    textPanel('📦 Livraison', 3.6, 0.8, '#1d2a3f', '#ffd34d', ms.x, 2.7, ms.z);
  } else {
    box(0.16, 3, 0.16, '#3c434c', ms.x, 1.5, ms.z);
    box(1.7, 0.8, 0.12, '#e8e8ea', ms.x, 3.2, ms.z);
    textPanel('TAXI', 1.3, 0.55, '#1d3a5f', '#bfe4ff', ms.x, 3.2, ms.z + 0.08);
    textPanel('🚖 Course (avec voiture)', 4.6, 0.8, '#1d2a3f', '#bfe4ff', ms.x, 4.3, ms.z);
  }
  missionMarkers.push({ ring, disc, phase: wRand() * 6 });
}
function startMission(p, ms) {
  if (ms.type === 'taxi' && !p.car) return;
  const drops = MISSION_DROPS.filter(d => Math.hypot(d[0] - ms.x, d[1] - ms.z) > 120);
  const d = drops[(Math.random() * drops.length) | 0];
  const dist = Math.hypot(d[0] - p.x, d[1] - p.z);
  if (ms.type === 'taxi') {
    const pass = makePerson(ms.x + 2, ms.z + 1);
    pass.visible = false;
    p.mission = { type: 'taxi', tx: d[0], tz: d[1], reward: Math.min(110, 50 + Math.round(dist / 8)), pass };
  } else {
    p.mission = { type: 'delivery', tx: d[0], tz: d[1], reward: Math.min(85, 35 + Math.round(dist / 10)) };
  }
  p.missionCd = 0;
  beep(520, 0.12); setTimeout(() => beep(660, 0.15), 120);
}
function updateMissions(p, dt) {
  if (p.mission) {
    const m = p.mission;
    const d = Math.hypot(p.x - m.tx, p.z - m.tz);
    let done = false;
    if (m.type === 'delivery' && d < 4) done = true;
    if (m.type === 'taxi') {
      if (!p.car) {
        m.pass.visible = true;
        m.pass.position.set(p.x + 1, groundHeight(p.x + 1, p.z + 1), p.z + 1);
        p.mission = null;
        p.missionCd = elapsed + 4;
        beep(180, 0.25, 'sawtooth', 0.05);
        return;
      }
      if (d < 5 && Math.abs(p.car.speed) < 2) {
        m.pass.visible = true;
        m.pass.position.set(m.tx + 1.5, groundHeight(m.tx + 1.5, m.tz), m.tz + 1.5);
        done = true;
      }
    }
    if (done) {
      p.coins += m.reward;
      p.mission = null;
      p.missionCd = elapsed + 4;
      beep(700, 0.12); setTimeout(() => beep(880, 0.16), 110); setTimeout(() => beep(1050, 0.2), 230);
    }
  } else if (elapsed > (p.missionCd || 0)) {
    for (const ms of MISSION_SPOTS) {
      if (Math.hypot(p.x - ms.x, p.z - ms.z) < 3.4) { startMission(p, ms); break; }
    }
  }
  if (p.arrow) {
    if (p.mission) {
      p.arrow.visible = true;
      p.arrow.position.set(p.x, p.y + 3.2 + Math.sin(elapsed * 4) * 0.15, p.z);
      p.arrow.rotation.y = Math.atan2(p.mission.tx - p.x, p.mission.tz - p.z);
    } else p.arrow.visible = false;
  }
}
function attachArrow(p) {
  const ag = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.95, 6), new THREE.MeshBasicMaterial({ color: 0xffd34d }));
  cone.rotation.x = Math.PI / 2;
  ag.add(cone);
  ag.visible = false;
  scene.add(ag);
  p.arrow = ag;
}

let netActive = false, netConn = null, netIsHost = false, remoteStars = 0, netSendTimer = 0, netAvatar = null;
const netTarget = { x: 0, y: 0, z: 0, yaw: 0, m: 0, has: false };
function netStatus(t) { const el = document.getElementById('netStatus'); if (el) el.textContent = t; }
function loadPeerJS(cb) {
  if (window.Peer) { cb(); return; }
  netStatus('Chargement du réseau...');
  const s = document.createElement('script');
  s.src = 'https://unpkg.com/peerjs@1.5.2/dist/peerjs.min.js';
  s.onload = cb;
  s.onerror = () => netStatus('Réseau indisponible (internet requis pour le mode en ligne)');
  document.head.appendChild(s);
}
function makeRemoteAvatar() {
  const g = new THREE.Group();
  const torso = new THREE.Mesh(personGeos.torso, mat('#2fa84f', { roughness: 0.75 }));
  torso.position.y = 1.42; torso.castShadow = true; g.add(torso);
  const head = new THREE.Mesh(personGeos.head, mat('#f2cfa5'));
  head.position.y = 2.32; g.add(head);
  const hairM = new THREE.Mesh(personGeos.hair, mat('#2a1d12'));
  hairM.position.set(0, 2.38, -0.03); g.add(hairM);
  const armL = new THREE.Mesh(personGeos.arm, mat('#2fa84f'));
  armL.position.set(-0.52, 1.5, 0); armL.rotation.z = 0.08; g.add(armL);
  const armR = armL.clone(); armR.position.x = 0.52; armR.rotation.z = -0.08; g.add(armR);
  const legL = new THREE.Mesh(personGeos.leg, mat('#33404f'));
  legL.position.set(-0.17, 0.52, 0); g.add(legL);
  const legR = legL.clone(); legR.position.x = 0.17; g.add(legR);
  const nameCanvas = document.createElement('canvas');
  nameCanvas.width = 256; nameCanvas.height = 64;
  const ng = nameCanvas.getContext('2d');
  ng.fillStyle = 'rgba(20,30,20,0.75)'; ng.fillRect(0, 0, 256, 64);
  ng.fillStyle = '#7fe08a'; ng.font = 'bold 34px Arial'; ng.textAlign = 'center'; ng.textBaseline = 'middle';
  ng.fillText('Joueur en ligne', 128, 34);
  const nameTex = new THREE.CanvasTexture(nameCanvas);
  const plate = new THREE.Sprite(new THREE.SpriteMaterial({ map: nameTex, transparent: true }));
  plate.scale.set(3.2, 0.8, 1);
  plate.position.y = 3.3;
  g.add(plate);
  g.userData.legs = [legL, legR];
  g.userData.t = 0;
  return g;
}
function victoryShow(msg) {
  document.getElementById('victoryMsg').textContent = msg;
  document.getElementById('victory').style.display = 'flex';
}
function checkNetVictory() {
  if (netActive && countStars() + remoteStars >= TOTAL_STARS) {
    victoryShow('Victoire en ligne ! Les ' + TOTAL_STARS + ' étoiles ont été collectées à deux ! 🎉');
  }
}
function startOnline(host) {
  netActive = true; netIsHost = host;
  document.getElementById('overlay').style.display = 'none';
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC && !audioCtx) audioCtx = new AC();
  started = true;
  netAvatar = makeRemoteAvatar();
  netAvatar.visible = false;
  scene.add(netAvatar);
}
function onNetData(d) {
  if (!d || !d.t) return;
  if (d.t === 'hello') {
    if (netAvatar) netAvatar.visible = true;
  } else if (d.t === 'state') {
    if (netAvatar && !netAvatar.visible) netAvatar.visible = true;
    netTarget.x = d.x; netTarget.y = d.y; netTarget.z = d.z; netTarget.yaw = d.yaw; netTarget.m = d.m;
    netTarget.has = true;
  } else if (d.t === 'star') {
    if (stars[d.i] && !stars[d.i].taken) {
      stars[d.i].taken = true;
      stars[d.i].mesh.visible = false;
      remoteStars++;
      document.getElementById('starCount').textContent = countStars() + remoteStars;
      checkNetVictory();
    }
  }
}
function hostGame() {
  loadPeerJS(() => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 4; i++) code += chars[(Math.random() * chars.length) | 0];
    netStatus('Création de la partie...');
    const PeerCtor = window.Peer;
    const peer = new PeerCtor('owg-openworld-' + code.toLowerCase());
    peer.on('open', () => {
      netStatus('Partie créée ! Code : ' + code + ' — donnez-le à votre ami');
      startOnline(true);
      peer.on('connection', (conn) => {
        netConn = conn;
        netStatus('Un joueur est connecté ! 🎮');
        conn.on('data', onNetData);
        conn.on('open', () => conn.send({ t: 'hello' }));
      });
    });
    peer.on('error', (e) => netStatus('Erreur réseau : ' + (e.type || 'inconnue')));
  });
}
function joinGame() {
  const code = ((document.getElementById('joinCode') || {}).value || '').trim().toUpperCase();
  if (code.length < 4) { netStatus('Entrez un code à 4 lettres'); return; }
  loadPeerJS(() => {
    netStatus('Connexion à la partie ' + code + '...');
    const PeerCtor = window.Peer;
    const peer = new PeerCtor();
    peer.on('open', () => {
      const conn = peer.connect('owg-openworld-' + code.toLowerCase(), { reliable: false });
      conn.on('open', () => {
        netConn = conn;
        netStatus('Connecté ! 🎮');
        conn.send({ t: 'hello' });
        startOnline(false);
      });
      conn.on('data', onNetData);
      conn.on('error', () => netStatus('Connexion perdue'));
      setTimeout(() => { if (!netConn) netStatus('Partie introuvable — vérifiez le code'); }, 8000);
    });
    peer.on('error', (e) => netStatus('Erreur réseau : ' + (e.type || 'inconnue')));
  });
}

let hintText = '';
const hintEl = document.getElementById('hint');
let elapsed = 0;

function startBoarding(p, tx, ty, tz) {
  p.boarding = { t: 0, sx: p.x, sy: p.y, sz: p.z, tx, ty, tz };
  p.moving = false;
}

function updatePlayer(p, dt) {
  const k = KEYMAPS[p.id];
  if (p.boarding) {
    const b = p.boarding;
    b.t += dt;
    const kk = Math.min(1, b.t / 0.7);
    const e = kk < 0.5 ? 2 * kk * kk : 1 - Math.pow(-2 * kk + 2, 2) / 2;
    p.x = b.sx + (b.tx - b.sx) * e;
    p.z = b.sz + (b.tz - b.sz) * e;
    p.y = b.sy + (b.ty - b.sy) * e + Math.sin(e * Math.PI) * 0.3;
    const mdx = b.tx - b.sx, mdz = b.tz - b.sz;
    if (Math.hypot(mdx, mdz) > 0.5) {
      const tyaw = Math.atan2(mdx, mdz);
      let dyy = tyaw - p.yaw;
      while (dyy > Math.PI) dyy -= Math.PI * 2;
      while (dyy < -Math.PI) dyy += Math.PI * 2;
      p.yaw += dyy * Math.min(1, 10 * dt);
    }
    p.walkPhase += dt * 11;
    const bs = Math.sin(p.walkPhase) * 0.6 * (kk < 0.85 ? 1 : 0);
    const bu = p.g.userData;
    bu.legs[0].rotation.x = bs;
    bu.legs[1].rotation.x = -bs;
    if (bu.arms) { bu.arms[0].rotation.x = -bs * 0.7; bu.arms[1].rotation.x = bs * 0.7; }
    p.g.position.set(p.x, p.y, p.z);
    p.g.rotation.y = p.yaw;
    if (kk >= 1) { p.g.visible = false; p.boarding = null; }
    return;
  }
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
      c.g.rotation.z = 0; c.g.rotation.x = 0;
      c.roll = 0; c.pitch = 0;
      p.x = c.x + Math.cos(c.heading) * 3.2;
      p.z = c.z - Math.sin(c.heading) * 3.2;
      p.y = groundHeight(p.x, p.z);
      p.g.visible = true;
      beep(220, 0.1);
    } else if (p.train) {
      p.train = false;
      p.g.visible = true;
      const tc = trainCars[0].g.position;
      p.x = tc.x + 14;
      p.z = tc.z;
      p.y = groundHeight(p.x, p.z);
      trainMode = 'auto';
      trainThrottle = 0;
      beep(220, 0.1);
    } else if (p.plane) {
      const ap = p.plane;
      if (ap.position.y > 4.2) {
        hintText = 'Atterris d\'abord pour sortir de l\'avion !';
      } else {
        p.plane = false;
        p.g.visible = true;
        p.x = ap.position.x + 5;
        p.z = ap.position.z + 5;
        p.y = groundHeight(p.x, p.z);
        p.vy = 0;
        planeCtl.speed = 0;
        ap.rotation.z = 0;
        planeState.phase = 0;
        beep(220, 0.1);
      }
    } else {
      let rf = null, rd = 2.4;
      if (!p.rifle) {
        for (const rfp of riflePickups) {
          if (rfp.taken) continue;
          const drf = Math.hypot(p.x - rfp.g.position.x, p.z - rfp.g.position.z);
          if (drf < rd) { rd = drf; rf = rfp; }
        }
      }
      if (rf) {
        p.rifle = true;
        rf.taken = true;
        rf.g.visible = false;
        if (!p.rifleMesh) {
          p.rifleMesh = new THREE.Group();
          const hb = new THREE.Mesh(rifleBodyGeo, riflePickupMat); p.rifleMesh.add(hb);
          const hm = new THREE.Mesh(rifleMagGeo, riflePickupMat); hm.position.set(0, -0.16, 0.15); p.rifleMesh.add(hm);
          const hs = new THREE.Mesh(rifleStockGeo, rifleWoodMat2); hs.position.set(0, -0.02, 1.05); p.rifleMesh.add(hs);
          p.rifleMesh.position.set(0.34, 1.5, -0.4);
          p.g.add(p.rifleMesh);
        }
        p.rifleMesh.visible = true;
        beep(660, 0.12);
      } else {
      let best = null, bd = 5;
      for (const c of cars) {
        const d = Math.hypot(p.x - c.x, p.z - c.z);
        if (d < bd) { bd = d; best = c; }
      }
      if (best && !best.wrecked) {
        p.car = best;
        startBoarding(p, best.x + Math.cos(best.heading) * 1.9, best.g.position.y + 0.2, best.z - Math.sin(best.heading) * 1.9);
        beep(440, 0.12);
      } else {
        let tc = null, td = 10;
        for (const t2 of trainCars) {
          const d = Math.hypot(p.x - t2.g.position.x, p.z - t2.g.position.z);
          if (d < td) { td = d; tc = t2; }
        }
        const trainStopped = trainWait > 0 || (trainMode === 'manual' && trainThrottle === 0);
        if (tc && trainStopped) {
          p.train = true;
          startBoarding(p, tc.g.position.x + 5, 4.4, tc.g.position.z);
          trainMode = 'manual';
          trainThrottle = 0;
          trainWait = 0;
          beep(520, 0.15);
        } else {
          let bp = null, bd2 = 16;
          if (planeState.phase === 0) {
            const d7 = Math.hypot(p.x - plane.position.x, p.z - plane.position.z);
            if (d7 < bd2) { bd2 = d7; bp = plane; }
          }
          for (const pk of parkedPlanes) {
            const dpk = Math.hypot(p.x - pk.position.x, p.z - pk.position.z);
            if (dpk < bd2) { bd2 = dpk; bp = pk; }
          }
          if (bp) {
            p.plane = bp;
            startBoarding(p, bp.position.x + 5, bp.position.y - 2.6, bp.position.z + 1.6);
            planeCtl.heading = bp.rotation.y;
            planeCtl.speed = 0;
            planeState.phase = 0;
            beep(330, 0.2, 'sine');
          }
        }
      }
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
    let throttle = 0;
    if (p.moving) throttle = mz < 0 ? 1 : -0.6;
    if (throttle > 0) c.speed = Math.min(36, c.speed + (c.speed < -1 ? 34 : 14) * dt);
    else if (throttle < 0) c.speed = Math.max(-14, c.speed - (c.speed > 1 ? 34 : 10) * dt);
    else {
      c.speed *= 1 - Math.min(1, 1.5 * dt);
      if (Math.abs(c.speed) < 0.12) c.speed = 0;
    }
    const grip = 1 / (1 + Math.abs(c.speed) * 0.05);
    if (mx) c.heading -= mx * 2.4 * grip * dt * Math.sign(c.speed || 1);
    const nx = c.x - Math.sin(c.heading) * c.speed * dt;
    const nz = c.z - Math.cos(c.heading) * c.speed * dt;
    const h = groundHeight(nx, nz);
    if (h > c.g.position.y + 2.2) {
      if (Math.abs(c.speed) > 1) { c.speed = -2; damageCar(c, 8); }
    } else {
      const [rx, rz] = resolveCarCollision(nx, nz, c.heading);
      c.x = rx; c.z = rz;
      if (Math.hypot(rx - nx, rz - nz) > 0.04 && Math.abs(c.speed) > 8) {
        if (elapsed - (c.lastHit || -9) > 0.5) { damageCar(c, Math.abs(c.speed) * 1.4); c.lastHit = elapsed; }
        c.speed *= -0.35;
      }
    }
    for (const nc of npcCars) {
      if (Math.hypot(nc.x - c.x, nc.z - c.z) < 3.6) {
        if (elapsed - (c.lastHit || -9) > 0.8) { damageCar(c, 25 + Math.abs(c.speed)); c.lastHit = elapsed; }
        c.speed *= -0.4;
        nc.speed *= -0.5;
        break;
      }
    }
    c.g.position.set(c.x, h, c.z);
    c.g.rotation.y = c.heading;
    const rollT = (mx || 0) * -0.07 * Math.min(1, Math.abs(c.speed) / 18);
    const pitchT = -throttle * 0.03 * Math.min(1, Math.abs(c.speed) / 10);
    c.roll = (c.roll || 0) + (rollT - (c.roll || 0)) * Math.min(1, 5 * dt);
    c.pitch = (c.pitch || 0) + (pitchT - (c.pitch || 0)) * Math.min(1, 5 * dt);
    c.g.rotation.z = c.roll;
    c.g.rotation.x = c.pitch;
    for (const w of c.wheels) w.rotation.x += c.speed * dt * 2;
    if (Math.abs(c.speed) > 6) {
      for (const n of npcs) {
        if (n.down || (n.hitCd && elapsed < n.hitCd)) continue;
        if (Math.hypot(n.g.position.x - c.x, n.g.position.z - c.z) < 3) {
          if (n.gang) gangHit(n); else offense(n);
          n.hitCd = elapsed + 3;
          c.speed *= 0.6;
          break;
        }
      }
    }
    p.x = c.x; p.z = c.z; p.y = c.g.position.y;
    p.yaw = c.heading;
    if (c.z > 465 && h < 1.2 && Math.hypot(c.x - ISLAND.x, c.z - ISLAND.z) > 170) {
      damageCar(c, 40 * dt);
      damage(p, 10 * dt);
    }
    if (c.wrecked) { ejectFromCar(p, 35); return; }
    for (const o of players) if (o !== p && !o.car && o.invuln <= 0 && Math.hypot(o.x - c.x, o.z - c.z) < 2.6) { damage(o, 18); o.vy = 7; }
    return;
  }
  if (p.train) {
    if (keys[k.up]) trainThrottle = 1;
    else if (keys[k.down]) trainThrottle = -0.6;
    else trainThrottle = 0;
    const tc = trainCars[0].g.position;
    p.x = tc.x;
    p.z = tc.z;
    p.y = 4.4;
    p.yaw = Math.atan2(trainDelta.x, trainDelta.z);
    return;
  }
  if (p.plane) {
    const ap = p.plane;
    if (keys[k.up]) planeCtl.speed = Math.min(95, planeCtl.speed + 16 * dt);
    else if (keys[k.down]) planeCtl.speed = Math.max(0, planeCtl.speed - 26 * dt);
    else planeCtl.speed = Math.max(0, planeCtl.speed * (1 - 0.3 * dt));
    let turn = 0;
    if (keys[k.left]) turn = 1;
    if (keys[k.right]) turn = -1;
    planeCtl.heading += turn * 0.85 * dt;
    const mv = planeCtl.speed * dt;
    ap.position.x += Math.cos(planeCtl.heading) * mv;
    ap.position.z -= Math.sin(planeCtl.heading) * mv;
    ap.position.x = Math.max(-1200, Math.min(1200, ap.position.x));
    ap.position.z = Math.max(-1200, Math.min(1200, ap.position.z));
    ap.rotation.y = planeCtl.heading;
    let vy = 0;
    if (planeCtl.speed > 42) {
      vy = (planeCtl.speed - 42) * 0.25;
      ap.position.y = Math.min(220, ap.position.y + vy * dt);
    } else if (ap.position.y > 3.4) {
      vy = -14;
      ap.position.y = Math.max(3.4, ap.position.y - 14 * dt);
    }
    ap.rotation.z += ((turn ? -turn * 0.3 : 0) - ap.rotation.z) * Math.min(1, 3 * dt);
    ap.rotation.x += ((vy > 0 ? 0.14 : vy < 0 ? -0.1 : 0) - ap.rotation.x) * Math.min(1, 3 * dt);
    p.x = ap.position.x;
    p.z = ap.position.z;
    p.y = ap.position.y - 3.4;
    p.yaw = planeCtl.heading;
    const overWater = ap.position.y < 6 && ap.position.z > 450 && Math.hypot(ap.position.x - ISLAND.x, ap.position.z - ISLAND.z) > 170;
    const hitMountain = ap.position.y < 140 && Math.hypot(ap.position.x - MT.x, ap.position.z - MT.z) < 190;
    if (overWater || hitMountain) {
      createExplosion(ap.position.x, ap.position.y, ap.position.z);
      damage(p, 60);
      p.plane = false;
      p.g.visible = true;
      p.x = 480; p.z = -430; p.y = 0; p.vy = 0;
      const home = ap.userData.home || { x: 410, y: 3.4, z: -500, ry: 0 };
      ap.position.set(home.x, home.y, home.z);
      ap.rotation.set(0, home.ry, 0);
      planeCtl.speed = 0;
      planeCtl.heading = 0;
      planeState.phase = 0;
    }
    return;
  }
  if (keys[k.punch] && !p._punchLatch) {
    p._punchLatch = true;
    if (p.rifle) {
      const dirX = Math.sin(p.yaw), dirZ = Math.cos(p.yaw);
      let hit = null, hd = 40;
      for (const n of npcs) {
        if (n.down) continue;
        const dx = n.g.position.x - p.x, dz = n.g.position.z - p.z;
        const proj = dx * dirX + dz * dirZ;
        if (proj < 1 || proj > hd) continue;
        const lat = Math.abs(dx * dirZ - dz * dirX);
        if (lat < 1.6) { hd = proj; hit = n; }
      }
      const range = hit ? hd : 40;
      const endX = p.x + dirX * range, endZ = p.z + dirZ * range;
      const tracer = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, range), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.85 }));
      tracer.position.set((p.x + endX) / 2, p.y + 1.5, (p.z + endZ) / 2);
      tracer.rotation.y = Math.atan2(dirX, dirZ);
      scene.add(tracer);
      tracers.push({ m: tracer, life: 0.09 });
      beep(880, 0.08, 'square', 0.06);
      if (hit) { if (hit.gang) gangHit(hit); else offense(hit); }
    } else {
      let hit = null, hd = 2.8;
      for (const n of npcs) {
        if (n.down) continue;
        const d = Math.hypot(n.g.position.x - p.x, n.g.position.z - p.z);
        if (d < hd) { hd = d; hit = n; }
      }
      if (hit) { if (hit.gang) gangHit(hit); else offense(hit); }
      else beep(180, 0.06, 'square', 0.02);
    }
  }
  if (!keys[k.punch]) p._punchLatch = false;
  if (len > 0) {
    const camYaw = p.id === 1 ? camYaw1 : (cam2.userData.yaw || 0);
    const fwdX = Math.sin(camYaw), fwdZ = Math.cos(camYaw);
    const rgtX = fwdZ, rgtZ = -fwdX;
    let dirX = mx * rgtX - mz * fwdX;
    let dirZ = mx * rgtZ - mz * fwdZ;
    const dLen = Math.hypot(dirX, dirZ) || 1;
    dirX /= dLen; dirZ /= dLen;
    const spd = 9 * p.speedMul * (p.y < 0 ? 0.45 : 1);
    let nx = p.x + dirX * spd * dt;
    let nz = p.z + dirZ * spd * dt;
    nx = Math.max(-1350, Math.min(1350, nx));
    nz = Math.max(-1350, Math.min(1350, nz));
    const targetYaw = Math.atan2(dirX, dirZ);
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
  const inWater = p.z > 465 && p.y < 1.2 && Math.hypot(p.x - ISLAND.x, p.z - ISLAND.z) > ISLAND.r + 19;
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
  for (const [si, s] of stars.entries()) {
    if (s.taken) continue;
    if (Math.hypot(p.x - s.x, p.z - s.z) < 2.2 && Math.abs(p.y + 1 - s.mesh.position.y) < 3.5) {
      s.taken = true;
      s.mesh.visible = false;
      p.starsCollected++;
      p.coins += elapsed < p.x2Until ? 20 : 10;
      beep(880, 0.1); setTimeout(() => beep(1320, 0.14), 80);
      if (netActive) {
        if (netConn && netConn.open) netConn.send({ t: 'star', i: si });
        document.getElementById('starCount').textContent = countStars() + remoteStars;
        checkNetVictory();
      } else {
        document.getElementById('starCount').textContent = countStars();
        if (countStars() >= TOTAL_STARS) {
          victoryShow('Vous avez collecté les ' + TOTAL_STARS + ' étoiles ! Joueur ' + p.id + ' remporte la partie ! 🎉');
        }
      }
    }
  }
  let nearCar = false;
  for (const c of cars) {
    if (!c.wrecked && Math.hypot(p.x - c.x, p.z - c.z) < 5) { nearCar = true; break; }
  }
  let nearTrain = false;
  if (trainWait > 0 || (trainMode === 'manual' && trainThrottle === 0)) {
    for (const tc of trainCars) {
      if (Math.hypot(p.x - tc.g.position.x, p.z - tc.g.position.z) < 10) { nearTrain = true; break; }
    }
  }
  let nearPlane = false;
  if (planeState.phase === 0 && Math.hypot(p.x - plane.position.x, p.z - plane.position.z) < 16) nearPlane = true;
  for (const pk of parkedPlanes) {
    if (Math.hypot(p.x - pk.position.x, p.z - pk.position.z) < 16) nearPlane = true;
  }
  const dShop = Math.hypot(p.x, p.z - 116);
  let nearRifleHint = false;
  if (!p.rifle) {
    for (const rfp of riflePickups) {
      if (!rfp.taken && Math.hypot(p.x - rfp.g.position.x, p.z - rfp.g.position.z) < 3) { nearRifleHint = true; break; }
    }
  }
  if (!shopOpen) {
    if (dShop < 9) { hintText = 'Joueur ' + p.id + ' : [B] ouvrir le casier-boutique'; hintEl.textContent = hintText; hintEl.style.visibility = 'visible'; }
    else if (nearRifleHint) { hintText = 'Joueur ' + p.id + ' : [E] ramasser le fusil (F ou / pour tirer)'; hintEl.textContent = hintText; hintEl.style.visibility = 'visible'; }
    else if (nearTrain) { hintText = 'Joueur ' + p.id + ' : [E] conduire le train (haut/bas = vitesse)'; hintEl.textContent = hintText; hintEl.style.visibility = 'visible'; }
    else if (nearPlane) { hintText = 'Joueur ' + p.id + ' : [E] piloter l\'avion'; hintEl.textContent = hintText; hintEl.style.visibility = 'visible'; }
    else if (nearCar) { hintText = 'Joueur ' + p.id + ' : [E] conduire la voiture'; hintEl.textContent = hintText; hintEl.style.visibility = 'visible'; }
  }
  p.g.position.set(p.x, p.y, p.z);
  p.g.rotation.y = p.yaw;
  const swing = p.moving ? Math.sin(p.walkPhase) * 0.7 : 0;
  p.limbs[0].rotation.x = swing;
  p.limbs[1].rotation.x = -swing;
  p.limbs[2].rotation.x = -swing * 0.8;
  p.limbs[3].rotation.x = swing * 0.8;
  const pu = p.g.userData;
  if (pu.knees) {
    pu.knees[0].rotation.x = Math.max(0, -swing) * 1.2;
    pu.knees[1].rotation.x = Math.max(0, swing) * 1.2;
    pu.elbows[0].rotation.x = -Math.max(0, swing) * 0.8;
    pu.elbows[1].rotation.x = -Math.max(0, -swing) * 0.8;
    if (!p.moving) {
      const idle = Math.sin(elapsed * 2) * 0.06;
      p.limbs[2].rotation.x = idle;
      p.limbs[3].rotation.x = -idle;
    }
  }
}

function updateNPC(n, dt) {
  if (n.down) {
    if (elapsed > n.down) {
      n.down = 0;
      if (n.gang) n.hp = 3;
      n.g.rotation.x = 0;
      n.g.position.y = groundHeight(n.g.position.x, n.g.position.z);
    }
    return;
  }
  let chase = null;
  if (n.gang) {
    let bd = 30;
    for (const pl of players) {
      if (pl.car) continue;
      const d = Math.hypot(pl.x - n.g.position.x, pl.z - n.g.position.z);
      if (d < bd) { bd = d; chase = pl; }
    }
    if (chase) {
      n.target = { x: chase.x, z: chase.z };
      if (bd < 1.9 && elapsed - (n.hitCd || 0) > 1.3) { n.hitCd = elapsed + 1.3; damage(chase, 8); }
    }
  }
  if (!n.target || Math.hypot(n.g.position.x - n.target.x, n.g.position.z - n.target.z) < 1.5) {
    n.target = { x: n.zone.x + (Math.random() - 0.5) * n.zone.r, z: n.zone.z + (Math.random() - 0.5) * n.zone.r };
  }
  const dx = n.target.x - n.g.position.x, dz = n.target.z - n.g.position.z;
  const d = Math.hypot(dx, dz) || 1;
  const spd = chase ? n.speed * 2.1 : n.speed;
  let nx = n.g.position.x + dx / d * spd * dt;
  let nz = n.g.position.z + dz / d * spd * dt;
  const h = groundHeight(nx, nz);
  if (h > n.g.position.y + 1.2) { n.target = null; return; }
  const [rx, rz] = resolveCollisions(nx, nz, 0.5);
  n.g.position.set(rx, h, rz);
  n.g.rotation.y = Math.atan2(dx, dz);
  const sw = Math.sin(elapsed * 8 + n.speed * 10) * 0.5;
  const nu = n.g.userData;
  nu.legs[0].rotation.x = sw;
  nu.legs[1].rotation.x = -sw;
  if (nu.knees) {
    nu.knees[0].rotation.x = Math.max(0, -sw) * 1.1;
    nu.knees[1].rotation.x = Math.max(0, sw) * 1.1;
    nu.arms[0].rotation.x = -sw * 0.7;
    nu.arms[1].rotation.x = sw * 0.7;
  }
}

let trainT = 0, trainSpeedT = 0.0034, trainWait = 0, trainMode = 'auto', trainThrottle = 0;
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
  if (trainMode === 'manual') {
    trainT = (trainT + 0.0045 * trainThrottle * dt + 1) % 1;
  } else if (trainWait > 0) trainWait -= dt;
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
  if (trainMode === 'auto' && nearestStationDist(trainT) < 0.004 && trainWait <= 0) trainWait = 4;
}

const planeState = { phase: 0, t: 0 };
function updatePlane(dt) {
  if (players.some(pl => pl.plane)) return;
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
  const [rx, rz] = resolveCarCollision(c.x, c.z, c.heading);
  if (Math.hypot(rx - c.x, rz - c.z) > 0.02) c.speed *= -0.4;
  c.x = rx; c.z = rz;
  c.g.position.set(c.x, groundHeight(c.x, c.z), c.z);
  c.g.rotation.y = c.heading;
  for (const w of c.wheels) w.rotation.x += c.speed * dt * 2;
}

function updatePolice(dt) {
  const wEl = document.getElementById('wanted');
  if (wEl) {
    wEl.style.display = wanted > 0 ? 'block' : 'none';
    wEl.textContent = wanted >= 3 ? '🚨 LA POLICE ARRIVE !' : '⚠️ Recherché : ' + '★'.repeat(wanted);
  }
  if (wanted > 0 && elapsed - lastOffense > 25) wanted = 0;
  if (wanted >= 3 && policeCars.length < 2 && !arrested) {
    for (let i = policeCars.length; i < 2; i++) {
      const pc = makeCar('#2a3f8f', players[0].x + (i === 0 ? -55 : 55), players[0].z + 70, 0, false, 'police');
      pc.speed = 15;
      policeCars.push(pc);
    }
  }
  if (wanted < 3 && policeCars.length) {
    for (const pc of policeCars) scene.remove(pc.g);
    policeCars.length = 0;
  }
  for (const pc of policeCars) {
    if (pc.wrecked) continue;
    let best = players[0], bd = Infinity;
    for (const pl of players) {
      const d = Math.hypot(pl.x - pc.x, pl.z - pc.z);
      if (d < bd) { bd = d; best = pl; }
    }
    const dx = best.x - pc.x, dz = best.z - pc.z;
    const want = Math.atan2(-dx, -dz);
    let dy = want - pc.heading;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    pc.heading += dy * Math.min(1, 2.5 * dt);
    let nx = pc.x - Math.sin(pc.heading) * pc.speed * dt;
    let nz = pc.z - Math.cos(pc.heading) * pc.speed * dt;
    [nx, nz] = resolveCarCollision(nx, nz, pc.heading);
    pc.x = nx; pc.z = nz;
    pc.g.position.set(pc.x, groundHeight(pc.x, pc.z), pc.z);
    pc.g.rotation.y = pc.heading;
    for (const w of pc.wheels) w.rotation.x += pc.speed * dt * 2;
    const slow = !best.car || Math.abs(best.car.speed) < 5;
    if (bd < 5 && slow && !arrested && best.y < 3) {
      arrested = true;
      arrestAnim = 0;
      arrestFace = pc.heading;
      beep(120, 0.6, 'sawtooth', 0.1);
      setTimeout(() => beep(95, 0.8, 'sawtooth', 0.08), 300);
    }
  }
}

function updateCamera(cam, p, dt) {
  if (p.id === 1) {
    cam.userData.yaw = camYaw1;
  } else {
    const targetYaw = p.car ? p.car.heading : p.yaw;
    if (cam.userData.yaw === undefined) cam.userData.yaw = targetYaw;
    let dy = targetYaw - cam.userData.yaw;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    cam.userData.yaw += dy * Math.min(1, 4 * dt);
  }
  const yaw = cam.userData.yaw;
  const dist = p.car ? 13 : 9, h = p.car ? 6.5 : 4.6;
  const cx = p.x - Math.sin(yaw) * dist;
  const cz = p.z - Math.cos(yaw) * dist;
  const pitch = p.id === 1 ? camPitch1 : 0.28;
  const cy = p.y + h + pitch * dist * 0.7;
  cam.position.lerp(new THREE.Vector3(cx, cy, cz), Math.min(1, 10 * dt));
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
const carwrap1 = document.getElementById('carwrap1'), carwrap2 = document.getElementById('carwrap2');
const carhp1 = document.getElementById('carhp1'), carhp2 = document.getElementById('carhp2');
const sizeV = new THREE.Vector2();
let started = false;

function animate() {
  requestAnimationFrame(animate);
  const now = performance.now();
  let dt = (now - lastTime) / 1000;
  lastTime = now;
  dt = Math.min(dt, 0.05);
  if (!started) { renderer.render(scene, cam1); return; }
  if (arrested) {
    if (arrestAnim >= 0 && arrestAnim < 1.5) {
      arrestAnim += dt;
      const ak = Math.min(1, arrestAnim / 1.2);
      const ae = ak * ak * (3 - 2 * ak);
      for (const pl of players) {
        const au = pl.g.userData;
        pl.g.rotation.y = arrestFace;
        if (au.arms) {
          au.arms[0].rotation.x = Math.PI * ae;
          au.arms[1].rotation.x = Math.PI * ae;
          if (au.elbows) { au.elbows[0].rotation.x = -0.3 * ae; au.elbows[1].rotation.x = -0.3 * ae; }
          au.legs[0].rotation.x = -1.1 * ae;
          au.legs[1].rotation.x = -1.1 * ae;
          if (au.knees) { au.knees[0].rotation.x = 1.5 * ae; au.knees[1].rotation.x = 1.5 * ae; }
        }
        pl.g.position.set(pl.x, pl.y - 0.45 * ae, pl.z);
      }
    } else if (arrestAnim >= 0) {
      arrestAnim = -1;
      document.getElementById('arrested').style.display = 'flex';
    }
    renderer.render(scene, cam1);
    return;
  }
  elapsed += dt;

  fpsFrames++; fpsTime += dt;
  if (fpsTime >= 0.5) {
    fpsEl.textContent = 'FPS : ' + Math.round(fpsFrames / fpsTime);
    fpsFrames = 0; fpsTime = 0;
  }

  updateTrain(dt);
  updatePlane(dt);
  for (const n of npcs) updateNPC(n, dt);
  for (const p of players) updateMissions(p, dt);
  for (const mk of missionMarkers) {
    const s = 1 + Math.sin(elapsed * 3 + mk.phase) * 0.08;
    mk.ring.scale.set(s, 1, s);
  }
  for (const a of animals) {
    if (!a.target || Math.hypot(a.g.position.x - a.target.x, a.g.position.z - a.target.z) < 1.5) {
      a.target = { x: 460 + Math.random() * 160, z: 190 + Math.random() * 140 };
    }
    const dx = a.target.x - a.g.position.x, dz = a.target.z - a.g.position.z;
    const d = Math.hypot(dx, dz) || 1;
    const [ax, az] = resolveCollisions(a.g.position.x + dx / d * a.speed * 0.5 * dt, a.g.position.z + dz / d * a.speed * 0.5 * dt, 1);
    a.g.position.set(ax, groundHeight(ax, az), az);
    a.g.rotation.y = Math.atan2(dx, dz);
  }
  for (const c of npcCars) updateNpcCar(c, dt);
  updatePolice(dt);
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i];
    e.life -= dt;
    const t = 1.6 - e.life;
    e.flash.scale.setScalar(1 + t * 6);
    e.flash.material.opacity = Math.max(0, 0.9 - t * 0.7);
    for (const pt of e.parts) {
      pt.vy -= 20 * dt;
      pt.m.position.x += pt.vx * dt;
      pt.m.position.y += pt.vy * dt;
      pt.m.position.z += pt.vz * dt;
      if (pt.m.position.y < 0.2) { pt.m.position.y = 0.2; pt.vy *= -0.4; pt.vx *= 0.7; pt.vz *= 0.7; }
    }
    if (e.life <= 0) { scene.remove(e.group); effects.splice(i, 1); }
  }
  for (const c of cars) {
    if (!c.wrecked) continue;
    if (c.fire) {
      c.fire.scale.setScalar(0.8 + Math.sin(elapsed * 20) * 0.25);
      c.fire.material.opacity = 0.5 + Math.sin(elapsed * 13) * 0.25;
    }
    c.respawnT -= dt;
    if (c.respawnT <= 0) {
      scene.remove(c.g);
      const idx = cars.indexOf(c);
      const fresh = makeCar(c.color, c.home.x, c.home.z, c.home.heading, true, c.kind);
      cars[idx] = fresh;
      for (const pl of players) if (pl.car === c) { pl.car = fresh; pl.g.visible = false; }
    }
  }
  for (const cl of clouds) { cl.position.x += dt * 2.5; if (cl.position.x > 1300) cl.position.x = -1300; }
  for (const sm of smokes) {
    sm.t = (sm.t + dt * 0.12) % 1;
    sm.s.position.set(sm.cx, 36 + sm.t * 26, -648);
    sm.s.material.opacity = 0.45 * (1 - sm.t);
    const sc = 6 + sm.t * 12;
    sm.s.scale.set(sc, sc, 1);
  }
  for (const tb of turbines) tb.rotation.z += dt * 1.4;
  radar.rotation.y = elapsed * 1.2;
  sock.rotation.y = Math.sin(elapsed * 0.6) * 0.5;
  {
    let li = null, ld = 30;
    for (const c of interiorLights) {
      const dl = Math.hypot(c.x - players[0].x, c.z - players[0].z);
      if (dl < ld) { ld = dl; li = c; }
    }
    if (players[1]) for (const c of interiorLights) {
      const dl = Math.hypot(c.x - players[1].x, c.z - players[1].z);
      if (dl < ld) { ld = dl; li = c; }
    }
    if (li) { lobbyLight.position.set(li.x, 4.8, li.z); lobbyLight.intensity = 55; }
    else lobbyLight.intensity = 0;
  }
  for (let i = tracers.length - 1; i >= 0; i--) {
    tracers[i].life -= dt;
    tracers[i].m.material.opacity = Math.max(0, tracers[i].life / 0.09) * 0.85;
    if (tracers[i].life <= 0) { scene.remove(tracers[i].m); tracers.splice(i, 1); }
  }
  for (const s of stars) {
    if (s.taken) continue;
    s.mesh.rotation.y += dt * 2;
    s.mesh.position.y = groundHeight(s.x, s.z) + 1.6 + Math.sin(elapsed * 2 + s.phase) * 0.35;
  }

  if (netActive && netConn && netConn.open) {
    netSendTimer -= dt;
    if (netSendTimer <= 0) {
      netSendTimer = 0.07;
      const p0 = players[0];
      netConn.send({ t: 'state', x: p0.x, y: p0.y, z: p0.z, yaw: p0.yaw, m: p0.moving ? 1 : 0 });
    }
  }
  if (netActive && netAvatar && netAvatar.visible && netTarget.has) {
    const k = Math.min(1, dt * 10);
    netAvatar.position.x += (netTarget.x - netAvatar.position.x) * k;
    netAvatar.position.y += (netTarget.y - netAvatar.position.y) * k;
    netAvatar.position.z += (netTarget.z - netAvatar.position.z) * k;
    let dyaw = netTarget.yaw - netAvatar.rotation.y;
    while (dyaw > Math.PI) dyaw -= Math.PI * 2;
    while (dyaw < -Math.PI) dyaw += Math.PI * 2;
    netAvatar.rotation.y += dyaw * k;
    netAvatar.userData.t += dt;
    const legs = netAvatar.userData.legs;
    const sw = netTarget.m ? Math.sin(netAvatar.userData.t * 10) * 0.7 : 0;
    legs[0].rotation.x = sw;
    legs[1].rotation.x = -sw;
  }

  let hintShown = false;
  for (const p of players) {
    updatePlayer(p, dt);
    if (!hintShown && !shopOpen && hintEl.style.visibility === 'visible') hintShown = true;
  }
  if (!hintShown) hintEl.style.visibility = 'hidden';

  hp1.style.width = Math.max(0, players[0].hp) + '%';
  coins1.textContent = players[0].coins;
  const mh = document.getElementById('missionHud');
  if (mh) {
    const mts = [];
    for (const p of players) {
      if (p.mission) {
        const md = Math.round(Math.hypot(p.x - p.mission.tx, p.z - p.mission.tz));
        mts.push('J' + p.id + ' ' + (p.mission.type === 'delivery' ? '📦 Livraison' : '🚖 Taxi') + ' → ' + md + ' m (+' + p.mission.reward + ' 🪙)');
      }
    }
    if (mts.length) { mh.style.display = 'block'; mh.textContent = '🎯 ' + mts.join('  ·  '); }
    else mh.style.display = 'none';
  }
  spd1.textContent = players[0].speedMul.toFixed(2);
  jmp1.textContent = players[0].jumpMul.toFixed(2);
  if (players[0].jetpack) { fuelwrap1.style.display = 'block'; fuel1.style.width = players[0].fuel + '%'; }
  if (players[0].car) { carwrap1.style.display = 'block'; carhp1.style.width = players[0].car.hp + '%'; } else carwrap1.style.display = 'none';
  if (players[1]) {
    hp2.style.width = Math.max(0, players[1].hp) + '%';
    coins2.textContent = players[1].coins;
    spd2.textContent = players[1].speedMul.toFixed(2);
    jmp2.textContent = players[1].jumpMul.toFixed(2);
    if (players[1].jetpack) { fuelwrap2.style.display = 'block'; fuel2.style.width = players[1].fuel + '%'; }
    if (players[1].car) { carwrap2.style.display = 'block'; carhp2.style.width = players[1].car.hp + '%'; } else carwrap2.style.display = 'none';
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

const hostBtnEl = document.getElementById('hostBtn');
const joinBtnEl = document.getElementById('joinBtn');
if (hostBtnEl) hostBtnEl.addEventListener('click', hostGame);
if (joinBtnEl) joinBtnEl.addEventListener('click', joinGame);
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
