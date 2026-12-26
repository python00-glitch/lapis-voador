// Regras da sala: quem está, de quem é a vez, o que foi desenhado.
// Não conhece WebSocket: recebe `send(id, mensagem)` de fora.
import { randomBytes } from 'node:crypto';

export const MAX_PEOPLE = 4;
export const TOOLS = ['giz', 'caneta', 'arcoiris', 'borracha'];
export const STICKERS = ['estrela', 'coracao', 'coroa', 'bigode', 'oculos', 'folha', 'festa', 'raio'];
// Fantasias: uma de cada tipo por pessoa.
export const COSTUMES = {
  espelho: ['olhao', 'bocao', 'narigao', 'cabecao', 'cabecinha', 'redemoinho'],
  rosto: ['coelho', 'onca', 'unicornio', 'palhaco', 'pirata', 'vovo', 'capivara', 'astronauta', 'dragao', 'estrela', 'arcoiris'],
  corpo: ['heroi', 'esqueleto', 'asas', 'smoking', 'musculoso', 'dino'],
};
export const ANIMALS = ['capivara', 'onca', 'sapo', 'arara', 'tatu', 'preguica'];
export const COLORS = ['#ffc52e', '#f2647a', '#2fb5a8', '#8a5cf0', '#ff7a2f', '#4c9bf5', '#8ccf3f', '#ffffff'];
const MAX_POINTS = 120_000;
const OFFLINE_SKIP_MS = 5_000;
const OFFLINE_REMOVE_MS = 120_000;

const uid = (n = 9) => randomBytes(n).toString('base64url');
const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const round = (v) => Math.round(v * 1e4) / 1e4;

export function cleanProfile(p = {}) {
  const name = String(p?.name ?? '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 14);
  return {
    name: name || 'Alguém',
    color: COLORS.includes(p?.color) ? p.color : COLORS[0],
    animal: ANIMALS.includes(p?.animal) ? p.animal : ANIMALS[0],
  };
}

function cleanPoints(pts, max = 256) {
  if (!Array.isArray(pts) || !pts.length || pts.length > max || pts.length % 2) return null;
  return pts.every((v) => num(v, -1, 2)) ? pts.map(round) : null;
}

export class Room {
  constructor(code, send, { onEnd = () => {} } = {}) {
    Object.assign(this, { code, send, onEnd });
    this.people = [];
    this.hostId = null;
    this.locked = false;
    this.mode = 'vez';
    this.turnSeconds = 45;
    this.paused = false;
    this.holder = null;
    this.left = this.turnSeconds * 1000; // tempo restante quando o relógio está parado
    this.endsAt = null; // preenchido quando o relógio está andando
    this.timer = null;
    this.ops = [];
    this.points = 0;
    this.removed = new Set();
    this.ended = false;
  }

  get online() { return this.people.filter((p) => p.online); }
  find(id) { return this.people.find((p) => p.id === id); }

  // ---------- entrar e sair ----------
  join(profile, { id, token } = {}) {
    if (token && this.removed.has(token)) return { error: 'removido' };
    const old = this.find(id);
    if (old && token && old.token === token) {
      clearTimeout(old.gone); clearTimeout(old.skip);
      old.online = true;
      Object.assign(old, cleanProfile(profile));
      this.cast({ t: 'reset', id: old.id }, old.id);
      this.syncTurn();
      return { me: old };
    }
    if (this.locked) return { error: 'trancada' };
    if (this.people.length >= MAX_PEOPLE) return { error: 'cheia' };
    const me = { id: uid(), token: uid(18), online: true, mic: true, cam: true, muted: false, fantasia: {}, ...cleanProfile(profile) };
    this.people.push(me);
    this.hostId ??= me.id;
    this.syncTurn();
    return { me };
  }

  offline(id) {
    const p = this.find(id);
    if (!p || !p.online) return;
    p.online = false;
    // Queda rápida (troca de app, wi-fi) não tira a vez de ninguém.
    p.skip = setTimeout(() => this.syncTurn(), OFFLINE_SKIP_MS);
    p.gone = setTimeout(() => { if (this.online.length) this.leave(id); }, OFFLINE_REMOVE_MS);
    p.skip.unref?.(); p.gone.unref?.();
    this.castState();
  }

  leave(id) {
    const i = this.people.findIndex((p) => p.id === id);
    if (i < 0) return;
    const [p] = this.people.splice(i, 1);
    clearTimeout(p.skip); clearTimeout(p.gone);
    if (this.hostId === id) this.hostId = (this.online[0] ?? this.people[0])?.id ?? null;
    this.cast({ t: 'reset', id });
    this.ops = this.ops.filter((o) => o.em !== id); // o desenho mora na janela de quem saiu
    this.points = this.ops.reduce((n, o) => n + (o.pts?.length ?? 2), 0);
    if (this.holder === id) this.holder = this.after(i - 1);
    this.syncTurn(this.holder);
  }

  // ---------- a vez ----------
  after(i) {
    const n = this.people.length;
    for (let k = 1; k <= n; k++) {
      const p = this.people[(((i + k) % n) + n) % n];
      if (p.online) return p.id;
    }
    return null;
  }

  give(id) {
    this.holder = id;
    this.stopClock();
    this.left = this.turnSeconds * 1000;
    this.syncTurn();
  }

  pass() { this.give(this.after(this.people.findIndex((p) => p.id === this.holder))); }

  stopClock() {
    clearTimeout(this.timer);
    if (this.endsAt !== null) this.left = Math.max(0, this.endsAt - Date.now());
    this.timer = this.endsAt = null;
  }

  // Deixa a vez e o relógio coerentes com quem está na sala, e avisa todos.
  syncTurn(newHolder) {
    if (this.ended) return;
    this.stopClock();
    if (newHolder || !this.find(this.holder)?.online) {
      this.holder = newHolder ?? this.after(this.people.findIndex((p) => p.id === this.holder));
      this.left = this.turnSeconds * 1000;
    }
    const running = this.mode === 'vez' && !this.paused && this.online.length > 1;
    if (this.online.length < 2) this.left = this.turnSeconds * 1000;
    if (running) {
      this.endsAt = Date.now() + this.left;
      this.timer = setTimeout(() => this.pass(), this.left);
      this.timer.unref?.();
    }
    this.castState();
  }

  canDraw(id) {
    return !this.ended && !this.paused && !!this.find(id)?.online && (this.mode === 'livre' || this.holder === id);
  }

  // ---------- mensagens ----------
  state() {
    return {
      t: 'state', host: this.hostId, locked: this.locked, mode: this.mode, turnSeconds: this.turnSeconds,
      paused: this.paused, holder: this.holder, running: this.endsAt !== null,
      left: this.endsAt !== null ? Math.max(0, this.endsAt - Date.now()) : this.left,
      people: this.people.map(({ id, name, color, animal, mic, cam, muted, online, fantasia }) =>
        ({ id, name, color, animal, mic, cam, muted, online, fantasia })),
    };
  }
  cast(msg, except) { for (const p of this.online) if (p.id !== except) this.send(p.id, msg); }
  castState() { this.cast(this.state()); }

  handle(id, m) {
    const me = this.find(id);
    if (!me || this.ended || !m || typeof m !== 'object') return;
    switch (m.t) {
      case 'signal': {
        const to = this.find(m.to);
        if (to?.online && to.id !== id) this.send(to.id, { t: 'signal', from: id, data: m.data });
        return;
      }
      case 'media':
        me.mic = !!m.mic; me.cam = !!m.cam;
        return this.castState();
      case 'pass':
        if (this.mode === 'vez' && this.holder === id && !this.paused && this.online.length > 1) this.pass();
        return;
      case 'fantasia': return this.dress(id, m);
      case 'leave': return this.leave(id);
      case 'begin': case 'pts': case 'sticker': case 'undo': return this.draw(id, m);
      case 'admin': if (id === this.hostId) this.admin(m); return;
    }
  }

  // Cada um se fantasia quando quiser; quem está com o lápis também fantasia os outros.
  dress(id, m) {
    const p = this.find(m.para);
    if (!p || !Object.hasOwn(COSTUMES, m.tipo) || (m.para !== id && !this.canDraw(id))) return;
    if (m.qual !== null && !COSTUMES[m.tipo].includes(m.qual)) return;
    p.fantasia = { ...p.fantasia, [m.tipo]: m.qual };
    this.castState();
  }

  draw(id, m) {
    if (typeof m.id !== 'string' && m.t !== 'undo') return;
    if (!this.canDraw(id)) {
      // Pontos atrasados de um traço já aceito são só descartados.
      if (m.t === 'begin' || m.t === 'sticker') this.send(id, { t: 'reject', id: m.id });
      return;
    }
    if (m.t === 'undo') {
      const i = this.ops.findLastIndex((o) => o.by === id);
      if (i < 0) return;
      // A borracha apaga a folha e a cabeça ao mesmo tempo: desfazer leva as duas partes.
      const par = this.ops[i].id.split('~')[0];
      for (const op of this.ops.filter((o) => o.by === id && o.id.split('~')[0] === par)) {
        this.ops.splice(this.ops.indexOf(op), 1);
        this.points -= op.pts?.length ?? 2;
        this.cast({ t: 'undo', id: op.id });
      }
      return;
    }
    if (m.id.length > 40) return;
    const reject = (why) => this.send(id, { t: 'reject', id: m.id, why });
    if (this.points > MAX_POINTS) return m.t === 'pts' ? undefined : reject('cheia');
    if (m.t === 'pts') {
      const op = this.ops.find((o) => o.id === m.id && o.by === id);
      const pts = cleanPoints(m.pts);
      if (!op?.pts || !pts) return;
      op.pts.push(...pts); this.points += pts.length;
      return this.cast({ t: 'pts', id: op.id, pts }, id);
    }
    if (this.ops.some((o) => o.id === m.id)) return;
    if (!this.find(m.em)) return reject();
    const lugar = { em: m.em, cab: !!m.cab }; // janela de quem, e se gruda na cabeça
    let op;
    if (m.t === 'begin') {
      const pts = cleanPoints(m.pts);
      if (!pts || !TOOLS.includes(m.tool) || !/^#[0-9a-f]{6}$/.test(m.color) || !num(m.size, 0.002, 0.12)) return reject();
      op = { id: m.id, by: id, ...lugar, tool: m.tool, color: m.color, size: m.size, pts };
    } else {
      if (!STICKERS.includes(m.kind) || !num(m.x, -1, 2) || !num(m.y, -1, 2) || !num(m.size, 0.02, 1) || !num(m.rot, -4, 4)) return reject();
      op = { id: m.id, by: id, ...lugar, kind: m.kind, x: round(m.x), y: round(m.y), size: m.size, rot: round(m.rot) };
    }
    this.ops.push(op); this.points += op.pts?.length ?? 2;
    this.cast({ t: 'op', op }, id);
  }

  admin(m) {
    const target = this.find(m.id);
    switch (m.do) {
      case 'time':
        if (!num(m.value, 10, 300)) return;
        this.turnSeconds = Math.round(m.value);
        return this.give(this.holder);
      case 'mode':
        if (m.value !== 'vez' && m.value !== 'livre') return;
        this.mode = m.value;
        return this.give(this.holder);
      case 'pause': this.stopClock(); this.paused = !!m.value; return this.syncTurn();
      case 'pass': if (this.mode === 'vez') this.pass(); return;
      case 'give': if (target?.online && this.mode === 'vez') this.give(target.id); return;
      case 'mute': if (target) { target.muted = !!m.value; this.castState(); } return;
      case 'lock': this.locked = !!m.value; return this.castState();
      case 'clear': this.ops = []; this.points = 0; return this.cast({ t: 'clear' });
      case 'remove':
        if (!target || target.id === this.hostId) return;
        this.removed.add(target.token);
        this.locked = true; // o link já vazou para quem não devia
        this.send(target.id, { t: 'bye', why: 'removido' });
        return this.leave(target.id);
      case 'end': return this.end();
    }
  }

  end() {
    this.stopClock();
    this.cast({ t: 'bye', why: 'fim' });
    this.destroy();
    this.onEnd();
  }
  destroy() {
    this.stopClock();
    this.ended = true;
    for (const p of this.people) { clearTimeout(p.skip); clearTimeout(p.gone); }
  }
}
