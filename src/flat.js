// Stands in when a browser can't draw 3D: the same towers and the same numbers, drawn flat.
import { SCENES, clamp } from './stage.js';

const METAL = {
  a: ['#3b424d', '#f4f7fb', '#a9b3c2', '#4a5260', '#dfe6ef'], // silver: edge, shine, body, shade, top face
  b: ['#5a3204', '#ffe0a0', '#e09a1e', '#6d3f07', '#ffc95e'], // gold
};

export class Flat {
  constructor(old) {
    this.canvas = old.cloneNode(); this.canvas.hidden = false; this.canvas.style.cursor = 'default';
    this.g = this.canvas.getContext('2d'); if (!this.g) throw new Error('no canvas');
    old.replaceWith(this.canvas); this.last = '';
  }
  size(w, h) {
    const r = Math.min(devicePixelRatio || 1, 2);
    this.w = w; this.h = h; this.canvas.width = w * r; this.canvas.height = h * r; this.g.setTransform(r, 0, 0, r, 0, 0); this.last = '';
  }
  // one scale for both towers, zooming out as the taller one grows
  layout(key, t) {
    const { w, h } = this, c = SCENES[key], thin = w <= 640, a = c.a(t), b = c.b(t);
    const floor = thin ? h - 292 : h * .8, room = floor - (thin ? 128 : 96), near = room * (key === 'jars' ? .19 : .4) / c.a(c.match), u = Math.min(near, room * .94 / Math.max(a, b, 1));
    const zoom = (u / near) ** .26, r = clamp(w * .056, 38, 78) * zoom;
    return { c, a, b, u, r, zoom, floor, gap: r * 1.5 + 10 * zoom };
  }
  tower(x, n, m, L) {
    const { g } = this, { u, r, floor } = L, ry = r * .24, H = n * u;
    if (H < .5) { g.strokeStyle = m[2] + '88'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, floor, r, ry, 0, 0, 7); g.stroke(); return; }
    const side = g.createLinearGradient(x - r, 0, x + r, 0); [[0, 0], [.2, 2], [.34, 1], [.5, 2], [.82, 3], [1, 0]].forEach(([p, i]) => side.addColorStop(p, m[i]));
    g.fillStyle = side; g.beginPath(); g.moveTo(x - r, floor - H); g.lineTo(x - r, floor); g.ellipse(x, floor, r, ry, 0, Math.PI, 0, true); g.lineTo(x + r, floor - H); g.closePath(); g.fill();
    const every = Math.max(1, Math.ceil(3.2 / u)); // when pieces get too thin to see, mark every few
    g.lineWidth = Math.min(1.6, u * every * .3);
    for (let i = every; i < n - .001; i += every) {
      g.strokeStyle = '#0009'; g.beginPath(); g.ellipse(x, floor - i * u, r, ry, 0, 0, Math.PI); g.stroke();
      g.strokeStyle = '#ffffff30'; g.beginPath(); g.ellipse(x, floor - i * u + g.lineWidth, r, ry, 0, .5, Math.PI - .5); g.stroke();
    }
    const top = g.createLinearGradient(x - r, floor - H - ry, x + r, floor - H + ry); top.addColorStop(0, m[2]); top.addColorStop(.45, m[4]); top.addColorStop(1, m[2]);
    g.fillStyle = top; g.beginPath(); g.ellipse(x, floor - H, r, ry, 0, 0, 7); g.fill();
    g.strokeStyle = '#ffffff55'; g.lineWidth = 1; g.stroke();
  }
  jar(x, L) {
    const { g } = this, { r, zoom, floor } = L, R = r * 1.28, H = 132 * zoom, ry = R * .24, neck = R * .8;
    g.strokeStyle = '#dfeaff66'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(x, floor, R, ry, 0, 0, Math.PI); g.moveTo(x - R, floor); g.lineTo(x - R, floor - H * .8); g.quadraticCurveTo(x - R, floor - H * .92, x - neck, floor - H);
    g.moveTo(x + R, floor); g.lineTo(x + R, floor - H * .8); g.quadraticCurveTo(x + R, floor - H * .92, x + neck, floor - H); g.stroke();
    g.beginPath(); g.ellipse(x, floor - H, neck, neck * .24, 0, 0, 7); g.stroke();
    g.strokeStyle = '#ffffff40'; g.lineWidth = 3 * zoom; g.beginPath(); g.moveTo(x - R * .86, floor - H * .12); g.lineTo(x - R * .86, floor - H * .74); g.stroke();
  }
  draw(key, t) {
    const now = key + t + this.w + this.h; if (now === this.last) return; this.last = now;
    const { g, w, h } = this, L = this.layout(key, t), { floor, gap, u, a, b, r } = L, xa = w / 2 - gap, xb = w / 2 + gap;
    g.clearRect(0, 0, w, h);
    const glow = (x, y, R, c) => { const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, c); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); };
    glow(xa, floor - a * u * .5, Math.max(r * 4, a * u), '#9fb4d61c'); glow(xb, floor - b * u * .5, Math.max(r * 4, b * u * .9), '#ffab2e2a');
    const both = () => { this.tower(xa, a, METAL.a, L); this.tower(xb, b, METAL.b, L); if (key === 'jars') { this.jar(xa, L); this.jar(xb, L); } };
    g.save(); g.beginPath(); g.rect(0, floor, w, h - floor); g.clip(); g.translate(0, floor * 2 + r * .3); g.scale(1, -1); g.globalAlpha = .16; both(); g.restore();
    const fade = g.createLinearGradient(0, floor, 0, floor + 130); fade.addColorStop(0, '#05050600'); fade.addColorStop(1, '#050506'); g.fillStyle = fade; g.fillRect(0, floor, w, h - floor);
    both();
  }
}
