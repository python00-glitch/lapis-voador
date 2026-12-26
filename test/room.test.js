import { test, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { Room, cleanProfile, COSTUMES } from '../lib/room.js';

let room, box;
const add = (name) => room.join({ name }).me;
const got = (p, t) => box.filter(([id, m]) => id === p.id && m.t === t).map(([, m]) => m);
const stroke = (id = 'r1', em = room.people[0].id, cab = false) => ({ t: 'begin', id, em, cab, tool: 'giz', color: '#ffc52e', size: 0.02, pts: [0.1, 0.1] });

beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  box = [];
  room = new Room('abc', (id, m) => box.push([id, m]));
});
afterEach(() => mock.timers.reset());

test('sozinho, o relógio não anda; com dois, a vez passa sozinha', () => {
  const a = add('Nina');
  mock.timers.tick(100_000);
  assert.equal(room.holder, a.id);
  const b = add('Theo');
  mock.timers.tick(44_999);
  assert.equal(room.holder, a.id);
  mock.timers.tick(1);
  assert.equal(room.holder, b.id);
  mock.timers.tick(45_000);
  assert.equal(room.holder, a.id);
});

test('quem não tem o lápis não desenha, e quem tem desenha para os outros', () => {
  const a = add('A'), b = add('B');
  room.handle(b.id, stroke());
  assert.equal(room.ops.length, 0);
  assert.equal(got(b, 'reject').length, 1);
  room.handle(a.id, stroke());
  assert.equal(room.ops.length, 1);
  assert.equal(got(b, 'op').length, 1);
  assert.equal(got(a, 'op').length, 0);
});

test('modo livre deixa todos desenharem; pausa não deixa ninguém', () => {
  const a = add('A'), b = add('B');
  room.handle(a.id, { t: 'admin', do: 'mode', value: 'livre' });
  assert.ok(room.canDraw(b.id));
  room.handle(a.id, { t: 'admin', do: 'pause', value: true });
  assert.ok(!room.canDraw(a.id) && !room.canDraw(b.id));
});

test('pausar congela o tempo restante', () => {
  const a = add('A'); add('B');
  mock.timers.tick(20_000);
  room.handle(a.id, { t: 'admin', do: 'pause', value: true });
  mock.timers.tick(500_000);
  assert.equal(room.holder, a.id);
  assert.equal(room.state().left, 25_000);
  room.handle(a.id, { t: 'admin', do: 'pause', value: false });
  mock.timers.tick(25_000);
  assert.notEqual(room.holder, a.id);
});

test('alguém entrar no meio não reinicia o tempo', () => {
  add('A'); add('B');
  mock.timers.tick(30_000);
  add('C');
  assert.equal(room.state().left, 15_000);
});

test('só o adulto da sala manda', () => {
  const a = add('A'), b = add('B');
  room.handle(b.id, { t: 'admin', do: 'end' });
  room.handle(b.id, { t: 'admin', do: 'mute', id: a.id, value: true });
  assert.ok(!room.ended && !a.muted);
});

test('remover tranca a sala e impede a volta', () => {
  const a = add('A'), b = add('B');
  room.handle(a.id, { t: 'admin', do: 'remove', id: b.id });
  assert.equal(room.people.length, 1);
  assert.equal(room.join({}, { id: b.id, token: b.token }).error, 'removido');
  assert.equal(room.join({}).error, 'trancada');
});

test('no máximo quatro pessoas', () => {
  for (const n of 'ABCD') add(n);
  assert.equal(room.join({}).error, 'cheia');
});

test('queda curta mantém a vez; queda longa passa o lápis e depois libera o lugar', () => {
  const a = add('A'), b = add('B'), c = add('C');
  room.offline(a.id);
  mock.timers.tick(3_000);
  assert.equal(room.holder, a.id);
  assert.equal(room.join({ name: 'A' }, { id: a.id, token: a.token }).me.id, a.id);
  mock.timers.tick(10_000);
  assert.equal(room.holder, a.id);
  room.offline(a.id);
  mock.timers.tick(5_000);
  assert.equal(room.holder, b.id);
  mock.timers.tick(115_000);
  assert.equal(room.find(a.id), undefined);
  assert.equal(room.hostId, b.id);
  assert.ok(c.online);
});

test('id sem a chave certa não assume o lugar de ninguém', () => {
  const a = add('A');
  assert.notEqual(room.join({}, { id: a.id, token: 'x' }).me.id, a.id);
});

test('quem sai com o lápis entrega ao próximo', () => {
  const a = add('A'), b = add('B'), c = add('C');
  room.pass();
  room.handle(b.id, { t: 'leave' });
  assert.equal(room.holder, c.id);
  assert.ok(a.online);
});

test('desfazer apaga só o próprio último traço', () => {
  const a = add('A'), b = add('B');
  room.handle(a.id, stroke('a1'));
  room.pass();
  room.handle(b.id, stroke('b1'));
  room.handle(b.id, { t: 'undo' });
  room.handle(b.id, { t: 'undo' });
  assert.deepEqual(room.ops.map((o) => o.id), ['a1']);
});

test('entrada inválida é recusada', () => {
  const a = add('A');
  room.handle(a.id, { ...stroke(), color: 'red' });
  room.handle(a.id, { ...stroke(), pts: [NaN, 1] });
  room.handle(a.id, { ...stroke(), pts: [5, 5] });
  room.handle(a.id, { ...stroke(), id: undefined });
  room.handle(a.id, null);
  assert.equal(room.ops.length, 0);
  assert.equal(cleanProfile({ name: ' <b>Ni\u0000na ' }).name, 'bNina');
  assert.equal(cleanProfile(null).name, 'Alguém');
});

test('borracha apaga folha e cabeça, e desfazer devolve as duas', () => {
  const a = add('Nina');
  room.handle(a.id, stroke('x')); room.handle(a.id, stroke('b')); room.handle(a.id, stroke('b~c', a.id, true));
  room.handle(a.id, { t: 'undo' });
  assert.deepEqual(room.ops.map((o) => o.id), ['x']);
});

test('fantasia: cada um se veste; só quem tem o lápis veste os outros; fantasia inventada não passa', () => {
  const a = add('Nina'), b = add('Theo');
  const veste = (quem, para, tipo, qual) => room.handle(quem.id, { t: 'fantasia', para: para.id, tipo, qual });
  veste(b, b, 'rosto', 'coelho'); assert.equal(b.fantasia.rosto, 'coelho');
  veste(b, a, 'rosto', 'coelho'); assert.equal(a.fantasia.rosto, undefined);
  veste(a, b, 'corpo', 'dino'); assert.deepEqual(b.fantasia, { rosto: 'coelho', corpo: 'dino' });
  veste(a, b, 'corpo', '<b>'); veste(a, b, 'constructor', 'dino'); assert.deepEqual(b.fantasia, { rosto: 'coelho', corpo: 'dino' });
  veste(b, b, 'rosto', null); assert.equal(b.fantasia.rosto, null);
});

test('o desenho sai junto com a pessoa; janela que não existe é recusada', () => {
  const a = add('Nina'), b = add('Theo');
  room.handle(a.id, stroke('n', a.id)); room.handle(a.id, stroke('t', b.id, true)); room.handle(a.id, stroke('z', 'ninguem'));
  assert.deepEqual(room.ops.map((o) => o.id), ['n', 't']); assert.equal(got(a, 'reject').length, 1);
  room.leave(b.id);
  assert.deepEqual(room.ops.map((o) => o.id), ['n']); assert.equal(room.points, 2);
});

test('as fantasias do app e as do servidor são as mesmas', async () => {
  const { TIPOS } = await import('../public/fantasias.js');
  assert.deepEqual(Object.fromEntries(Object.entries(TIPOS).map(([k, [, l]]) => [k, Object.keys(l)])), COSTUMES);
});
