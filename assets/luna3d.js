/* Radar QN – scena 3D della Luna (three.js). Modelli procedurali illustrativi, non in scala. */
import * as THREE from "three";
export { THREE };

/* ---------- rumore ---------- */
function hash(ix, iy) { var h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y) { var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  var a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export function fbm(x, y, o) { var s = 0, a = .5, f = 1; for (var i = 0; i < (o || 5); i++) { s += a * vnoise(x * f, y * f); f *= 2; a *= .5; } return s; }
function smooth(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- terreno ---------- */
var CR = (function () { var r = rng(7), a = [{ x: 0, z: -50, r: 20 }, { x: 34, z: -22, r: 9 }, { x: -32, z: -16, r: 7 }]; for (var i = 0; i < 40; i++) { var x = (r() - .5) * 130, z = (r() - .5) * 130; if (Math.hypot(x, z) > 24) a.push({ x: x, z: z, r: 1.5 + r() * r() * 9 }); } return a; })();
export function ground(x, z) {
  var h = (fbm(x * .06, z * .06) - .5) * 3.2 + (fbm(x * .35, z * .35, 4) - .5) * .4;
  for (var i = 0; i < CR.length; i++) { var c = CR[i], d = Math.hypot(x - c.x, z - c.z) / c.r;
    if (d < 1.4) { if (d < 1) h -= (1 - d * d) * c.r * .2; h += Math.exp(-Math.pow((d - 1.05) * 5, 2)) * c.r * .06; } }
  return h * smooth(9, 20, Math.hypot(x, z));
}
function makeTerrain() {
  var S = 150, N = 200, g = new THREE.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2);
  var p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (var i = 0; i < p.count; i++) { var x = p.getX(i), z = p.getZ(i), h = ground(x, z); p.setY(i, h);
    var l = .46 + (fbm(x * .25, z * .25, 4) - .5) * .3 + (fbm(x * 2, z * 2, 2) - .5) * .08 - Math.max(0, -h) * .03;
    col[i * 3] = l; col[i * 3 + 1] = l * .99; col[i * 3 + 2] = l * .97; }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  var m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 })); m.receiveShadow = true; return m;
}

/* ---------- materiali ---------- */
var M = {
  white: function () { return new THREE.MeshStandardMaterial({ color: 0xe9ebee, roughness: .45, metalness: .15 }); },
  gold: function () { return new THREE.MeshStandardMaterial({ color: 0xd4a73c, roughness: .3, metalness: .85 }); },
  steel: function () { return new THREE.MeshStandardMaterial({ color: 0xb8bec6, roughness: .35, metalness: .8 }); },
  dark: function () { return new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: .6, metalness: .3 }); },
  glass: function () { return new THREE.MeshStandardMaterial({ color: 0x0a1a2c, roughness: .1, metalness: .9 }); },
  panel: function () { return new THREE.MeshStandardMaterial({ color: 0x15306b, roughness: .25, metalness: .7 }); }
};
function mesh(geo, mat, parent, x, y, z) { var m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); m.position.set(x || 0, y || 0, z || 0); return m; }
function cyl(r1, r2, h, mat, parent, x, y, z, seg) { return mesh(new THREE.CylinderGeometry(r1, r2, h, seg || 32), mat, parent, x, y, z); }
function box(w, h, d, mat, parent, x, y, z) { return mesh(new THREE.BoxGeometry(w, h, d), mat, parent, x, y, z); }
function panelTex() { var c = document.createElement("canvas"); c.width = c.height = 128; var x = c.getContext("2d"); x.fillStyle = "#16306e"; x.fillRect(0, 0, 128, 128); x.strokeStyle = "#7f9bd8"; x.lineWidth = 2; for (var i = 0; i <= 128; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.moveTo(0, i); x.lineTo(128, i); x.stroke(); } var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
var PT = null;
function panelMat() { PT = PT || panelTex(); return new THREE.MeshStandardMaterial({ map: PT, roughness: .25, metalness: .6 }); }

export var Models = {
  habitat: function () { var g = new THREE.Group(), r = 1.5, L = 3.6;
    var b = cyl(r, r, L, M.white(), g, 0, r, 0); b.rotation.z = Math.PI / 2;
    [-1, 1].forEach(function (s) { mesh(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.white(), g, s * L / 2, r, 0).rotation.z = -s * Math.PI / 2; });
    var band = cyl(r + .03, r + .03, .5, M.gold(), g, .6, r, 0); band.rotation.z = Math.PI / 2;
    [-.8, .2, 1.2].forEach(function (x) { cyl(.22, .22, .06, M.glass(), g, x, r + r * .62, r * .78, 20).rotation.x = Math.PI / 2 - .6; });
    var h = cyl(.45, .45, .1, M.steel(), g, -L / 2 - r + .05, r, 0, 24); h.rotation.z = Math.PI / 2;
    [[-1.2, 0.35], [1.2, .35], [-1.2, -.35], [1.2, -.35]].forEach(function (p) { cyl(.07, .07, .9, M.steel(), g, p[0] * 1.1, .35, p[1] * 3.2, 8); });
    var tube = cyl(.35, .35, 2.4, M.steel(), g, 0, .7, 2.4, 16); tube.rotation.x = Math.PI / 2; g.userData.label = [0, 3.6, 0]; return g; },
  module2: function () { var g = new THREE.Group(); var b = cyl(1, 1, 2, M.white(), g, 0, 1, 0); b.rotation.z = Math.PI / 2;
    [-1, 1].forEach(function (s) { mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.white(), g, s, 1, 0).rotation.z = -s * Math.PI / 2; });
    cyl(.18, .18, .06, M.glass(), g, 0, 1.6, .75, 20).rotation.x = Math.PI / 2 - .6; g.userData.label = [0, 2.6, 0]; return g; },
  reactor: function () { var g = new THREE.Group();
    cyl(.9, 1.1, .5, M.steel(), g, 0, .25, 0, 32);
    cyl(.5, .5, 1.5, M.dark(), g, 0, 1.25, 0, 24);
    var rad = mesh(new THREE.CylinderGeometry(.55, 1.9, 1.6, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfd4da, roughness: .35, metalness: .85, side: THREE.DoubleSide }), g, 0, 2.7, 0);
    var glow = new THREE.Mesh(new THREE.TorusGeometry(.62, .06, 12, 40), new THREE.MeshStandardMaterial({ color: 0xff7a3a, emissive: 0xff5a1a, emissiveIntensity: 2.2 })); glow.rotation.x = Math.PI / 2; glow.position.y = 1.9; g.add(glow); g.userData.glow = glow;
    g.userData.label = [0, 4.1, 0]; return g; },
  rover: function (big) { var g = new THREE.Group(), s = big ? 1.3 : 1;
    var body = box(2.6 * s, .8 * s, 1.5 * s, M.white(), g, 0, .85 * s, 0);
    var cab = mesh(new THREE.SphereGeometry(.75 * s, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.white(), g, .55 * s, 1.2 * s, 0); cab.scale.set(1.2, 1, 1);
    mesh(new THREE.SphereGeometry(.6 * s, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.glass(), g, .9 * s, 1.22 * s, 0).scale.set(1, .8, .9);
    if (big) { var hatch = cyl(.35, .35, .12, M.steel(), g, -1.3 * s, 1 * s, 0, 20); hatch.rotation.z = Math.PI / 2; }
    var w = [[-.9, .75], [0, .8], [.9, .75]]; w.forEach(function (p) { [-1, 1].forEach(function (sd) { var wh = cyl(.38 * s, .38 * s, .32 * s, M.dark(), g, p[0] * s, .38 * s, sd * p[1] * s * 1.05, 20); wh.rotation.x = Math.PI / 2; }); });
    cyl(.03, .03, 1.1 * s, M.steel(), g, -1 * s, 1.7 * s, .3 * s, 6); g.userData.label = [0, 2.6 * s, 0]; return g; },
  lander: function () { var g = new THREE.Group();
    cyl(.9, 1.5, 1.6, M.gold(), g, 0, 2, 0, 8); cyl(.9, .9, .35, M.white(), g, 0, 3, 0, 16);
    [0, 1, 2, 3].forEach(function (i) { var a = i * Math.PI / 2 + Math.PI / 4, l = cyl(.06, .06, 2.1, M.steel(), g, Math.cos(a) * 1.4, 1.05, Math.sin(a) * 1.4, 6); l.rotation.z = Math.cos(a) * .45; l.rotation.x = -Math.sin(a) * .45; cyl(.3, .3, .06, M.steel(), g, Math.cos(a) * 1.95, .05, Math.sin(a) * 1.95, 12); });
    cyl(.35, .6, .5, M.dark(), g, 0, .9, 0, 16); cyl(.04, .04, 1.3, M.steel(), g, .4, 3.8, 0, 6); g.userData.label = [0, 4.6, 0]; return g; },
  antenna: function (cell) { var g = new THREE.Group();
    cyl(.5, .6, .2, M.steel(), g, 0, .1, 0, 16); cyl(.07, .1, 4.2, M.steel(), g, 0, 2.2, 0, 8);
    if (cell) { [0, 1, 2].forEach(function (i) { var a = i * Math.PI * 2 / 3; var p = box(.12, .8, .4, M.white(), g, Math.cos(a) * .3, 4, Math.sin(a) * .3); p.rotation.y = -a; }); }
    else { var d = mesh(new THREE.SphereGeometry(.95, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2.6), M.white(), g, 0, 4.1, 0); d.rotation.x = -Math.PI / 2 + .6; d.position.set(0, 4.4, .3); cyl(.03, .03, .8, M.steel(), g, 0, 4.7, .75, 6).rotation.x = Math.PI / 2 - .6; }
    g.userData.label = [0, 5.4, 0]; return g; },
  receiver: function () { var g = new THREE.Group(); box(1.4, .5, 1, M.white(), g, 0, .3, 0); cyl(.03, .03, 1.6, M.steel(), g, .4, 1.3, 0, 6); mesh(new THREE.SphereGeometry(.12, 12, 8), M.gold(), g, .4, 2.15, 0); box(.9, .05, .7, panelMat(), g, -.1, .58, 0); g.userData.label = [0, 2.8, 0]; return g; },
  panels: function () { var g = new THREE.Group(); cyl(.08, .1, 1.6, M.steel(), g, 0, .8, 0, 8); var p = box(3.4, .08, 2.2, panelMat(), g, 0, 2, 0); p.rotation.x = -.5; g.userData.label = [0, 3.6, 0]; return g; },
  satellite: function () { var g = new THREE.Group(); box(.9, .7, .7, M.gold(), g, 0, 0, 0); [-1, 1].forEach(function (s) { box(2.4, .04, 1.1, panelMat(), g, s * 1.75, 0, 0); cyl(.03, .03, .6, M.steel(), g, s * .6, 0, 0, 6).rotation.z = Math.PI / 2; }); mesh(new THREE.SphereGeometry(.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.white(), g, 0, .35, 0); g.userData.label = [0, 1.4, 0]; return g; }
};
export function ring(kind) { /* anello di stato a terra: kind p = pieno, d = chiaro, c = tratteggiato */
  var g = new THREE.Group(), col = kind === "p" ? 0x3f8bed : (kind === "d" ? 0x9fc9fb : 0xffffff);
  var mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: kind === "c" ? .9 : 1 });
  if (kind === "c") for (var i = 0; i < 16; i++) { var m = new THREE.Mesh(new THREE.RingGeometry(2.9, 3.15, 6, 1, i / 16 * Math.PI * 2, Math.PI * 2 / 32), mat); m.rotation.x = -Math.PI / 2; g.add(m); }
  else { var m2 = new THREE.Mesh(new THREE.RingGeometry(2.9, 3.15, 64), mat); m2.rotation.x = -Math.PI / 2; g.add(m2); if (kind === "d") { var m3 = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.35, 64), mat); m3.rotation.x = -Math.PI / 2; g.add(m3); } }
  return g; }

/* ---------- scena ---------- */
var EASE = function (t) { return 1 - Math.pow(1 - t, 3); };
export function createStage(host, o) {
  o = o || {}; var o0 = { ratio: o.ratio, mobileRatio: o.mobileRatio };
  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canvas = document.createElement("canvas"); canvas.className = "lu-canvas"; canvas.tabIndex = 0; canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", o.label || "Scena 3D della Luna. Trascina per ruotare la vista.");
  host.appendChild(canvas);
  var renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true }); } catch (e) { host.innerHTML = '<p class="r-note">Il modello 3D non funziona su questo dispositivo. Le informazioni qui sotto restano valide.</p>'; return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  var scene = new THREE.Scene(); scene.background = new THREE.Color(0x02030a);
  var camera = new THREE.PerspectiveCamera(38, 16 / 9, .1, 600);
  var hemi = new THREE.HemisphereLight(0x3a4f7a, 0x111111, .35); scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xfff4e0, 3.2); sun.castShadow = true; var sm = window.innerWidth < 520 ? 1024 : 2048; sun.shadow.mapSize.set(sm, sm);
  var sc = sun.shadow.camera; sc.left = -28; sc.right = 28; sc.top = 28; sc.bottom = -28; sc.near = 1; sc.far = 160; sun.shadow.bias = -.0004; sun.shadow.normalBias = .04; scene.add(sun); scene.add(sun.target);
  var earthlight = new THREE.DirectionalLight(0x6f9bff, 0); earthlight.position.set(-30, 25, -20); scene.add(earthlight);
  var S = {}, az = o.az == null ? .6 : o.az, el = o.el == null ? .38 : o.el, dist = o.dist || 30, tgt = new THREE.Vector3(0, 1.5, 0), tgtW = tgt.clone(), drag = null, frames = [], tweens = [], labels = [], last = 0, run = false, idle = 0, visible = true;
  if (o.terrain !== false) { scene.add(makeTerrain());
    var st = new Float32Array(900), r = rng(3); for (var i = 0; i < 300; i++) { var a = r() * Math.PI * 2, b = Math.asin(.12 + r() * .85), d = 300; st[i * 3] = Math.cos(a) * Math.cos(b) * d; st[i * 3 + 1] = Math.sin(b) * d; st[i * 3 + 2] = Math.sin(a) * Math.cos(b) * d; }
    var sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(st, 3)); S.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false })); scene.add(S.stars);
    var earth = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 24), new THREE.MeshStandardMaterial({ color: 0x2f64b8, emissive: 0x0b2a66, emissiveIntensity: .8, roughness: .8 })); earth.position.set(-150, 95, -210); scene.add(earth); }
  function setSun(elev, power, azim) { var e = elev * Math.PI / 180, a = azim == null ? 2.2 : azim; sun.position.set(Math.cos(a) * Math.cos(e) * 80, Math.max(Math.sin(e), -.2) * 80 + 0.01, Math.sin(a) * Math.cos(e) * 80); sun.intensity = power; }
  setSun(o.sunEl == null ? 9 : o.sunEl, 3.2);
  function place() { var ce = Math.cos(el); camera.position.set(tgt.x + dist * ce * Math.sin(az), tgt.y + dist * Math.sin(el), tgt.z + dist * ce * Math.cos(az)); camera.lookAt(tgt); }
  function size() { var w = Math.floor(host.getBoundingClientRect().width); if (!w) return; var h = Math.round(w * (w < 520 ? (o.mobileRatio || .92) : (o.ratio || .56))); renderer.setSize(w, h, false); canvas.style.width = w + "px"; canvas.style.height = h + "px"; camera.aspect = w / h; camera.fov = w < 520 ? 52 : 38; camera.updateProjectionMatrix(); if (window.Radar) Radar.scheduleHeight(); }
  size(); new ResizeObserver(size).observe(host);
  /* interazione */
  var moved = 0;
  canvas.style.touchAction = "pan-y"; canvas.style.cursor = "grab";
  var ptrs = {}, pinch = 0;
  function pdist() { var k = Object.keys(ptrs); if (k.length < 2) return 0; var a = ptrs[k[0]], b = ptrs[k[1]]; return Math.hypot(a.x - b.x, a.y - b.y); }
  S.zoom = function (f) { dist = Math.max(o.minDist || 9, Math.min(o.maxDist || 70, dist * f)); idle = 4; };
  canvas.addEventListener("wheel", function (e) { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); S.zoom(Math.exp(e.deltaY * .002)); }, { passive: false });
  canvas.addEventListener("pointerdown", function (e) { ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; pinch = pdist(); drag = { x: e.clientX, y: e.clientY }; moved = 0; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = "grabbing"; if (pinch) canvas.style.touchAction = "none"; });
  canvas.addEventListener("pointercancel", function (e) { delete ptrs[e.pointerId]; drag = null; canvas.style.touchAction = "pan-y"; });
  canvas.addEventListener("pointermove", function (e) { if (ptrs[e.pointerId]) ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; if (pinch && Object.keys(ptrs).length > 1) { var nd = pdist(); if (nd) { S.zoom(pinch / nd); pinch = nd; moved = 99; } return; } if (!drag) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY }; moved += Math.abs(dx) + Math.abs(dy); az -= dx * .006; el = Math.max(.12, Math.min(1.2, el + dy * .004)); idle = 4; });
  canvas.addEventListener("pointerup", function (e) { delete ptrs[e.pointerId]; pinch = 0; canvas.style.touchAction = "pan-y"; drag = null; canvas.style.cursor = "grab"; if (moved < 5 && S.onTap) S.onTap(e); });
  canvas.addEventListener("keydown", function (e) { var k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.06], ArrowDown: [0, .06] }[e.key]; if (e.key === "+" || e.key === "=") { S.zoom(.85); return; } if (e.key === "-") { S.zoom(1.18); return; } if (k) { e.preventDefault(); az += k[0]; el = Math.max(.12, Math.min(1.2, el + k[1])); idle = 4; } });
  /* tween */
  S.tween = function (obj, to, dur, delay) { dur = reduced ? 0 : (dur == null ? .9 : dur); var from = { x: obj.position.x, y: obj.position.y, z: obj.position.z, s: obj.scale.x }; tweens = tweens.filter(function (t) { return t.obj !== obj; }); tweens.push({ obj: obj, from: from, to: to, t: -(reduced ? 0 : delay || 0), dur: dur, done: to.done }); if (!dur && !delay) step(0); };
  function step(dt) { tweens.forEach(function (t) { t.t += dt; if (t.t < 0) return; var k = t.dur ? Math.min(1, t.t / t.dur) : 1, e = EASE(k), o2 = t.obj; ["x", "y", "z"].forEach(function (a) { if (t.to[a] != null) o2.position[a] = t.from[a] + (t.to[a] - t.from[a]) * e; }); if (t.to.s != null) { var s = Math.max(.0001, t.from.s + (t.to.s - t.from.s) * e); o2.scale.set(s, s, s); } if (k >= 1) { t.finished = true; if (t.done) t.done(); } }); tweens = tweens.filter(function (t) { return !t.finished; }); }
  S.add = function (obj, x, z, yOff) { obj.userData.base = { x: x, z: z, y: ground(x, z) + (yOff || 0) }; obj.position.set(x, obj.userData.base.y, z); obj.visible = false; scene.add(obj); return obj; };
  S.show = function (obj, how, delay) { var b = obj.userData.base; obj.visible = true; var d = delay || 0; if (how === "drop") { obj.scale.set(1, 1, 1); obj.position.set(b.x, b.y + 16, b.z); S.tween(obj, { y: b.y }, 1.4, d); }
    else if (how === "drive") { obj.scale.set(1, 1, 1); obj.position.set(b.x - 14, b.y, b.z); S.tween(obj, { x: b.x }, 2, d); }
    else { obj.position.set(b.x, b.y, b.z); obj.scale.set(.0001, .0001, .0001); S.tween(obj, { s: 1 }, 1, d); } };
  S.hide = function (obj) { S.tween(obj, { s: .0001, done: function () { obj.visible = false; } }, .35); };
  S.look = function (x, y, z) { tgtW.set(x, y, z); };
  S.label = function (obj, text, kind) { var el2 = document.createElement("div"); el2.className = "lu-lab" + (kind ? " k-" + kind : ""); el2.textContent = text; host.appendChild(el2); labels.push({ obj: obj, el: el2 }); return el2; };
  var v3 = new THREE.Vector3();
  function updLabels() { var W = renderer.domElement.clientWidth, H = renderer.domElement.clientHeight; labels.forEach(function (l) { var o2 = l.obj; if (!o2.visible || o2.scale.x < .6) { l.el.style.opacity = 0; return; } var off = o2.userData.label || [0, 2, 0]; v3.set(off[0], off[1], off[2]).applyMatrix4(o2.matrixWorld).project(camera); if (v3.z > 1) { l.el.style.opacity = 0; return; } l.el.style.opacity = 1; l.el.style.transform = "translate(" + Math.round((v3.x * .5 + .5) * W) + "px," + Math.round((-v3.y * .5 + .5) * H) + "px) translate(-50%,-100%)"; }); }
  S.onFrame = function (fn) { frames.push(fn); };
  function loop(ts) { if (!run) return; requestAnimationFrame(loop); var dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; step(dt);
    if (!reduced && !drag) { if (idle > 0) idle -= dt; else az += dt * (o.spin == null ? .05 : o.spin); }
    tgt.lerp(tgtW, Math.min(1, dt * 3)); place(); frames.forEach(function (f) { f(dt, ts / 1000); }); scene.updateMatrixWorld(); updLabels(); renderer.render(scene, camera); }
  S.start = function () { if (run) return; run = true; last = performance.now(); requestAnimationFrame(loop); };
  S.stop = function () { run = false; };
  if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { en[0].isIntersecting ? S.start() : S.stop(); }, { threshold: 0 }).observe(host); else S.start();
  place(); renderer.render(scene, camera);
  S.THREE = THREE; S.scene = scene; S.camera = camera; S.renderer = renderer; S.sun = sun; S.hemi = hemi; S.earthlight = earthlight; S.setSun = setSun; S.canvas = canvas; S.host = host; S.reduced = reduced; S.ground = ground; S.size = size;
  S.expand = function (on) { o.ratio = on ? .95 : (o0.ratio || .56); o.mobileRatio = on ? 1.35 : (o0.mobileRatio || .92); size(); };
  S.setView = function (a, e, d) { if (a != null) az = a; if (e != null) el = e; if (d != null) dist = d; };
  return S;
}
