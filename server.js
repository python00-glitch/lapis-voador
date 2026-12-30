import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomInt } from 'node:crypto';
import { brotliDecompressSync } from 'node:zlib';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { Room } from './lib/room.js';
import { iceServers, cloudflare } from './lib/ice.js';

const PORT = Number(process.env.PORT || 3000);
const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), 'public');
const MAX_ROOMS = Number(process.env.MAX_ROOMS || 200);
const EMPTY_ROOM_MS = 10 * 60_000;
let ICE = iceServers(process.env);
// Cloudflare entrega senhas que vencem em 2 dias: troca a cada 12 horas. Se falhar, segue com o que já tinha.
async function renovaIce() {
  const novo = await cloudflare(process.env);
  if (novo) ICE = novo;
  setTimeout(renovaIce, novo ? 12 * 3_600_000 : 60_000).unref();
}
if (process.env.CLOUDFLARE_TURN_ID && process.env.CLOUDFLARE_TURN_TOKEN) await renovaIce();

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.mjs': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8' };
const HEADERS = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' ws: wss:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=()',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex',
};

const http = createServer(async (req, res) => {
  const end = (code, body = '', extra = {}) => res.writeHead(code, { ...HEADERS, ...extra }).end(req.method === 'HEAD' ? undefined : body);
  if (req.method !== 'GET' && req.method !== 'HEAD') return end(405);
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/saude') return end(200, 'ok');
    if (path === '/' || /^\/s\/[a-z0-9]+\/?$/.test(path)) path = '/index.html';
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT + sep)) return end(404);
    const extra = {};
    let body;
    if (path.endsWith('.wasm')) { // guardado já comprimido: 14 MB viram menos de 4
      body = await readFile(`${file}.br`);
      if (/\bbr\b/.test(req.headers['accept-encoding'] ?? '')) extra['Content-Encoding'] = 'br'; else body = brotliDecompressSync(body);
    } else body = await readFile(file);
    end(200, body, {
      ...extra,
      'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': /^\/(fonts|visao)\//.test(path) ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
  } catch { end(404, 'Não encontrado', { 'Content-Type': 'text/plain; charset=utf-8' }); }
});

const rooms = new Map();
const socks = new Map(); // id da pessoa -> socket atual
const ABC = 'abcdefghjkmnpqrstuvwxyz23456789';
const newCode = () => Array.from({ length: 12 }, () => ABC[randomInt(ABC.length)]).join('');
const put = (ws, m) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };

function createRoom() {
  const code = newCode();
  const room = new Room(code, (id, m) => put(socks.get(id), m), { onEnd: () => rooms.delete(code) });
  rooms.set(code, room);
  return room;
}

const wss = new WebSocketServer({
  server: http, path: '/ws', maxPayload: 64 * 1024,
  verifyClient: ({ origin, req }) => {
    try { return !origin || new URL(origin).host === (req.headers['x-forwarded-host'] ?? req.headers.host); } catch { return false; }
  },
});

wss.on('connection', (ws) => {
  let room = null, me = null, budget = 300, last = Date.now();
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  const hello = setTimeout(() => { if (!me) ws.close(); }, 15_000);

  ws.on('message', (raw) => {
    const now = Date.now();
    budget = Math.min(300, budget + ((now - last) / 1000) * 120); last = now;
    if (--budget < 0) return ws.close(1008);
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (m?.t === 'fechou') return ws.terminate();
    if (m?.t === 'ping') return put(ws, { t: 'pong' });
    if (me) return room.handle(me.id, m);
    if (m?.t !== 'join') return;

    if (m.create) {
      if (rooms.size >= MAX_ROOMS) return put(ws, { t: 'bye', why: 'lotado' });
      room = createRoom();
    } else room = rooms.get(String(m.code));
    if (!room) return put(ws, { t: 'bye', why: 'inexistente' });
    const r = room.join(m.profile, { id: m.id, token: m.token });
    if (r.error) return put(ws, { t: 'bye', why: r.error });
    me = r.me;
    clearTimeout(hello);
    clearTimeout(room.emptyTimer);
    const before = socks.get(me.id);
    socks.set(me.id, ws);
    before?.close();
    put(ws, { t: 'welcome', id: me.id, token: me.token, code: room.code, ice: ICE, ops: room.ops });
    room.castState();
  });

  ws.on('close', () => {
    clearTimeout(hello);
    if (!me || socks.get(me.id) !== ws) return;
    socks.delete(me.id);
    room.offline(me.id);
    if (!room.ended && !room.online.length) {
      const gone = room;
      gone.emptyTimer = setTimeout(() => { gone.destroy(); rooms.delete(gone.code); }, EMPTY_ROOM_MS);
    }
  });
});

setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false; ws.ping();
  }
}, 15_000).unref();

http.listen(PORT, () => console.log(`Lápis Voador em http://localhost:${PORT}`));
