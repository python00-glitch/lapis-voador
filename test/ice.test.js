import { test } from 'node:test';
import assert from 'node:assert/strict';
import { iceServers } from '../lib/ice.js';
const turn = (TURN_ENDERECO, u = 'u', s = 's') => iceServers({ TURN_ENDERECO, TURN_USUARIO: u, TURN_SENHA: s })[1]?.urls?.[0];

test('TURN aceita o endereço de qualquer jeito que for colado', () => {
  for (const e of ['a.b.com:3478', ' turn:a.b.com:3478 ', 'turn:a.b.com:3478?transport=udp', 'a.b.com']) assert.equal(turn(e), 'turn:a.b.com:3478?transport=udp');
});
test('TURN incompleto ou errado não derruba o servidor', () => {
  assert.equal(turn('a.b.com', ''), undefined); assert.equal(turn('', 'u', 's'), undefined); assert.equal(turn('a b'), undefined);
  assert.equal(iceServers({ ICE_SERVERS: '{oi' }).length, 1); assert.deepEqual(iceServers({ ICE_SERVERS: '[]' }), []);
});
