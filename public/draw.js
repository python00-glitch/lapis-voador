// Folha de desenho. Coordenadas de 0 a 1, iguais em qualquer tela.
import { STICKERS } from './art.js';

const waxCache = new Map();
function wax(ctx, color) {
  const key = color;
  if (!waxCache.has(key)) {
    const c = document.createElement('canvas');
    c.width = c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = color; g.fillRect(0, 0, 160, 160);
    g.globalCompositeOperation = 'destination-out';
    let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 1500; i++) {
      g.globalAlpha = 0.5 + rnd() * 0.5;
      g.fillRect(rnd() * 160, rnd() * 160, 1 + rnd() * 5, 0.8 + rnd() * 1.6);
    }
    waxCache.set(key, ctx.createPattern(c, 'repeat'));
  }
  return waxCache.get(key);
}

const paths = {};
function stamp(ctx, kind, x, y, size, rot) {
  const layers = (paths[kind] ??= STICKERS[kind][1].map(([c, d]) => [c, new Path2D(d)]));
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(size / 100, size / 100);
  ctx.lineJoin = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = '#fff';
  ctx.stroke(layers[0][1]);
  for (const [c, p] of layers) { ctx.fillStyle = c; ctx.fill(p); }
  ctx.restore();
}

export class Board {
  // `area` é onde o quadro de 0 a 1 cai dentro do canvas; sem ela, ocupa tudo.
  constructor(canvas, w = 1200, h = w, area) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ops = [];
    this.resize(w, h, area);
  }
  resize(w, h, area = { x: 0, y: 0, w, h }) { this.canvas.width = w; this.canvas.height = h; this.area = area; this.redraw(); }
  set(ops) { this.ops = ops.map((o) => ({ ...o })); this.redraw(); }
  clear() { this.set([]); }
  add(op) { this.ops.push(op); this.paint(op); }
  extend(id, pts) {
    const op = this.ops.find((o) => o.id === id);
    if (!op) return;
    const from = op.pts.length;
    op.pts.push(...pts);
    this.paint(op, from);
  }
  remove(id) {
    const i = this.ops.findIndex((o) => o.id === id);
    if (i >= 0) { this.ops.splice(i, 1); this.redraw(); }
  }
  redraw() { this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); for (const o of this.ops) this.paint(o); }

  paint(op, from = 0) {
    const { ctx, area: { x: ox, y: oy, w, h } } = this, unit = Math.min(w, h);
    if (op.kind) return stamp(ctx, op.kind, ox + op.x * w, oy + op.y * h, op.size * unit, op.rot);
    const P = op.pts, n = P.length / 2;
    const X = (i) => ox + P[i * 2] * w, Y = (i) => oy + P[i * 2 + 1] * h;
    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = op.size * unit * (op.tool === 'borracha' ? 2.2 : 1);
    if (op.tool === 'borracha') ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = op.tool === 'giz' ? wax(ctx, op.color) : op.color;
    const rainbow = op.tool === 'arcoiris';
    const hue = (i) => { if (rainbow) ctx.strokeStyle = `hsl(${(i * 7) % 360} 92% 60%)`; };
    if (n === 1) { hue(0); ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(0) + 0.1, Y(0)); ctx.stroke(); }
    for (let i = Math.max(1, from / 2); i < n; i++) {
      hue(i);
      ctx.beginPath();
      // Curva pelos pontos médios: o resultado não depende de como os pontos foram agrupados na rede.
      const mx = (X(i - 1) + X(i)) / 2, my = (Y(i - 1) + Y(i)) / 2;
      if (i > 1) {
        ctx.moveTo((X(i - 2) + X(i - 1)) / 2, (Y(i - 2) + Y(i - 1)) / 2);
        ctx.quadraticCurveTo(X(i - 1), Y(i - 1), mx, my);
      } else { ctx.moveTo(X(0), Y(0)); ctx.lineTo(mx, my); }
      ctx.stroke();
    }
    ctx.restore();
  }
}
