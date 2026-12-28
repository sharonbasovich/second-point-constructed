// The Second Point stage: two rules, one timeline, drawn as towers of pieces.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export const A = '#cfd8e6', B = '#ffb52e', INK = '#050506'; // silver, gold, black

// Every number on screen comes from these functions.
export const SCENES = {
  machines: { name: 'Machines', min: 0, max: 4, match: 2, a: t => 4 + 2 * t, b: t => 4 * t, h: .34, row: 3.0,
    unit: n => n === 1 ? 'minute' : 'minutes', fmt: n => String(n), noun: n => n === 1 ? 'piece' : 'pieces',
    aName: 'Machine A', bName: 'Machine B', aRule: 'Starts with 4, then adds 2 a minute', bRule: 'Starts at 0, adds 4 a minute' },
  trays: { name: 'Trays', min: 0, max: 10, match: 5, a: t => 5 + 4 * t, b: t => 5 * t, h: .15, row: 2.2,
    unit: n => n === 1 ? 'tray' : 'trays', fmt: n => String(n), noun: n => n === 1 ? 'piece' : 'pieces',
    aName: 'Counter A', bName: 'Counter B', aRule: 'Starts with 5, then adds 4 a tray', bRule: 'Starts at 0, adds 5 a tray' },
  jars: { name: 'Savings jars', min: 1, max: 10, match: 2, a: t => 2 * t, b: t => 2 ** t, h: .085, row: 2.4, coin: true,
    unit: () => 'day', fmt: n => '$' + n.toLocaleString('en-US'), noun: () => 'dollars',
    aName: 'Jar A', bName: 'Jar B', aRule: 'Adds $2 a day', bRule: 'Doubles every day' },
};

const X = 1.62, CAP = 2300;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const rnd = s => { const v = Math.sin(s * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// a photo studio for the metal to reflect: black room, a few long softboxes
function studio() {
  const s = new THREE.Scene(); s.background = new THREE.Color('#020203');
  const box = (x, y, z, w, h, i, c = '#ffffff') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(-9, 5, 4, 2.2, 13, 8.5, '#f1f5ff'); box(9, 3, 2, 1.3, 12, 10, '#fff1dc'); box(0, 11, 0, 9, 5, 3.1); box(5, 2, -10, 7, 1.1, 9, '#dfe8ff'); box(-4, 1, 10, 9, .9, 3.2); box(0, -9, 0, 14, 14, .12);
  return s;
}
// one coin or disc: rounded edge, raised rim, slightly sunk face
function disc(R, h, seg) {
  const b = Math.min(h * .28, .06), y = h / 2, p = [[0, -y + b * .5], [R * .8, -y + b * .5], [R * .85, -y], [R - b, -y], [R, -y + b], [R, y - b], [R - b, y], [R * .85, y], [R * .8, y - b * .5], [0, y - b * .5]];
  const g = new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), seg).toNonIndexed(); g.computeVertexNormals(); const g2 = new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), seg);
  return seg > 30 ? smoothRound(g, R) : g2;
}
// smooth around the disc, crisp across the edge
function smoothRound(g) { const P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); const r = Math.hypot(v.x, v.z), nr = Math.hypot(n.x, n.z); if (r > .05 && nr > .001) { n.x = v.x / r * nr; n.z = v.z / r * nr; n.normalize(); N.setXYZ(i, n.x, n.y, n.z); } } return g; }

const Finish = {
  uniforms: { tDiffuse: { value: null }, tHud: { value: null }, hud: { value: 0 }, ca: { value: .0012 }, flash: { value: 0 },
    zoom: { value: 0 }, grain: { value: .035 }, time: { value: 0 }, fade: { value: 1 }, slice: { value: 0 } },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 v;uniform sampler2D tDiffuse,tHud;uniform float hud,ca,flash,zoom,grain,time,fade,slice;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  vec3 pick(vec2 u){return texture2D(tDiffuse,u).rgb;}
  void main(){vec2 u=v;
    if(slice>0.){float b=floor(u.y*14.);u.x+=(h(vec2(b,floor(time*24.)))-.5)*slice*step(.45,h(vec2(b*1.7,floor(time*24.)+3.)));}
    vec2 d=u-.5;vec3 c;
    if(zoom>.001){c=vec3(0.);for(int i=0;i<10;i++){float s=1.-zoom*float(i)/10.;vec2 q=.5+d*s;c+=vec3(pick(q+d*ca).r,pick(q).g,pick(q-d*ca).b);}c/=10.;}
    else c=vec3(pick(u+d*ca).r,pick(u).g,pick(u-d*ca).b);
    if(hud>.5){vec4 a=texture2D(tHud,u+d*ca),b=texture2D(tHud,u),e=texture2D(tHud,u-d*ca);c=vec3(mix(c.r,a.r,a.a),mix(c.g,b.g,b.a),mix(c.b,e.b,e.a));} // text stays sharp through the blur
    c*=1.-.42*smoothstep(.35,.95,length(d*vec2(1.05,1.)));
    c=c*(1.+flash*3.2)+flash*.05;c+=(h(v*917.+fract(time)*31.)-.5)*grain;
    gl_FragColor=vec4(c*fade,1.);}`,
};

export class Stage {
  constructor(canvas, { ratio = 1, hud = null, keep = false } = {}) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: keep });
    r.setPixelRatio(ratio); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05;
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color().setRGB(.0021, .0021, .0024); s.fog = new THREE.FogExp2(s.background, .03);
    const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(studio(), .015).texture; s.environmentIntensity = 1;
    this.camera = new THREE.PerspectiveCamera(34, 16 / 9, .1, 900);
    const key = new THREE.DirectionalLight('#fff6e8', .9); key.position.set(-5, 9, 7); s.add(key);
    const rim = new THREE.DirectionalLight('#ffffff', .8); rim.position.set(6, 5, -9); s.add(rim);

    this.world = new THREE.Group(); s.add(this.world);
    this.mirror = new THREE.Group(); this.mirror.scale.y = -1; s.add(this.mirror);
    this.sets = {};
    for (const [k, c] of Object.entries(SCENES)) {
      const hi = disc(c.coin ? .8 : .92, c.h * .93, 44), lo = disc(c.coin ? .8 : .92, c.h * .93, 24);
      const mk = (col, front) => {
        const geo = front ? hi : lo, m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: col === B ? '#ffbe52' : '#dfe4ea', emissive: col === B ? '#ff9a1f' : '#8fa2c0', emissiveIntensity: front ? .03 : .01,
          roughness: front ? .24 : .32, metalness: 1, envMapIntensity: front ? 1.25 : .7 }), CAP);
        m.count = 0; m.frustumCulled = false; const q = new THREE.InstancedMesh(geo, m.material, CAP); q.instanceMatrix = m.instanceMatrix; q.count = 0; q.frustumCulled = false;
        this.world.add(m); this.mirror.add(q); return [m, q];
      };
      this.sets[k] = { A: mk(A, true), B: mk(B, true), ga: mk(A, false), gb: mk(B, false) };
    }
    // glass jars: black glass drawn additively, so only the reflections show
    this.jars = [-1, 1].map(sx => { const pr = [[0, 0], [1.0, 0], [1.1, .08], [1.12, .3], [1.12, 2.1], [1.06, 2.32], [.98, 2.42], [.98, 2.56], [1.04, 2.6], [1.04, 2.66], [.95, 2.66]].map(q => new THREE.Vector2(...q));
      const m = new THREE.Mesh(new THREE.LatheGeometry(pr, 72), new THREE.MeshPhysicalMaterial({ color: '#000000', roughness: .03, metalness: 0, ior: 1.65, specularIntensity: 1, envMapIntensity: 1.5, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      m.material.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.6);outgoingLight=min(outgoingLight,vec3(1.1))*.8+vec3(.62,.68,.75)*rim*.55;\n#include <opaque_fragment>'); };
      m.renderOrder = 4; m.position.x = sx * X; s.add(m); return m; });
    // floor: dark glass over the mirrored towers, with a faint time grid
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
      uniforms: this.floorU = { off: { value: 0 }, row: { value: 3 }, pulse: { value: 0 } },
      vertexShader: 'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: `varying vec3 p;uniform float off,row,pulse;void main(){float z=(p.z-off)/row;float g=abs(fract(z-.5)-.5)*row;float w=fwidth(p.z)*1.2;
        float l=(1.-smoothstep(0.,w+.012,g))*step(abs(p.x),3.4);float r=length(p.xz);
        vec3 c=vec3(.0021,.0021,.0024)+vec3(.0125,.0122,.012)*exp(-pow(r*.085,2.))+vec3(.5)*l*.13*exp(-r*.075);
        c+=vec3(1.)*exp(-pow((r-pulse*16.)*1.1,2.))*step(.001,pulse)*(1.-pulse)*1.6;
        gl_FragColor=vec4(c,mix(.7,1.,smoothstep(3.,20.,r))*(1.-smoothstep(26.,62.,r)));}` }));
    fl.rotation.x = -Math.PI / 2; fl.position.y = .001; fl.renderOrder = 1; s.add(fl);
    const wc = document.createElement('canvas'); wc.width = wc.height = 256; const wx = wc.getContext('2d'), wg = wx.createRadialGradient(128, 128, 0, 128, 128, 128); [[0, .5], [.3, .26], [.6, .08], [1, 0]].forEach(([o, a]) => wg.addColorStop(o, `rgba(255,248,238,${a})`)); wx.fillStyle = wg; wx.fillRect(0, 0, 256, 256);
    this.wall = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(wc), blending: THREE.AdditiveBlending, depthWrite: false, opacity: .085, fog: false, depthTest: false })); this.wall.renderOrder = -1; s.add(this.wall);
    // light trails joining the tops
    this.trails = [A, B].map(col => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(260 * 6), 3));
      const ix = []; for (let i = 0; i < 259; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.5), side: THREE.DoubleSide, fog: true })); m.frustumCulled = false; s.add(m); return m; });
    // sparks
    this.events = []; const n = this.nS = 2400, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.sparks = new THREE.Points(g, new THREE.PointsMaterial({ size: .07, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: true })); this.sparks.frustumCulled = false; s.add(this.sparks);
    const dn = 700, dg = new THREE.BufferGeometry(), dp = new Float32Array(dn * 3); for (let i = 0; i < dn; i++) { dp[i * 3] = (rnd(i) - .5) * 46; dp[i * 3 + 1] = rnd(i + .3) * 26; dp[i * 3 + 2] = (rnd(i + .7) - .5) * 60 - 8; }
    dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); this.dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: .045, color: '#8f96b8', transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending })); s.add(this.dust);
    this.extra = new THREE.Group(); s.add(this.extra);

    this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 }));
    this.composer.addPass(new RenderPass(s, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), .16, .55, 1.05); this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.finish = new ShaderPass(Finish); this.composer.addPass(this.finish);
    if (hud) { this.hudTex = new THREE.CanvasTexture(hud); this.hudTex.colorSpace = THREE.NoColorSpace; this.hudTex.premultiplyAlpha = false; this.finish.uniforms.tHud.value = this.hudTex; this.finish.uniforms.hud.value = 1; }
    this.m4 = new THREE.Matrix4();
    this.state = { scene: 'machines', t: 2, va: null, vb: null, flow: 0, spread: 1, trails: 1, ghosts: 1, showA: 1, showB: 1 };
    this.cam = { yaw: .5, pitch: .16, dist: 14, x: 0, y: 1.6, z: 0, fov: 34, roll: 0, shake: 0 };
  }
  size(w, h) { this.w = w; this.hh = h; this.renderer.setSize(w, h, false); this.composer.setPixelRatio(this.renderer.getPixelRatio()); this.composer.setSize(w, h); this.camera.aspect = w / h; }
  heights(st = this.state) { const c = SCENES[st.scene]; return [(st.va ?? c.a(st.t)) * c.h, (st.vb ?? c.b(st.t)) * c.h]; }

  tower(mesh, start, x, z, v, h, flow, time, seed) {
    const [m, q] = mesh, M = this.m4, e = M.elements, n = Math.floor(v + 1e-4); let k = start;
    const put = (y, tw, dx = 0, dz = 0) => { if (k >= CAP) return; const c = Math.cos(tw), s = Math.sin(tw); M.identity(); e[0] = c; e[2] = -s; e[8] = s; e[10] = c; e[12] = x + dx; e[13] = y; e[14] = z + dz; m.setMatrixAt(k++, M); };
    for (let i = 0; i < n; i++) put((i + .5) * h, (rnd(i + seed) - .5) * .05);
    if (flow > .02) for (let i = n; i < n + 9; i++) { const u = i + 1 - v, y = (i + .5) * h + Math.pow(Math.max(0, u), 1.25) * (.9 + h) * (1 + (1 - flow) * 7); put(y, u * .5 * (rnd(i + seed) - .5) * 3, (rnd(i * 3 + seed) - .5) * .1 * u, (rnd(i * 5 + seed) - .5) * .1 * u); }
    m.count = k; q.count = Math.min(k, 420); m.instanceMatrix.needsUpdate = true; return k;
  }
  render(time) {
    const st = this.state, c = SCENES[st.scene], t = st.t, x = X * st.spread, va = st.va ?? c.a(t), vb = st.vb ?? c.b(t);
    for (const [k, S] of Object.entries(this.sets)) for (const p of Object.values(S)) for (const m of p) { m.visible = k === st.scene; if (k !== st.scene) m.count = 0; }
    const S = this.sets[st.scene];
    this.tower(S.A, 0, -x, 0, st.showA ? va : 0, c.h, st.showA ? st.flow : 0, time, 1); this.tower(S.B, 0, x, 0, st.showB ? vb : 0, c.h, st.showB ? st.flow : 0, time, 7);
    let ka = 0, kb = 0; S.ga[0].count = S.ga[1].count = S.gb[0].count = S.gb[1].count = 0;
    if (st.ghosts) for (let i = Math.ceil(t) - 1; i >= c.min; i--) { const z = -(t - i) * c.row; ka = this.tower(S.ga, ka, -x, z, c.a(i), c.h, 0, time, i); kb = this.tower(S.gb, kb, x, z, c.b(i), c.h, 0, time, i + 40); }
    this.floorU.row.value = c.row; this.floorU.off.value = -((t % 1) * c.row);
    const ha = va * c.h, hb = vb * c.h;
    [[c.a, -x, ha], [c.b, x, hb]].forEach(([f, px, h], j) => { const m = this.trails[j], p = m.geometry.attributes.position, N = 130, on = st.trails && t > c.min + 1.15; m.visible = !!on; if (!on) return;
      const w = Math.min(1, (t - c.min - 1.15) * 2) * (.032 + .004 * Math.max(ha, hb)); for (let i = 0; i < N; i++) { const u = c.min + (t - c.min) * i / (N - 1), y = f(u) * c.h + .06, z = -(t - u) * c.row; p.setXYZ(i * 2, px - w, y, z); p.setXYZ(i * 2 + 1, px + w, y, z); } p.needsUpdate = true; m.geometry.setDrawRange(0, (N - 1) * 6); });
    const jar = st.scene === 'jars' ? (st.jar ?? 1) : 0; this.jars.forEach((m, j) => { m.visible = jar > .01 && !(j ? st.showB === 0 : st.showA === 0); m.position.set((j ? 1 : -1) * x, (1 - jar) * 3, 0); m.material.envMapIntensity = 1.5 * jar; });
    // sparks are a pure function of time, so a film renders the same way every time
    const P = this.sparks.geometry.attributes.position, C = this.sparks.geometry.attributes.color, col = new THREE.Color(); let k = 0;
    for (const e of this.events) { const age = time - e.time; if (age < 0 || age > 1.1) continue; col.set(e.color); const n = e.n ?? 14, f = Math.pow(1 - age / 1.1, 2) * 2.2;
      for (let i = 0; i < n && k < this.nS; i++, k++) { const q = e.seed * 91 + i, an = rnd(q) * 6.283, sp = (1.2 + rnd(q + .2) * 4) * (e.power ?? 1), up = (rnd(q + .4) * 3.4 + .4) * (e.power ?? 1), dr = 1 - Math.exp(-age * 2.4);
        P.setXYZ(k, e.x + Math.cos(an) * (.85 + sp * dr * .8), Math.max(.03, e.y + up * dr - 2.6 * age * age), e.z + Math.sin(an) * (.85 + sp * dr * .8)); C.setXYZ(k, col.r * f, col.g * f, col.b * f); } }
    this.sparks.geometry.setDrawRange(0, k); P.needsUpdate = C.needsUpdate = true;
    this.dust.rotation.y = time * .015; this.dust.position.y = Math.sin(time * .3) * .3 + (this.cam.y > 14 ? this.cam.y - 10 : 0);
    const v = this.cam, sh = v.shake, cp = Math.cos(v.pitch), cam = this.camera; cam.fov = v.fov;
    cam.position.set(v.x + Math.sin(v.yaw) * cp * v.dist, Math.max(.12, v.y + Math.sin(v.pitch) * v.dist), v.z + Math.cos(v.yaw) * cp * v.dist);
    cam.lookAt(v.x, v.y, v.z); cam.rotateZ(v.roll); if (sh) { cam.position.x += Math.sin(time * 91) * sh; cam.position.y += Math.sin(time * 77 + 1) * sh; } const W = this.w, Hh = this.hh; if (v.oy) cam.setViewOffset(W, Hh, 0, v.oy * Hh, W, Hh); else cam.clearViewOffset(); cam.updateProjectionMatrix();
    const bk = 26 + v.dist * .5; this.wall.position.set(v.x - Math.sin(v.yaw) * bk, Math.max(v.y, 2) + 2, v.z - Math.cos(v.yaw) * bk); this.wall.scale.setScalar(34 + v.dist * 1.1);
    this.scene.fog.density = v.fog ?? .034 / (1 + v.dist * .03);
    this.finish.uniforms.time.value = time; if (this.hudTex) this.hudTex.needsUpdate = true;
    this.composer.render();
  }
}
export { THREE, clamp, rnd };
