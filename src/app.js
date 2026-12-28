import { Stage, SCENES, clamp } from './stage.js';
import { Flat } from './flat.js';
import './lesson.js';
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const box = $('stage'), cv = $('c'), sl = $('t');
let S = null; try { S = new Stage(cv, { ratio: Math.min(devicePixelRatio || 1, 1.75) }); } catch (e) { cv.hidden = true; }
let F = null; if (!S) try { F = new Flat(cv); } catch (e) { /* numbers and slider still work */ }
let key = 'machines', t = 2, want = 2, held = false, yaw = .5, yawV = 0, spin = false, lastX = 0, jar = 0, flow = 0, prev = performance.now(), touched = false, na = 8, nb = 8, view = null;

// how to frame two towers of any height, on any screen
export function frame(H, asp) {
  const thin = asp < 1, u = clamp((H - 9) / 50), e = u * u * (3 - 2 * u), L = (a, b) => a + (b - a) * e, fit = Math.max(3.3 / (.3057 * Math.max(asp, .42)), 10.4, H * 3.3);
  return { oy: thin ? .15 : .1, pitch: L(.13, -.53), dist: L(Math.min(fit, 46), thin ? 40 : 31), y: L(Math.min(H, 14) * .5, thin ? 23 : 18.5), fov: L(34, 76), z: -Math.min(2.4, H * .28) * (1 - e) };
}
function labels() {
  const c = SCENES[key], n = Math.floor(t + .02), a = c.a(n), b = c.b(n); // the numbers always belong to the time shown
  $('na').textContent = c.fmt(a); $('nb').textContent = c.fmt(b);
  $('when').textContent = key === 'jars' ? 'Day ' + n : n + ' ' + c.unit(n);
  sl.style.setProperty('--p', (sl.value - c.min) / (c.max - c.min) * 100 + '%');
  sl.setAttribute('aria-valuetext', ((m) => `${key === 'jars' ? 'Day ' + m : m + ' ' + c.unit(m)}: ${c.aName} ${c.fmt(c.a(m))}, ${c.bName} ${c.fmt(c.b(m))}`)(Math.round(want)));
  [...$('ticks').children].forEach((el, i) => el.classList.toggle('on', i + c.min === n));
}
function setup(k) {
  key = k; const c = SCENES[k]; sl.min = c.min; sl.max = c.max; want = c.match; t = c.min; sl.value = want; if (S) S.events.length = 0; na = c.a(t); nb = c.b(t);
  $('ticks').innerHTML = Array.from({ length: c.max - c.min + 1 }, (_, i) => `<i>${i + c.min}</i>`).join('');
  $('ta').innerHTML = `${c.aName}<br>${c.aRule}`; $('tb').innerHTML = `${c.bName}<br>${c.bRule}`;
  for (const b of $('scenes').children) b.setAttribute('aria-pressed', String(b.dataset.s === k)); labels();
}
$('scenes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setup(b.dataset.s); });
sl.addEventListener('input', () => { want = +sl.value; touched = true; });
sl.addEventListener('pointerdown', () => held = true); addEventListener('pointerup', () => { if (held) { held = false; want = Math.round(want); } });
sl.addEventListener('keydown', e => { const c = SCENES[key], d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; let n = d ? Math.round(want) + d : e.key === 'Home' ? c.min : e.key === 'End' ? c.max : null; if (n === null) return; e.preventDefault(); want = clamp(n, c.min, c.max); sl.value = want; labels(); });
cv.addEventListener('pointerdown', e => { spin = true; lastX = e.clientX; cv.setPointerCapture(e.pointerId); cv.classList.add('held'); touched = true; });
cv.addEventListener('pointermove', e => { if (!spin) return; const d = (e.clientX - lastX) / box.clientWidth; lastX = e.clientX; yaw -= d * 4.4; yawV = -d * 4.4 * 60; });
const drop = () => { spin = false; cv.classList.remove('held'); }; cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);

function size() { (S || F)?.size(box.clientWidth, box.clientHeight); }
addEventListener('resize', size); size(); setup('machines');
let seen = true; new IntersectionObserver(e => seen = e[0].isIntersecting).observe(box);
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(.05, (now - prev) / 1000); prev = now; if (!seen) return;
  const c = SCENES[key], old = t, sp = calm ? 1 : 1 - Math.exp(-dt * (held ? 9 : 5)); { const d = want - t, step = Math.sign(d) * Math.min(Math.abs(d), Math.max(Math.abs(d) * sp, dt * (calm ? 99 : .85))); t += step; } if (!held && +sl.value !== want) { const v = +sl.value + (want - sl.value) * sp; sl.value = Math.abs(want - v) < .003 ? want : v; }
  flow += ((Math.abs(t - old) / Math.max(dt, .001) > .12 && t > old ? 1 : 0) - flow) * (1 - Math.exp(-dt * 7)); if (t !== old || t === want) labels();
  if (!spin) { yaw += yawV * dt; yawV *= Math.exp(-dt * 2.6); }
  if (!S) { F?.draw(key, t); return; } const time = now / 1000, X = 1.62;
  const a = Math.floor(c.a(t) + 1e-4), b = Math.floor(c.b(t) + 1e-4);
  if (!calm) { if (a > na) S.events.push({ time, x: -X, y: a * c.h, z: 0, color: '#dfe7f2', seed: a, n: 10 }); if (b > nb) S.events.push({ time, x: X, y: b * c.h, z: 0, color: '#ffb84a', seed: b + 500, n: Math.min(40, 8 + (b - nb) * 2) }); }
  na = a; nb = b; while (S.events.length > 60) S.events.shift();
  jar += ((key === 'jars' ? 1 : 0) - jar) * (calm ? 1 : 1 - Math.exp(-dt * 5));
  const H = Math.max(c.a(t) * c.h, c.b(t) * c.h, key === 'jars' ? 2.8 : 2.2), f = frame(H, S.camera.aspect); if (!view || calm) view = { ...f }; for (const k in f) view[k] += (f[k] - view[k]) * (1 - Math.exp(-dt * 4));
  Object.assign(S.state, { scene: key, t, flow, jar }); Object.assign(S.cam, view, { yaw: yaw + (calm || touched ? 0 : Math.sin(time * .35) * .22) }); if (!window.__skip) S.render(time);
}
requestAnimationFrame(tick);
