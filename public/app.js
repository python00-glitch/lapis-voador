import { ANIMALS, STICKERS, ICON, PENCIL, animal, sticker, foliage } from './art.js';
import { Board } from './draw.js';
import { Mesh, getMedia } from './rtc.js';
import { sound, unlock } from './sound.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, html) => { const e = Object.assign(document.createElement(tag), props); if (html !== undefined) e.innerHTML = html; return e; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const store = (s, k, v) => { try { if (v === undefined) return JSON.parse(s.getItem(k)); s.setItem(k, JSON.stringify(v)); } catch { return null; } };

const PROFILE_COLORS = [['#ffc52e', 'Amarelo'], ['#f2647a', 'Rosa'], ['#2fb5a8', 'Turquesa'], ['#8a5cf0', 'Roxo'], ['#ff7a2f', 'Laranja'], ['#4c9bf5', 'Azul'], ['#8ccf3f', 'Verde'], ['#ffffff', 'Branco']];
const INK = [['#ffffff', 'Branco'], ['#ffc52e', 'Amarelo'], ['#ff7a2f', 'Laranja'], ['#f2415f', 'Vermelho'], ['#ff9ecb', 'Rosa'], ['#8a5cf0', 'Roxo'], ['#3f8ff0', 'Azul'], ['#3fae52', 'Verde'], ['#2a1238', 'Preto']];
const SIZES = [[0.012, 'Fino', 8], [0.026, 'Médio', 14], [0.055, 'Grosso', 22]];

function show(name) {
  for (const t of ['inicio', 'preparo', 'sala', 'fim']) $(t).hidden = t !== name;
  document.body.dataset.tela = name;
}
let recadoT;
function toast(text) {
  $('recado').textContent = text; $('recado').classList.add('mostra');
  clearTimeout(recadoT); recadoT = setTimeout(() => $('recado').classList.remove('mostra'), 4500);
}

// Os olhos dos bichos seguem o dedo.
addEventListener('pointermove', (e) => {
  for (const p of document.querySelectorAll('main:not([hidden]) .pupila')) {
    const r = p.getBoundingClientRect(), a = Math.atan2(e.clientY - r.y, e.clientX - r.x);
    p.style.transform = `translate(${Math.cos(a) * 2.6}px, ${Math.sin(a) * 2.6}px)`;
  }
}, { passive: true });

// ---------------- início: o céu é uma folha ----------------
const sky = new Board($('ceu'), 10, 10);
function startLanding() {
  $('floresta').innerHTML = foliage('fundo') +
    [['tatu', 9], ['capivara', 30], ['arara', 52], ['onca', 73], ['sapo', 92]].map(([k, x], i) => `<div class="espia" style="left:${x}%;bottom:${[30, 22, 44, 32, 18][i]}%;animation-delay:${0.15 + i * 0.09}s">${animal(k)}</div>`).join('') + foliage('frente');
  const pen = $('lapisao');
  pen.innerHTML = PENCIL;
  const fit = () => { const d = Math.min(devicePixelRatio, 2); sky.resize(innerWidth * d, innerHeight * d); };
  fit(); addEventListener('resize', () => { if (!$('inicio').hidden) fit(); });

  const place = (x, y, r = 32) => { pen.style.transform = `translate(${x}px, ${y - pen.offsetHeight / 2}px) rotate(${-r}deg)`; };
  let tint = 0, id = null, n = 0;
  const colors = ['#ffc52e', '#ffffff', '#8a5cf0', '#2fb5a8', '#ff7a2f'];
  const size = () => clamp(16 / Math.min(innerWidth, innerHeight), 0.012, 0.04);
  const start = (x, y) => {
    const color = colors[tint++ % colors.length];
    pen.style.setProperty('--tinta', color);
    if (sky.ops.length > 40) { sky.ops.splice(0, 10); sky.redraw(); }
    id = `c${n++}`; sky.add({ id, tool: 'giz', color, size: size(), pts: [x / innerWidth, y / innerHeight] });
  };
  const move = (x, y) => sky.extend(id, [x / innerWidth, y / innerHeight]);

  // Abertura: o lápis entra voando e deixa um laço no céu.
  const wide = innerWidth > innerHeight;
  const path = (t) => wide
    ? [innerWidth * (0.98 - 0.36 * t + 0.09 * Math.sin(t * 9)), innerHeight * (0.12 + 0.3 * t + 0.13 * Math.cos(t * 9))]
    : [innerWidth * (0.95 - 0.5 * t + 0.13 * Math.sin(t * 8)), innerHeight * (0.6 + 0.03 * t + 0.035 * Math.cos(t * 8))];
  let intro = true; // o lápis obedece à abertura até alguém pegar nele; o laço sempre termina
  const steps = 90;
  start(...path(0));
  const loop = id;
  const trace = ([x, y]) => sky.extend(loop, [x / innerWidth, y / innerHeight]);
  if (calm) { for (let i = 1; i <= steps; i++) trace(path(i / steps)); place(...path(1)); intro = false; } else {
    let i = 0;
    (function frame() {
      for (let k = 0; k < 2 && i <= steps; k++) { const p = path(i++ / steps); trace(p); if (intro) place(...p); }
      if (i <= steps) requestAnimationFrame(frame); else intro = false;
    })();
  }
  const c = $('ceu');
  $('inicio').addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' ? !e.buttons : !e.movementX && !e.movementY) return;
    intro = false; place(e.clientX, e.clientY);
  });
  let down = false;
  c.addEventListener('pointerdown', (e) => { intro = false; down = true; c.setPointerCapture(e.pointerId); start(e.clientX, e.clientY); place(e.clientX, e.clientY); });
  c.addEventListener('pointermove', (e) => { if (down) for (const p of e.getCoalescedEvents?.() ?? [e]) move(p.clientX, p.clientY); });
  for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, () => { down = false; });
}

// ---------------- preparo ----------------
const saved = store(localStorage, 'perfil') ?? {};
const profile = {
  name: saved.name ?? '',
  animal: ANIMALS[saved.animal] ? saved.animal : Object.keys(ANIMALS)[Math.floor(Math.random() * 6)],
  color: PROFILE_COLORS.some(([c]) => c === saved.color) ? saved.color : PROFILE_COLORS[Math.floor(Math.random() * 7)][0],
};
let code = location.pathname.match(/^\/s\/([a-z0-9]+)/)?.[1] ?? null;
let media = null, mediaAsk = null;
const my = { mic: true, cam: true };

const PROBLEM = {
  inseguro: 'A câmera só funciona em endereço seguro (https). Dá para entrar e desenhar assim mesmo.',
  negado: 'A câmera está bloqueada. Libere no navegador, ou entre só com seu bicho.',
  semNada: 'Nenhuma câmera encontrada. Você aparece como seu bicho.',
  semMic: 'Sem microfone: os outros não vão ouvir você.', semCam: 'Sem câmera: você aparece como seu bicho.',
};

function pickers() {
  const sync = () => {
    $('previaBicho').innerHTML = animal(profile.animal);
    $('preparo').style.setProperty('--tinta', profile.color);
    for (const b of $('bichos').children) b.setAttribute('aria-pressed', b.value === profile.animal);
    for (const b of $('coresPerfil').children) b.setAttribute('aria-pressed', b.value === profile.color);
  };
  for (const [k, a] of Object.entries(ANIMALS)) {
    const b = el('button', { type: 'button', value: k, ariaLabel: a.label, onclick: () => { profile.animal = k; sync(); } }, animal(k));
    $('bichos').append(b);
  }
  for (const [c, label] of PROFILE_COLORS) {
    const b = el('button', { type: 'button', value: c, className: 'cor', ariaLabel: label, onclick: () => { profile.color = c; sync(); } });
    b.style.setProperty('--c', c); $('coresPerfil').append(b);
  }
  $('nome').value = profile.name;
  sync();
}

async function prepare() {
  show('preparo');
  $('entrar').textContent = code ? 'Entrar na sala' : 'Criar sala';
  mediaAsk = getMedia();
  const { stream, problem } = await mediaAsk;
  media = stream;
  $('avisoMidia').textContent = problem ? PROBLEM[problem] : '';
  if (stream?.getVideoTracks().length) { $('previa').srcObject = stream; $('previa').classList.add('viva'); }
}

$('criar').onclick = () => { unlock(); prepare(); };
$('ficha').onsubmit = async (e) => {
  e.preventDefault();
  unlock();
  profile.name = $('nome').value.trim();
  store(localStorage, 'perfil', profile);
  $('entrar').disabled = true;
  await mediaAsk;
  $('previa').srcObject = null;
  connect();
};

// ---------------- conexão ----------------
let ws, me = null, state = null, over = false, tries = 0, invited = false, turnEnds = 0;
const send = (m) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
const mesh = new Mesh({
  send: (to, data) => send({ t: 'signal', to, data }),
  onStream: (id, stream) => { streams.set(id, stream); attach(id); },
});
const streams = new Map();
const board = new Board($('folha'));

function connect() {
  const key = (c) => `sala:${c}`;
  const seat = code ? store(sessionStorage, key(code)) : null;
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  const mine = ws;
  ws.onopen = () => send({ t: 'join', create: !code, code, profile, ...seat });
  ws.onmessage = ({ data }) => {
    if (mine !== ws) return;
    const m = JSON.parse(data);
    if (m.t === 'welcome') {
      code = m.code; me = m.id; tries = 0;
      store(sessionStorage, key(code), { id: m.id, token: m.token });
      history.replaceState(null, '', `/s/${code}`);
      mesh.closeAll(); mesh.stream = media; mesh.ice = m.ice;
      board.set(m.ops); live = null;
      streams.set(me, media); state = null;
      show('sala');
      pushMedia();
    } else handle(m);
  };
  ws.onclose = () => {
    if (over || mine !== ws) return;
    if (!me && tries > 2) { $('entrar').disabled = false; return toast('Sem conexão com a sala. Confira a internet e tente de novo.'); }
    if (me) { state && (state.offline = true); renderTurn(); }
    setTimeout(() => { if (!over) connect(); }, Math.min(8000, 600 * 2 ** tries++));
  };
}
setInterval(() => send({ t: 'ping' }), 20_000);
addEventListener('online', () => { if (me && !over && ws?.readyState === 3) connect(); });

const BYE = {
  inexistente: 'Esta sala não existe mais. Peça um link novo.', cheia: 'A sala já tem quatro pessoas.',
  trancada: 'A sala está trancada. Peça ao adulto para abrir.', removido: 'Você saiu desta sala.', lotado: 'Muitas salas abertas agora. Tente daqui a pouco.',
};
function handle(m) {
  switch (m.t) {
    case 'state': return onState(m);
    case 'signal': return mesh.signal(m.from, m.data);
    case 'reset': mesh.close(m.id); streams.delete(m.id); return attach(m.id);
    case 'op': return board.add(m.op);
    case 'pts': return board.extend(m.id, m.pts);
    case 'undo': return board.remove(m.id);
    case 'clear': live = null; return board.clear();
    case 'reject':
      if (live?.id === m.id) live = null;
      board.remove(m.id);
      if (m.why === 'cheia') toast('A folha encheu. Peça ao adulto para limpar.');
      return;
    case 'bye':
      if (m.why === 'fim' || me) return finish(m.why);
      over = true; ws.close();
      toast(BYE[m.why] ?? BYE.inexistente);
      setTimeout(() => { location.href = '/'; }, 3500);
  }
}

function onState(s) {
  const first = !state, before = state;
  state = s;
  turnEnds = performance.now() + s.left;
  // Quem acabou de chegar chama todos que já estavam.
  if (first) for (const p of s.people) if (p.id !== me && p.online) mesh.open(p.id, true);
  for (const id of [...streams.keys()]) if (!s.people.some((p) => p.id === id)) { streams.delete(id); mesh.close(id); }
  applyMedia();
  renderPeople();
  if (live && !canDraw()) endStroke();
  if (before && before.holder !== s.holder && s.mode === 'vez') { sound.fly(); if (s.holder === me && s.people.length > 1) sound.mine(); }
  renderTurn(before);
  if ($('painel').open) renderPanel();
  if (first && s.host === me && s.people.length === 1 && !invited) { invited = true; openPanel(true); }
}

// ---------------- pessoas ----------------
const self = () => state?.people.find((p) => p.id === me);
const tiles = new Map();
function renderPeople() {
  const box = $('janelas'), tags = $('etiquetas');
  box.dataset.n = state.people.length;
  for (const [id, t] of tiles) if (!state.people.some((p) => p.id === id)) { t.box.remove(); t.tag.remove(); tiles.delete(id); }
  for (const p of state.people) {
    let t = tiles.get(p.id);
    if (!t) {
      t = { box: el('div', { className: 'janela' }, '<div class="bicho"></div><video playsinline autoplay></video>'), tag: el('div', { className: 'etiqueta' }) };
      t.video = t.box.querySelector('video');
      t.video.addEventListener('playing', () => refreshVideo(p.id));
      if (p.id === me) t.video.muted = true;
      box.append(t.box); tags.append(t.tag); tiles.set(p.id, t);
      attach(p.id);
    }
    t.box.style.setProperty('--c', p.color);
    t.box.classList.toggle('fora', !p.online);
    if (t.animal !== p.animal) t.box.querySelector('.bicho').innerHTML = animal(t.animal = p.animal);
    t.tag.innerHTML = p.mic && !p.muted ? '' : ICON.micOff;
    t.tag.append(p.id === me ? `${p.name} (você)` : p.name);
    if (p.id !== me) t.video.muted = p.muted;
    refreshVideo(p.id);
  }
  placeTags();
}
function refreshVideo(id) {
  const t = tiles.get(id), p = state?.people.find((x) => x.id === id);
  if (!t || !p) return;
  const live = streams.get(id)?.getVideoTracks().some((v) => v.readyState === 'live');
  t.box.classList.toggle('semvideo', !(p.cam && live && t.video.videoWidth));
}
function attach(id) {
  const t = tiles.get(id);
  if (!t) return;
  const s = streams.get(id) ?? null;
  if (t.video.srcObject !== s) t.video.srcObject = s;
  if (s) t.video.play().catch(() => addEventListener('pointerdown', () => t.video.play().catch(() => {}), { once: true }));
  refreshVideo(id);
}
function placeTags() {
  for (const { box, tag } of tiles.values()) {
    tag.style.left = `${box.offsetLeft + 8}px`;
    tag.style.top = `${box.offsetTop + box.offsetHeight - tag.offsetHeight - 8}px`;
  }
}

function applyMedia() {
  const p = self();
  for (const t of media?.getAudioTracks() ?? []) t.enabled = my.mic && !p?.muted;
  for (const t of media?.getVideoTracks() ?? []) t.enabled = my.cam;
  const mic = my.mic && !p?.muted;
  $('mic').innerHTML = mic ? ICON.mic : ICON.micOff; $('mic').ariaLabel = mic ? 'Desligar microfone' : 'Ligar microfone';
  $('cam').innerHTML = my.cam ? ICON.cam : ICON.camOff; $('cam').ariaLabel = my.cam ? 'Desligar câmera' : 'Ligar câmera';
  $('mic').classList.toggle('desligado', !mic); $('cam').classList.toggle('desligado', !my.cam);
}
function pushMedia() {
  applyMedia();
  send({ t: 'media', mic: my.mic && !!media?.getAudioTracks().length, cam: my.cam && !!media?.getVideoTracks().length });
}
$('mic').onclick = () => { if (self()?.muted) return toast('O adulto da sala desligou seu microfone.'); my.mic = !my.mic; pushMedia(); };
$('cam').onclick = () => { my.cam = !my.cam; pushMedia(); };

// ---------------- a vez ----------------
const canDraw = () => !!state && !state.offline && !state.paused && (state.mode === 'livre' || state.holder === me);
let flyFrom = null, flight = null, lastTick = 0;

function renderTurn() {
  if (!state) return;
  const online = state.people.filter((p) => p.online);
  const holder = state.people.find((p) => p.id === state.holder);
  const alone = online.length < 2, free = state.mode === 'livre', mine = state.holder === me;
  const can = canDraw();
  document.documentElement.style.setProperty('--dono', free ? '#fff' : holder?.color ?? '#fff');
  $('faixaBicho').innerHTML = animal((free || !holder ? self() : holder)?.animal);
  $('convidar').hidden = !(alone && state.host === me) || !!state.offline;
  $('faixa').dataset.texto = state.offline ? 'Reconectando…' : state.paused ? 'Pausa! Lápis descansando.' : alone ? 'Só você por aqui. Pode ir treinando!'
    : free ? 'Todo mundo desenha!' : mine ? 'É a sua vez!' : `${holder?.name ?? 'Alguém'} está com o lápis`;
  $('folha').classList.toggle('pode', can);
  $('palco').classList.toggle('minha', can && !free && !alone);
  $('estojo').classList.toggle('esperando', !can);
  $('passar').hidden = free || alone;
  if (!can) {
    const i = state.people.findIndex((p) => p.id === state.holder);
    const line = state.people.slice(i + 1).concat(state.people.slice(0, Math.max(i, 0))).filter((p) => p.online);
    const pos = line.findIndex((p) => p.id === me);
    const text = state.offline ? 'Já voltamos.' : state.paused ? 'O adulto pausou o desenho.' : pos === 0 ? 'Você é o próximo!' : `Falta${pos > 1 ? 'm' : ''} ${pos} para a sua vez.`;
    $('espera').innerHTML = `<div class="bicho">${animal(self()?.animal)}</div>`;
    $('espera').append(text);
  }

  const vez = $('vez'), tile = tiles.get(state.holder)?.box;
  vez.hidden = free || !tile;
  if (vez.hidden) { flyFrom = null; return tickTurn(); }
  $('lapisVez').innerHTML = PENCIL;
  vez.style.setProperty('--tinta', holder.color);
  const x = tile.offsetLeft + tile.offsetWidth - vez.offsetWidth - 8, y = tile.offsetTop + 8;
  vez.style.transform = `translate(${x}px, ${y}px)`;
  if (flyFrom && flyFrom.id !== state.holder && !calm) {
    const { x: a, y: b } = flyFrom, lift = $('palco').offsetHeight * 0.22;
    const frames = Array.from({ length: 13 }, (_, i) => {
      const t = i / 12, arc = Math.sin(t * Math.PI);
      return { transform: `translate(${a + (x - a) * t - arc * lift * 0.6}px, ${b + (y - b) * t - arc * lift * 0.35}px) rotate(${t * 360}deg) scale(${1 + arc * 0.9})` };
    });
    flight?.cancel();
    flight = vez.animate(frames, { duration: 850, easing: 'cubic-bezier(.45,.05,.35,1)' });
  }
  flyFrom = { id: state.holder, x, y };
  tickTurn();
}

function tickTurn() {
  if (!state) return;
  const left = state.running ? Math.max(0, turnEnds - performance.now()) : state.left;
  const soon = state.running && left < 10_000;
  $('anel').style.strokeDashoffset = state.people.length < 2 ? 0 : 100 - (left / (state.turnSeconds * 1000)) * 100;
  $('vez').classList.toggle('acabando', soon && !calm);
  $('faixa').classList.toggle('acabando', soon && state.holder === me);
  const text = soon && state.holder === me ? 'Termina seu desenho!' : $('faixa').dataset.texto;
  if ($('faixaTexto').textContent !== text) $('faixaTexto').textContent = text;
  const s = Math.ceil(left / 1000);
  if (state.running && s <= 5 && s > 0 && s !== lastTick && state.holder === me) sound.tick();
  lastTick = s;
}
setInterval(tickTurn, 200);
addEventListener('resize', () => { if (state && !$('sala').hidden) { flyFrom = null; placeTags(); renderTurn(); } });

// ---------------- desenhar ----------------
const pen = { tool: 'giz', color: INK[1][0], size: 1, sticker: 'estrela' };
let live = null, pointer = null, serial = 0;
const newId = () => `${me}.${Date.now().toString(36)}${serial++}`;
const at = (e) => {
  const r = $('folha').getBoundingClientRect();
  const n = (v) => Math.round(clamp(v, -0.05, 1.05) * 1e4) / 1e4; // mesma precisão do servidor
  return [n((e.clientX - r.x) / r.width), n((e.clientY - r.y) / r.height)];
};

function flush() {
  if (!live) return;
  while (live.wait.length) send({ t: 'pts', id: live.id, pts: live.wait.splice(0, 200) });
}
function endStroke() { flush(); live = null; pointer = null; $('fantasma').hidden = true; }
setInterval(flush, 40);

const ghostSize = () => [0.14, 0.22, 0.34][pen.size];
function ghost([x, y]) {
  Object.assign($('fantasma').style, { left: `${x * 100}%`, top: `${y * 100}%`, width: `${ghostSize() * 112}%`, height: `${ghostSize() * 112}%` });
}
const sheet = $('folha');
sheet.addEventListener('pointerdown', (e) => {
  if (pointer !== null || e.button) return;
  if (!canDraw()) return;
  e.preventDefault();
  pointer = e.pointerId; sheet.setPointerCapture(pointer);
  const p = at(e);
  if (pen.tool === 'adesivo') {
    $('fantasma').innerHTML = sticker(pen.sticker); $('fantasma').hidden = false; ghost(p);
    return;
  }
  const op = { id: newId(), by: me, tool: pen.tool, color: pen.color, size: SIZES[pen.size][0], pts: p };
  live = { id: op.id, last: p, wait: [] };
  send({ t: 'begin', ...op });
  board.add({ ...op, pts: [...p] });
});
sheet.addEventListener('pointermove', (e) => {
  if (e.pointerId !== pointer) return;
  if (pen.tool === 'adesivo') return ghost(at(e));
  if (!live) return;
  const all = e.getCoalescedEvents?.() ?? [];
  const add = [];
  for (const c of all.length ? all : [e]) {
    const p = at(c);
    if (Math.hypot(p[0] - live.last[0], p[1] - live.last[1]) < 0.003) continue;
    add.push(...p); live.last = p;
  }
  if (add.length) { live.wait.push(...add); board.extend(live.id, add); }
});
sheet.addEventListener('pointerup', (e) => {
  if (e.pointerId !== pointer) return;
  if (pen.tool === 'adesivo' && !$('fantasma').hidden && canDraw()) {
    const [x, y] = at(e).map((v) => clamp(v, 0, 1));
    const op = { id: newId(), by: me, kind: pen.sticker, x, y, size: ghostSize(), rot: 0 };
    send({ t: 'sticker', ...op }); board.add(op); sound.pop();
  }
  endStroke();
});
sheet.addEventListener('pointercancel', (e) => { if (e.pointerId === pointer) endStroke(); });

function buildCase() {
  const press = (box, on) => { for (const b of box.children) b.setAttribute('aria-pressed', on(b)); };
  const sync = () => {
    $('estojo').style.setProperty('--tinta', pen.color);
    press($('pinceis'), (b) => b.value === pen.tool); press($('cores'), (b) => b.value === pen.color);
    press($('tamanhos'), (b) => +b.value === pen.size); press($('adesivos'), (b) => b.value === pen.sticker);
    $('adesivos').hidden = pen.tool !== 'adesivo'; $('cores').hidden = pen.tool === 'adesivo';
    $('cores').style.opacity = ['borracha', 'arcoiris'].includes(pen.tool) ? 0.35 : 1;
  };
  const add = (box, value, label, html, pick, className = 'botao') => {
    const b = el('button', { type: 'button', value, className, ariaLabel: label, title: label, onclick: () => { pick(); sync(); } }, html);
    $(box).append(b); return b;
  };
  for (const [k, label] of [['giz', 'Giz de cera'], ['caneta', 'Canetinha'], ['arcoiris', 'Arco-íris'], ['borracha', 'Borracha']]) add('pinceis', k, label, ICON[k], () => { pen.tool = k; });
  add('pinceis', 'adesivo', 'Adesivos', sticker('estrela'), () => { pen.tool = 'adesivo'; });
  for (const [c, label] of INK) add('cores', c, label, '', () => { pen.color = c; if (!['giz', 'caneta'].includes(pen.tool)) pen.tool = 'giz'; }, 'cor').style.setProperty('--c', c);
  for (const [k, [label]] of Object.entries(STICKERS)) add('adesivos', k, label, sticker(k), () => { pen.sticker = k; });
  SIZES.forEach(([, label, px], i) => add('tamanhos', i, label, `<i style="width:${px}px;height:${px}px"></i>`, () => { pen.size = i; }));
  $('desfazer').innerHTML = ICON.undo; $('desfazer').onclick = () => { endStroke(); send({ t: 'undo' }); };
  $('passar').innerHTML = `${ICON.pass}Passar`; $('passar').onclick = () => { endStroke(); send({ t: 'pass' }); };
  $('adulto').innerHTML = ICON.lock;
  sync();
}

// ---------------- espaço do adulto ----------------
let holdT;
const holdOn = (e) => {
  if (e.type === 'keydown' && (e.repeat || ![' ', 'Enter'].includes(e.key))) return;
  e.preventDefault();
  clearTimeout(holdT);
  $('adulto').classList.add('segurando');
  holdT = setTimeout(() => { holdOff(); openPanel(); }, 2000);
};
const holdOff = () => { clearTimeout(holdT); $('adulto').classList.remove('segurando'); };
for (const t of ['pointerdown', 'keydown']) $('adulto').addEventListener(t, holdOn);
for (const t of ['pointerup', 'pointerleave', 'pointercancel', 'keyup', 'blur']) $('adulto').addEventListener(t, holdOff);
$('adulto').addEventListener('contextmenu', (e) => e.preventDefault());
$('convidar').onclick = () => openPanel(true);

let onlyInvite = false;
function openPanel(invite = false) { onlyInvite = invite; renderPanel(); if (!$('painel').open) $('painel').showModal(); }
const admin = (what, value, id) => send({ t: 'admin', do: what, value, id });

async function shareLink() {
  const url = `${location.origin}/s/${code}`;
  if (window.LapisAndroid) return LapisAndroid.share(`Vem desenhar com a gente! ${url}`);
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ title: 'Lápis Voador', text: 'Vem desenhar com a gente!', url }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); toast('Link copiado. Mande para quem vai desenhar.'); $('painel').close(); } catch { $('painel').querySelector('.link input')?.select(); toast('Copie o link selecionado.'); }
}

function renderPanel() {
  const d = $('painel'), host = state.host === me;
  const focus = document.activeElement?.dataset?.k;
  d.replaceChildren(el('h2', { id: 'painelTitulo', textContent: onlyInvite ? 'Chame a turma' : 'Espaço do adulto' }));
  const section = (title) => { const s = el('section'); if (title) s.append(el('h3', { textContent: title })); d.append(s); return s; };
  const row = (s, ...kids) => { const r = el('div', { className: 'opcoes' }); r.append(...kids); s.append(r); };
  const btn = (text, fn, { on, className = 'opcao', disabled = false, k = text } = {}) => {
    const b = el('button', { type: 'button', className, textContent: text, disabled, onclick: fn });
    b.dataset.k = k; if (on !== undefined) b.setAttribute('aria-pressed', on); return b;
  };

  if (host) {
    const s = section(onlyInvite ? '' : 'Convite');
    const free = 4 - state.people.length;
    s.append(el('p', { textContent: free ? `${free > 1 ? `Cabem mais ${free} pessoas` : 'Cabe mais 1 pessoa'}. Só entra quem tiver este link.` : 'A sala está completa.' }));
    const wrap = el('div', { className: 'link' }), input = el('input', { readOnly: true, value: `${location.origin}/s/${code}`, ariaLabel: 'Link da sala' });
    input.onfocus = () => input.select();
    wrap.append(input, btn('Enviar', shareLink, { className: 'papel' })); s.append(wrap);
  }
  if (host && !onlyInvite) {
    let s = section('Como desenhar');
    row(s, btn('Um de cada vez', () => admin('mode', 'vez'), { on: state.mode === 'vez' }), btn('Todos juntos', () => admin('mode', 'livre'), { on: state.mode === 'livre' }));
    if (state.mode === 'vez') {
      s = section('Tempo de cada vez');
      row(s, ...[[20, '20 s'], [45, '45 s'], [60, '1 min'], [120, '2 min']].map(([v, t]) => btn(t, () => admin('time', v), { on: state.turnSeconds === v })));
    }
    s = section('Quem está na sala');
    for (const p of state.people) {
      const r = el('div', { className: 'pessoa' }, `<div class="rosto">${animal(p.animal)}</div>`);
      r.style.setProperty('--c', p.color);
      r.append(el('b', { textContent: p.name + (p.online ? '' : ' (sem conexão)') }));
      if (state.mode === 'vez') r.append(btn('Dar o lápis', () => admin('give', null, p.id), { disabled: !p.online || state.holder === p.id, k: `g${p.id}` }));
      r.append(btn(p.muted ? 'Silenciado' : 'Silenciar', () => admin('mute', !p.muted, p.id), { on: p.muted, k: `m${p.id}` }));
      if (p.id !== me) r.append(btn('Remover', () => admin('remove', null, p.id), { k: `r${p.id}` }));
      s.append(r);
    }
    s = section('Folha e sala');
    row(s, btn(state.paused ? 'Continuar desenho' : 'Pausar desenho', () => admin('pause', !state.paused), { k: 'pausa' }),
      btn('Limpar a folha', () => { admin('clear'); toast('Folha limpa.'); }),
      btn(state.locked ? 'Sala trancada' : 'Trancar sala', () => admin('lock', !state.locked), { on: state.locked, k: 'tranca' }));
  }
  const s = section();
  row(s, btn(onlyInvite ? 'Fechar' : 'Voltar ao desenho', () => d.close(), { className: 'papel claro' }));
  if (!onlyInvite) {
    row(s, btn('Sair da chamada', () => { send({ t: 'leave' }); finish('sai'); }),
      ...(host ? [btn('Encerrar para todos', () => admin('end'), { className: 'papel perigo' })] : []));
  }
  if (focus) d.querySelector(`[data-k="${CSS.escape(focus)}"]`)?.focus();
}

// ---------------- fim: os bichos vestem o desenho ----------------
async function compose() {
  const c = el('canvas', { width: 1200, height: 1200 }), g = c.getContext('2d');
  g.fillStyle = '#0b3d34'; g.fillRect(0, 0, 1200, 1200);
  const people = state.people, n = people.length, gap = 12;
  const half = (1200 - gap) / 2, far = half + gap;
  const spots = n === 1 ? [[0, 0, 1200, 1200]] : n === 2 ? [[0, 0, 1200, half], [0, far, 1200, half]]
    : n === 3 ? [[0, 0, 1200, half], [0, far, half, half], [far, far, half, half]]
      : [[0, 0, half, half], [far, 0, half, half], [0, far, half, half], [far, far, half, half]];
  for (let i = 0; i < n; i++) {
    const [x, y, w, h] = spots[i], s = h * 0.68;
    g.fillStyle = people[i].color; g.beginPath(); g.roundRect(x, y, w, h, 36); g.fill();
    const img = new Image(400, 400);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(animal(people[i].animal).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" '))}`;
    try { await img.decode(); g.drawImage(img, x + (w - s) / 2, y + (h - s) / 2, s, s); } catch { /* segue sem o bicho */ }
  }
  g.drawImage(board.canvas, 0, 0);
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}
async function finish(why) {
  if (over) return;
  over = true; ws?.close(); mesh.closeAll();
  for (const t of media?.getTracks() ?? []) t.stop();
  try { sessionStorage.removeItem(`sala:${code}`); } catch { /* tudo bem */ }
  if ($('painel').open) $('painel').close();
  const drew = board.ops.length > 0 && !!state;
  $('fimTitulo').textContent = why === 'fim' ? 'Fim da chamada!' : 'Você saiu da chamada';
  $('fimTexto').textContent = drew ? 'O desenho ficou pronto. No lugar dos rostos entraram os bichos de vocês.' : BYE[why] && why !== 'removido' ? BYE[why] : 'A folha ficou em branco desta vez.';
  $('salvar').hidden = document.querySelector('.final figure').hidden = !drew;
  const back = why === 'sai';
  $('voltar').textContent = back ? 'Voltar para a sala' : 'Criar outra sala';
  $('voltar').onclick = () => { location.href = back ? `/s/${code}` : '/'; };
  show('fim');
  if (!drew) return;
  const blob = await compose();
  $('obra').src = URL.createObjectURL(blob);
  $('salvar').onclick = async () => {
    if (window.LapisAndroid) { // app Android: a imagem vai para a galeria
      const reader = new FileReader();
      reader.onload = () => LapisAndroid.saveImage(reader.result.split(',')[1]);
      return reader.readAsDataURL(blob);
    }
    const file = new File([blob], 'lapis-voador.png', { type: 'image/png' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    el('a', { href: $('obra').src, download: file.name }).click();
  };
}

// Tela acesa durante a chamada.
const awake = async () => { try { if (!document.hidden && me && !over) await navigator.wakeLock?.request('screen'); } catch { /* opcional */ } };
document.addEventListener('visibilitychange', awake);
sheet.addEventListener('pointerdown', awake, { once: true });

pickers(); buildCase();
if (code) prepare(); else startLanding();
