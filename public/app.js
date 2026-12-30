import { ANIMALS, STICKERS, ICON, PENCIL, animal, sticker, foliage } from './art.js';
import { Board } from './draw.js';
import { Mesh, getMedia } from './rtc.js';
import { Rastro, BICHO, PALPITE, poseBoa } from './rosto.js';
import { Espelho } from './espelho.js';
import { TIPOS, roupa, miniatura } from './fantasias.js';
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
  unlock(); telaCheia(true);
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
  onPose: (id, p) => { const t = tiles.get(id); if (t && poseBoa(p)) t.pose = p; },
});
const streams = new Map();
if (new URLSearchParams(location.search).has('turn')) mesh.testaTurn((ok) => ok && toast('TURN funcionando! O vídeo está passando por ele.'));

// O desenho de cada um mora na janela onde foi feito: numa folha parada ou preso à cabeça.
const ops = new Map();
const boardOf = (op) => tiles.get(op?.em)?.[op.cab ? 'topo' : 'folha'];
const desenho = {
  set(all) { ops.clear(); for (const o of all) ops.set(o.id, o); for (const id of tiles.keys()) this.fill(id); },
  fill(id) { const mine = [...ops.values()].filter((o) => o.em === id), t = tiles.get(id); t.folha.set(mine.filter((o) => !o.cab)); t.topo.set(mine.filter((o) => o.cab)); },
  add(op) { ops.set(op.id, op); boardOf(op)?.add(op); },
  extend(id, pts) { const op = ops.get(id), b = boardOf(op); if (b) b.extend(id, pts); else op?.pts.push(...pts); },
  remove(id) { const op = ops.get(id); ops.delete(id); boardOf(op)?.remove(id); },
};

// Celular: some com as barras do navegador ou do Android durante a chamada.
function telaCheia(on) {
  if (window.LapisAndroid) return LapisAndroid.telaCheia?.(on);
  if (!on) return document.fullscreenElement && document.exitFullscreen().catch(() => {});
  if (matchMedia('(pointer: coarse)').matches) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
}

// Trava para crianças: dentro da sala, arrastar da borda ou tocar em voltar não tira ninguém do jogo.
// No app Android é a fixação de tela do sistema (ele pede um OK): some com as notificações, o início e os outros apps.
// No navegador só dá para segurar o voltar e refazer a tela cheia.
const App = window.LapisAndroid, naSala = () => !!me && !over;
const IOS = /iPhone|iPad|Macintosh/.test(navigator.userAgent), TOQUE = matchMedia('(pointer: coarse)').matches;
let travar = store(localStorage, 'trava') ?? true, travaPedida = false, fixou = false;
function trava() {
  if (!travar || !naSala() || $('painel').open) return;
  if (App) { if (App.travar && !travaPedida) { travaPedida = true; toast('Confirme no aviso do Android para travar a tela.'); App.travar(true); } return; }
  if (!history.state?.sala) history.pushState({ sala: 1 }, '');
}
function destrava() { if (App?.travada?.()) { fixou = travaPedida = false; App.travar(false); } }
function mudaTrava(sim) {
  travar = sim; store(localStorage, 'trava', sim); $('trava').checked = sim; travaPedida = false;
  if (!sim) { fixou = false; App?.travar?.(false); }
}
// Se a criança achar o gesto que solta a tela, a trava pede para voltar. Quem recusa o aviso não é incomodado de novo.
if (App?.travada) setInterval(() => {
  if (!travar || !naSala() || document.hidden) return;
  if (App.travada()) fixou = true; else if (fixou && !$('painel').open) { fixou = travaPedida = false; trava(); }
}, 1000);
$('opcaoTrava').hidden = !App && !TOQUE;
$('trava').checked = travar;
$('trava').onchange = (e) => mudaTrava(e.target.checked);
if (App) $('dicaTrava').textContent = App.travar ? 'Esconde as notificações e bloqueia voltar, início e outros apps.' : 'Baixe a versão nova do app para usar.';
else if (IOS) $('dicaTrava').textContent = 'Segura o voltar. Para bloquear o resto, ligue o Acesso Guiado em Ajustes, Acessibilidade.';
else $('dicaTrava').innerHTML = 'Segura o voltar. Para esconder as notificações e bloquear o início, <a href="https://lapis-voador.vercel.app/#baixar" target="_blank" rel="noopener">use o app</a>.';
addEventListener('popstate', () => {
  if (!travar || !naSala()) return;
  history.pushState({ sala: 1 }, '');
  toast('Você continua na sala. Para sair, abra o lápis e segure o cadeado.');
});
addEventListener('beforeunload', (e) => { if (travar && naSala() && !App) e.preventDefault(); });
$('sala').addEventListener('pointerup', () => { if (travar && !App && naSala()) { trava(); if (!document.fullscreenElement) telaCheia(true); } });
$('painel').addEventListener('close', trava);

// ---------------- tchauzinho ----------------
const MAO = '<svg class="mao" viewBox="0 0 60 70" aria-hidden="true"><path d="M17 66Q9 52 3 38q-3-8 4-9 5-1 9 9L13 14q0-7 6-7 5 0 6 7l2 14 1-20q1-7 7-6 5 1 5 7l-1 20 5-14q3-6 8-4 5 3 3 9l-8 27q-3 14-10 20z"/></svg>';
let indo = [], tchauT;
function tchau(quem, titulo, texto, dura = 3800) {
  clearTimeout(tchauT);
  const t = $('tchau');
  indo = [...indo, ...quem.filter((p) => !indo.some((x) => x.id === p.id))];
  const nomes = indo.map((p) => p.name);
  const cor = indo.length === 1 ? indo[0].color : '#9fd3ff';
  t.style.setProperty('--c', cor); t.style.setProperty('--mao', cor === '#ffffff' ? '#ffc52e' : '#fff'); t.style.setProperty('--n', indo.length);
  const turma = el('div', { className: 'turma' });
  for (const p of indo) turma.append(el('div', { className: 'acena' }, animal(p.animal) + MAO));
  const quemVai = nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : nomes[0];
  t.replaceChildren(turma, el('h2', { textContent: titulo ?? `Tchau, ${quemVai}!` }), el('p', { textContent: texto }));
  t.hidden = false; t.classList.remove('vai');
  $('recado').classList.remove('mostra');
  sound.bye();
  tchauT = setTimeout(fimDoTchau, dura);
}
function fimDoTchau() {
  clearTimeout(tchauT);
  const t = $('tchau'); indo = [];
  if (calm) { t.hidden = true; return; }
  t.classList.add('vai');
  tchauT = setTimeout(() => { t.hidden = true; }, 420);
}
$('tchau').onclick = fimDoTchau;
// Queda rápida não é despedida: só dá tchau depois de 6 segundos sem voltar.
const caindo = new Map(), foi = new Set();
function despede(antes, s) {
  const adeus = (p) => { if (foi.has(p.id) || !naSala()) return; foi.add(p.id); tchau([p], null, 'Até o próximo desenho!'); };
  for (const p of antes?.people ?? []) if (p.id !== me && !s.people.some((x) => x.id === p.id)) { clearTimeout(caindo.get(p.id)); caindo.delete(p.id); adeus(p); }
  for (const p of s.people) {
    if (p.id === me) continue;
    if (p.online) {
      clearTimeout(caindo.get(p.id)); caindo.delete(p.id);
      if (foi.delete(p.id)) toast(`${p.name} voltou!`);
    } else if (antes && !caindo.has(p.id) && !foi.has(p.id)) caindo.set(p.id, setTimeout(() => { caindo.delete(p.id); adeus(p); }, 6000));
  }
}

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
      history.replaceState(history.state, '', `/s/${code}`);
      mesh.closeAll(); mesh.stream = media; mesh.ice = m.ice;
      if (mesh.soTurn && !m.ice.some((s) => String(s.urls).includes('turn:'))) toast('O TURN não está ligado neste servidor. Confira os três campos no Render.');
      desenho.set(m.ops); live = null;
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
    case 'op': return desenho.add(m.op);
    case 'pts': return desenho.extend(m.id, m.pts);
    case 'undo': return desenho.remove(m.id);
    case 'clear': live = null; return desenho.set([]);
    case 'reject':
      if (live?.some((l) => l.id === m.id)) live = null;
      desenho.remove(m.id);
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
  if (mesh.soTurn && !mesh.t && s.people.filter((p) => p.online).length > 1) mesh.t = setTimeout(() => toast('O TURN não respondeu. Confira usuário, senha e endereço no Render.'), 20_000);
  for (const id of [...streams.keys()]) if (!s.people.some((p) => p.id === id)) { streams.delete(id); mesh.close(id); }
  applyMedia();
  renderPeople();
  if (live && !canDraw()) endStroke();
  if (before && before.holder !== s.holder && s.mode === 'vez') { sound.fly(); if (s.holder === me && s.people.length > 1) sound.mine(); }
  renderTurn(before);
  if ($('painel').open) renderPanel();
  if (!$('gaveta').hidden) sincroniza();
  if (first && s.host === me && s.people.length === 1 && !invited) { invited = true; openPanel(true); }
  if (first) trava();
  despede(before, s);
}

// ---------------- pessoas ----------------
const self = () => state?.people.find((p) => p.id === me);
const tiles = new Map();
function renderPeople() {
  const box = $('janelas'), tags = $('etiquetas');
  box.dataset.n = state.people.length;
  for (const [id, t] of tiles) if (!state.people.some((p) => p.id === id)) { olho.unobserve(t.box); t.box.remove(); t.tag.remove(); tiles.delete(id); for (const o of [...ops.values()]) if (o.em === id) ops.delete(o.id); }
  for (const p of state.people) {
    let t = tiles.get(p.id);
    if (!t) {
      t = { box: el('div', { className: 'janela' }, '<video playsinline autoplay></video><canvas class="maluco" hidden></canvas><div class="bicho"></div><div class="corpo"></div><canvas class="parado"></canvas><div class="cabeca"><div class="roupa"></div><canvas></canvas></div>'), tag: el('div', { className: 'etiqueta' }), pose: null, agora: null, veste: {} };
      const q = (x) => t.box.querySelector(x);
      Object.assign(t, { video: q('video'), maluco: q('.maluco'), bicho: q('.bicho'), corpo: q('.corpo'), cabeca: q('.cabeca'), roupa: q('.roupa') });
      t.folha = new Board(q('.parado'), 8, 8);
      t.topo = new Board(q('.cabeca canvas'), TOPO, TOPO, { x: TOPO / 6, y: TOPO / 6, w: TOPO / 1.5, h: TOPO / 1.5 });
      for (const ev of ['playing', 'resize']) t.video.addEventListener(ev, () => { refreshVideo(p.id); mede(t); });
      if (p.id === me) t.video.muted = true;
      box.append(t.box); tags.append(t.tag); tiles.set(p.id, t); olho.observe(t.box);
      desenho.fill(p.id);
      attach(p.id);
    }
    t.box.style.setProperty('--c', p.color);
    t.box.classList.toggle('fora', !p.online);
    if (t.animal !== p.animal) t.bicho.innerHTML = animal(t.animal = p.animal);
    veste(t, p.fantasia ?? {});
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
  mede(t);
  if (id === me) segueRosto();
}
function attach(id) {
  const t = tiles.get(id);
  if (!t) return;
  const s = streams.get(id) ?? null;
  if (t.video.srcObject !== s) t.video.srcObject = s;
  if (s) t.video.play().catch(() => addEventListener('pointerdown', () => t.video.play().catch(() => {}), { once: true }));
  refreshVideo(id);
}
// A faixa do topo cobre um pedaço das janelas de cima.
const topoDe = (box, x, w) => { const f = $('faixa').getBoundingClientRect(); return box.offsetTop < f.bottom && x < f.right + 6 && x + w > f.left - 6 ? f.bottom + 8 : box.offsetTop + 8; };
function placeTags() {
  for (const { box, tag } of tiles.values()) { tag.style.left = `${box.offsetLeft + 8}px`; tag.style.top = `${topoDe(box, box.offsetLeft + 8, tag.offsetWidth)}px`; }
}

// ---------------- rosto, fantasias e o que anda com a cabeça ----------------
const FOLGA = 0.8; // os bichos encolhem um pouco para caber chapéu e orelha
const TOPO = 1400; // folha da cabeça: 6 larguras de rosto de lado
const olho = new ResizeObserver(() => { for (const t of tiles.values()) mede(t); if (state) { flyFrom = null; placeTags(); renderTurn(); } });
// Onde o quadro da câmera cai dentro da janela: o vídeo cobre tudo e sobra nas bordas.
function mede(t) {
  const W = t.box.clientWidth, H = t.box.clientHeight;
  if (!W || !H) return;
  const vivo = !t.box.classList.contains('semvideo'), vw = vivo ? t.video.videoWidth : 1, vh = vivo ? t.video.videoHeight : 1;
  const k = (vivo ? Math.max : Math.min)(W / vw, H / vh), h = vh * k * (vivo ? 1 : FOLGA), d = Math.min(devicePixelRatio, 2);
  const key = [W, H, h, vw, vivo, d].join();
  if (key === t.key) return;
  t.key = key; t.agora = null;
  Object.assign(t, { vivo, qx: W / 2, qy: H / 2, qw: vivo ? vw * k : h, qh: h });
  t.bicho.style.width = `${h * 0.68}px`;
  t.folha.resize(Math.round(W * d), Math.round(H * d), { x: (W - h) / 2 * d, y: (H - h) / 2 * d, w: h * d, h: h * d });
}
// Pose em pixels da janela.
const naJanela = (t, x, y) => [t.qx + (x - 0.5) * t.qw, t.qy + (y - 0.5) * t.qh];
const lugarDaCabeca = (t) => { const p = t.agora ?? BICHO; const [x, y] = naJanela(t, p[0], p[1]); return { x, y, s: p[2] * t.qh, r: p[3] }; };
const ombros = (p) => p.length > 13 ? p.slice(13) : [p[0], p[1] + p[2] * 1.25, p[2] * 2, 0];
const encaixa = (x, y, s, r) => `translate(${x}px, ${y}px) rotate(${r}rad) scale(${s / 100})`;
const mexe = (raiz, p) => {
  raiz.querySelector('.boca')?.setAttribute('transform', `translate(${p[4] * 100} ${p[5] * 100})`);
  raiz.querySelector('.nariz')?.setAttribute('transform', `translate(${p[11] * 100} ${p[12] * 100})`);
};

function veste(t, f) {
  for (const tipo of ['rosto', 'corpo']) if (t.veste[tipo] !== f[tipo]) (tipo === 'rosto' ? t.roupa : t.corpo).innerHTML = f[tipo] ? roupa(tipo, f[tipo]) : '';
  t.veste = { ...f };
}

let antes = 0;
function quadro(agora) {
  requestAnimationFrame(quadro);
  const k = 1 - Math.exp(-Math.min(agora - antes, 100) / 45); antes = agora;
  if (!state || over || document.hidden) return;
  for (const t of tiles.values()) {
    if (!t.qh) continue;
    const alvo = t.vivo ? t.pose ?? PALPITE : BICHO;
    t.agora = t.agora?.length === alvo.length ? t.agora.map((v, i) => v + (alvo[i] - v) * k) : [...alvo];
    const p = t.agora, c = lugarDaCabeca(t);
    t.cabeca.style.transform = encaixa(c.x, c.y, c.s, c.r);
    if (t.veste.rosto) {
      mexe(t.roupa, p);
      const abre = p[6] > (t.abre ? 0.08 : 0.13);
      t.abre = abre;
      const f = t.roupa.querySelector('.fala'); if (f) f.style.display = abre ? 'inline' : 'none';
    }
    if (t.veste.corpo) { const [x, y, w, r] = ombros(p); t.corpo.style.transform = encaixa(...naJanela(t, x, y), w * t.qh, r); }
    let maluco = false;
    if (t.veste.espelho && t.vivo) maluco = (t.espelho ??= new Espelho(t.maluco)).pinta(t.video, t.veste.espelho, p);
    if (t.maluco.hidden === maluco) t.maluco.hidden = !maluco;
  }
}
requestAnimationFrame(quadro);

let rastro;
function segueRosto() {
  const t = tiles.get(me);
  if (!t) return;
  rastro ??= new Rastro(t.video, (p) => { t.pose = p; mesh.pose(p); });
  rastro.comCorpo = !!self()?.fantasia?.corpo;
  rastro.liga(t.vivo === true && !over);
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
  $('desfazer').hidden = !can; $('passar').hidden = !can || free || alone; $('espera').hidden = can;
  if (!can) {
    const i = state.people.findIndex((p) => p.id === state.holder);
    const line = state.people.slice(i + 1).concat(state.people.slice(0, Math.max(i, 0))).filter((p) => p.online);
    const pos = line.findIndex((p) => p.id === me);
    const text = state.offline ? 'Já voltamos.' : state.paused ? 'O adulto pausou o desenho.' : pos === 0 ? 'Você é o próximo!' : `Falta${pos > 1 ? 'm' : ''} ${pos} para a sua vez.`;
    $('espera').textContent = text;
  }

  const vez = $('vez'), tile = tiles.get(state.holder)?.box;
  vez.hidden = free || !tile;
  if (vez.hidden) { flyFrom = null; return tickTurn(); }
  $('lapisVez').innerHTML = PENCIL;
  vez.style.setProperty('--tinta', holder.color);
  const x = tile.offsetLeft + tile.offsetWidth - vez.offsetWidth - 8, y = topoDe(tile, x, vez.offsetWidth);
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
  tickTurn(); placeTags();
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

// ---------------- desenhar ----------------
const pen = { tool: 'giz', color: INK[1][0], size: 1, sticker: 'estrela', cab: true };
let live = null, pointer = null, tipo = null, penAt = -1e9, serial = 0;
const newId = () => `${me}.${Date.now().toString(36)}${serial++}`;
const lado = () => Math.min($('palco').offsetWidth, $('palco').offsetHeight);
const casas = (v, a, b) => Math.round(clamp(v, a, b) * 1e4) / 1e4; // mesma precisão do servidor

// Janela debaixo do dedo, e se o desenho deve grudar na cabeça dela.
function onde(e, cab = pen.cab) {
  const r = $('palco').getBoundingClientRect(), X = e.clientX - r.x, Y = e.clientY - r.y;
  let t, em;
  for (const [id, x] of tiles) if (X >= x.box.offsetLeft - 3 && X <= x.box.offsetLeft + x.box.offsetWidth + 3 && Y >= x.box.offsetTop - 3 && Y <= x.box.offsetTop + x.box.offsetHeight + 3) { t = x; em = id; }
  if (!t?.qh) return null;
  const c = lugarDaCabeca(t);
  if (cab && Math.hypot(X - t.box.offsetLeft - c.x, Y - t.box.offsetTop - c.y) > c.s * 2.8) cab = false; // longe demais da cabeça
  return { t, em, cab };
}
const escala = ({ t, cab }) => cab ? lugarDaCabeca(t).s * 4 : t.qh;
function ponto(e, { t, cab }) {
  const r = t.box.getBoundingClientRect(), X = e.clientX - r.x, Y = e.clientY - r.y;
  if (!cab) return [casas((X - t.qx) / t.qh + 0.5, -1, 2), casas((Y - t.qy) / t.qh + 0.5, -1, 2)];
  const c = lugarDaCabeca(t), x = (X - c.x) / c.s / 4, y = (Y - c.y) / c.s / 4, a = Math.cos(c.r), b = Math.sin(c.r);
  return [casas(x * a + y * b + 0.5, -1, 2), casas(y * a - x * b + 0.5, -1, 2)];
}

function flush() {
  for (const l of live ?? []) while (l.wait.length) send({ t: 'pts', id: l.id, pts: l.wait.splice(0, 200) });
}
function endStroke() { flush(); live = null; pointer = tipo = null; $('fantasma').hidden = true; }
setInterval(flush, 40);

const ghostSize = () => [0.14, 0.22, 0.34][pen.size] * lado();
function ghost(e) {
  const r = $('palco').getBoundingClientRect(), s = `${ghostSize() * 1.12}px`;
  Object.assign($('fantasma').style, { left: `${e.clientX - r.x}px`, top: `${e.clientY - r.y}px`, width: s, height: s });
}
const sheet = $('folha');
// Com caneta por perto, dedo e palma da mão não desenham.
for (const t of ['pointerenter', 'pointermove', 'pointerover']) sheet.addEventListener(t, (e) => { if (e.pointerType === 'pen') penAt = performance.now(); });
sheet.addEventListener('contextmenu', (e) => e.preventDefault()); // botão da S Pen e toque longo
sheet.addEventListener('pointerdown', (e) => {
  const caneta = e.pointerType === 'pen';
  if (caneta) penAt = performance.now();
  if (!caneta && (e.button || (e.pointerType === 'touch' && performance.now() - penAt < 1200))) return;
  if (pointer !== null) {
    if (!caneta || tipo === 'pen') return;
    // A palma encostou antes da caneta: apaga o risco dela e a caneta assume.
    const risco = !!live; endStroke(); if (risco) send({ t: 'undo' });
  }
  abreGaveta(false);
  if (!canDraw()) return;
  e.preventDefault();
  const ferramenta = caneta && e.buttons & 32 ? 'borracha' : pen.tool; // ponta de borracha
  const lugar = onde(e);
  if (!lugar) return;
  pointer = e.pointerId; tipo = e.pointerType;
  try { sheet.setPointerCapture(pointer); } catch { /* o traço segue sem captura */ }
  if (ferramenta === 'adesivo') { $('fantasma').innerHTML = sticker(pen.sticker); $('fantasma').hidden = false; return ghost(e); }
  const id = newId();
  // A borracha passa nas duas folhas: a parada e a da cabeça.
  const partes = ferramenta === 'borracha' ? [{ ...lugar, cab: false }, { ...lugar, cab: true }] : [lugar];
  live = partes.map((l, i) => {
    const pts = ponto(e, l), size = casas(SIZES[pen.size][0] * lado() / escala(l), 0.002, 0.12);
    const op = { id: i ? `${id}~c` : id, by: me, em: l.em, cab: l.cab, tool: ferramenta, color: pen.color, size, pts };
    send({ t: 'begin', ...op }); desenho.add({ ...op, pts: [...pts] });
    return { ...l, id: op.id, last: pts, wait: [] };
  });
});
sheet.addEventListener('pointermove', (e) => {
  if (e.pointerId !== pointer) return;
  if (!live) return $('fantasma').hidden || ghost(e);
  const all = e.getCoalescedEvents?.() ?? [];
  for (const l of live) {
    const add = [];
    for (const c of all.length ? all : [e]) {
      const p = ponto(c, l);
      if (Math.hypot(p[0] - l.last[0], p[1] - l.last[1]) < 1.5 / escala(l)) continue;
      add.push(...p); l.last = p;
    }
    if (add.length) { l.wait.push(...add); desenho.extend(l.id, add); }
  }
});
sheet.addEventListener('pointerup', (e) => {
  if (e.pointerId !== pointer) return;
  if (!$('fantasma').hidden && canDraw()) {
    const l = onde(e);
    if (l) {
      const [x, y] = ponto(e, l);
      const op = { id: newId(), by: me, em: l.em, cab: l.cab, kind: pen.sticker, x, y, size: casas(ghostSize() / escala(l), 0.02, 1), rot: l.cab ? casas(-lugarDaCabeca(l.t).r, -4, 4) : 0 };
      send({ t: 'sticker', ...op }); desenho.add(op); sound.pop();
    }
  }
  endStroke();
});
for (const t of ['pointercancel', 'lostpointercapture']) sheet.addEventListener(t, (e) => { if (e.pointerId === pointer) endStroke(); });

// ---------------- estojo: uma barrinha; a gaveta só abre quando pedem ----------------
let aba = 'desenho', alvo = null, sincroniza = () => {};
function abreGaveta(sim) {
  if ($('gaveta').hidden === !sim) return;
  $('gaveta').hidden = !sim; $('abrir').setAttribute('aria-expanded', sim);
  if (sim) aba = canDraw() ? aba : 'fantasia';
  sincroniza();
}

function buildCase() {
  const press = (box, on) => { for (const b of box.children) b.setAttribute('aria-pressed', on(b)); };
  const sync = sincroniza = () => {
    const pode = canDraw(), fantasia = aba === 'fantasia';
    $('estojo').style.setProperty('--tinta', pen.color);
    press($('pinceis'), (b) => b.value === pen.tool); press($('cores'), (b) => b.value === pen.color);
    press($('tamanhos'), (b) => +b.value === pen.size); press($('adesivos'), (b) => b.value === pen.sticker);
    $('adesivos').hidden = pen.tool !== 'adesivo'; $('cores').hidden = pen.tool === 'adesivo';
    $('cores').style.opacity = ['borracha', 'arcoiris'].includes(pen.tool) ? 0.35 : 1;
    $('gruda').setAttribute('aria-pressed', pen.cab); $('gruda').innerHTML = `${ICON.gruda}<span>${pen.cab ? 'Anda com a cabeça' : 'Fica parado'}</span>`;
    $('abrir').innerHTML = `${pen.tool === 'adesivo' ? sticker(pen.sticker) : ICON[pen.tool]}${ICON.seta}`;
    $('abrir').ariaLabel = $('gaveta').hidden ? 'Abrir lápis e fantasias' : 'Recolher';
    $('abaDesenho').setAttribute('aria-pressed', !fantasia); $('abaFantasia').setAttribute('aria-pressed', fantasia);
    $('ferramentas').hidden = fantasia; $('guarda').hidden = !fantasia; $('ferramentas').inert = !pode; $('ferramentas').classList.toggle('dormindo', !pode);
    if (!fantasia || !state) return;
    const quem = pode ? state.people : state.people.filter((p) => p.id === me);
    if (!quem.some((p) => p.id === alvo)) alvo = me;
    $('alvos').replaceChildren(...quem.map((p) => {
      const b = el('button', { type: 'button', value: p.id, onclick: () => { alvo = p.id; sync(); } }, animal(p.animal));
      b.style.setProperty('--c', p.color); b.setAttribute('aria-pressed', p.id === alvo); b.append(p.id === me ? 'Você' : p.name); return b;
    }));
    const usa = state.people.find((p) => p.id === alvo)?.fantasia ?? {};
    for (const b of $('roupas').querySelectorAll('button')) b.setAttribute('aria-pressed', usa[b.dataset.tipo] === b.value);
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
  for (const [tipo, [titulo, lista]] of Object.entries(TIPOS)) {
    const box = el('div', { className: 'roupas', role: 'group', ariaLabel: titulo });
    for (const [k, [label, , dica]] of Object.entries(lista)) {
      const b = el('button', { type: 'button', value: k, onclick: () => { send({ t: 'fantasia', para: alvo, tipo, qual: b.getAttribute('aria-pressed') === 'true' ? null : k }); sound.pop(); } }, miniatura(tipo, k));
      b.dataset.tipo = tipo; b.append(el('span', { textContent: label })); if (dica) b.append(el('small', { textContent: dica })); box.append(b);
    }
    $('roupas').append(el('h3', { textContent: titulo }), box);
  }
  $('abaDesenho').onclick = () => { aba = 'desenho'; sync(); }; $('abaFantasia').onclick = () => { aba = 'fantasia'; sync(); };
  $('gruda').onclick = () => { pen.cab = !pen.cab; sync(); };
  $('abrir').onclick = () => abreGaveta($('gaveta').hidden);
  $('desfazer').innerHTML = ICON.undo; $('desfazer').onclick = () => { endStroke(); send({ t: 'undo' }); };
  $('passar').innerHTML = `${ICON.pass}Passar`; $('passar').onclick = () => { endStroke(); abreGaveta(false); send({ t: 'pass' }); };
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
  if (App) destrava(); // com a tela fixada o Android não abre o WhatsApp; ela volta a travar ao fechar o convite
  if (App) return App.share(`Vem desenhar com a gente! ${url}`);
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ title: 'Lápis Voador', text: 'Vem desenhar com a gente!', url }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); toast('Link copiado. Mande para quem vai desenhar.'); $('painel').close(); } catch { $('painel').querySelector('.link input')?.select(); toast('Copie o link selecionado.'); }
}

function redeDe(id) {
  const r = mesh.peers.get(id)?.rede;
  if (!r) return 'ainda ligando o vídeo.';
  const perda = Math.max(r.perdaIda, r.perdaVolta);
  const nota = perda > 0.08 || r.demora > 400 ? 'ruim' : perda > 0.03 || r.demora > 220 ? 'média' : 'boa';
  return `${nota}, ${r.turn ? `pelo TURN${r.tcp ? ' (TCP)' : ''}` : 'direta'}, demora ${r.demora} ms, perda ${Math.round(perda * 100)}%.`;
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
  if (!onlyInvite && state.people.length > 1) {
    const s = section('Conexão'), ps = state.people.filter((p) => p.id !== me && p.online);
    for (const p of ps) s.append(el('p', { textContent: `${p.name}: ${redeDe(p.id)}` }));
  }
  if (!onlyInvite && TOQUE) {
    const s = section('Trava para crianças'), on = App ? !!App.travada?.() : travar;
    const texto = App ? (!App.travar ? 'Baixe a versão nova do app para usar.' : on ? 'Ligada: sem notificações, voltar, início ou outros apps. O Android solta a tela com um gesto; para ele pedir senha, procure "fixar" nas Configurações do aparelho.' : 'Desligada. O Android vai pedir para confirmar.')
      : IOS ? 'Segura o voltar. Para bloquear o resto, ligue o Acesso Guiado em Ajustes, Acessibilidade, e na sala aperte três vezes o botão lateral (no iPad, o superior).'
        : 'Segura o voltar e refaz a tela cheia. Para esconder as notificações e bloquear o início, use o app para Android.';
    s.append(el('p', { textContent: texto }));
    if (!App || App.travar) row(s, btn(on ? 'Desligar trava' : 'Ligar trava', () => { mudaTrava(!on); if (on) setTimeout(renderPanel, 400); else d.close(); }, { k: 'trava' }));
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
  const pinta = async (svg, x, y, s, a = 0) => {
    const img = new Image(400, 400);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace(' xmlns="http://www.w3.org/2000/svg"', '').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" '))}`;
    try { await img.decode(); g.save(); g.translate(x, y); g.rotate(a); g.drawImage(img, -s / 2, -s / 2, s, s); g.restore(); } catch { /* segue sem a figura */ }
  };
  const folha = (w, h, area, list) => { const b = new Board(el('canvas'), w, h, area); b.set(list); return b.canvas; };
  for (let i = 0; i < n; i++) {
    const [x, y, w, h] = spots[i], p = people[i], [px, py, s] = BICHO, q = h * FOLGA, cx = x + w / 2 + (px - 0.5) * q, cy = y + h / 2 + (py - 0.5) * q;
    const mine = [...ops.values()].filter((o) => o.em === p.id), f = p.fantasia ?? {};
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, 36); g.clip();
    g.fillStyle = p.color; g.fillRect(x, y, w, h);
    await pinta(animal(p.animal), x + w / 2, y + h / 2, q * 0.68);
    if (f.corpo) { const [ox, oy, ow] = ombros(BICHO); await pinta(roupa('corpo', f.corpo), x + w / 2 + (ox - 0.5) * q, y + h / 2 + (oy - 0.5) * q, ow * q * 4); }
    g.drawImage(folha(w, h, { x: (w - q) / 2, y: (h - q) / 2, w: q, h: q }, mine.filter((o) => !o.cab)), x, y);
    if (f.rosto) { const d = el('div', {}, roupa('rosto', f.rosto)); mexe(d, BICHO); await pinta(d.innerHTML, cx, cy, s * q * 4); }
    g.drawImage(folha(TOPO, TOPO, { x: TOPO / 6, y: TOPO / 6, w: TOPO / 1.5, h: TOPO / 1.5 }, mine.filter((o) => o.cab)), cx - s * q * 3, cy - s * q * 3, s * q * 6, s * q * 6);
    g.restore();
  }
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}
async function finish(why) {
  if (over) return;
  over = true; ws?.close(); mesh.closeAll(); rastro?.fecha(); telaCheia(false); App?.travar?.(false);
  for (const t of media?.getTracks() ?? []) t.stop();
  try { sessionStorage.removeItem(`sala:${code}`); } catch { /* tudo bem */ }
  if ($('painel').open) $('painel').close();
  const drew = !!state && (ops.size > 0 || state.people.some((p) => p.fantasia?.rosto || p.fantasia?.corpo));
  $('fimTitulo').textContent = why === 'fim' ? 'Fim da chamada!' : 'Você saiu da chamada';
  $('fimTexto').textContent = drew ? 'O desenho ficou pronto. No lugar dos rostos entraram os bichos de vocês.' : BYE[why] && why !== 'removido' ? BYE[why] : 'A folha ficou em branco desta vez.';
  $('salvar').hidden = document.querySelector('.final figure').hidden = !drew;
  const back = why === 'sai';
  $('voltar').textContent = back ? 'Voltar para a sala' : 'Criar outra sala';
  $('voltar').onclick = () => { location.href = back ? `/s/${code}` : '/'; };
  show('fim');
  if (state && why !== 'removido') { indo = []; tchau([...state.people].sort((a, b) => (b.id === me) - (a.id === me)), 'Tchauzinho!', 'Até o próximo desenho!', 3000); }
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
// Fechou a página ou o app: avisa na hora, porque o caminho até o servidor pode demorar a perceber.
addEventListener('pagehide', () => { if (naSala()) send({ t: 'fechou' }); });
sheet.addEventListener('pointerdown', awake, { once: true });

pickers(); buildCase();
if (code) prepare(); else startLanding();
