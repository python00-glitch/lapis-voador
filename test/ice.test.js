import { test } from 'node:test';
import assert from 'node:assert/strict';
import { iceServers, cloudflare } from '../lib/ice.js';
const turn = (TURN_ENDERECO, u = 'u', s = 's') => iceServers({ TURN_ENDERECO, TURN_USUARIO: u, TURN_SENHA: s })[1]?.urls?.[0];

test('TURN aceita o endereço de qualquer jeito que for colado', () => {
  for (const e of ['a.b.com:3478', ' turn:a.b.com:3478 ', 'turn:a.b.com:3478?transport=udp', 'a.b.com']) assert.equal(turn(e), 'turn:a.b.com:3478?transport=udp');
});
test('TURN incompleto ou errado não derruba o servidor', () => {
  assert.equal(turn('a.b.com', ''), undefined); assert.equal(turn('', 'u', 's'), undefined); assert.equal(turn('a b'), undefined);
  assert.equal(iceServers({ ICE_SERVERS: '{oi' }).length, 1); assert.deepEqual(iceServers({ ICE_SERVERS: '[]' }), []);
});
test('Cloudflare: usa a lista, tira a porta 53 e não derruba nada quando falha', async () => {
  const env = { CLOUDFLARE_TURN_ID: 'id', CLOUDFLARE_TURN_TOKEN: 'tk' };
  const diz = (ok, iceServers) => async (url, o) => { assert.match(url, /keys\/id\//); assert.equal(o.headers.Authorization, 'Bearer tk'); return { ok, status: ok ? 201 : 401, json: async () => ({ iceServers }) }; };
  const l = await cloudflare(env, diz(true, [{ urls: ['turn:t.c.com:3478?transport=udp', 'turn:t.c.com:53?transport=udp'], username: 'u', credential: 's' }]));
  assert.deepEqual(l, [{ urls: ['turn:t.c.com:3478?transport=udp'], username: 'u', credential: 's' }]);
  assert.equal(await cloudflare(env, diz(false)), null);
  assert.equal(await cloudflare(env, async () => { throw new Error('rede'); }), null);
  assert.equal(await cloudflare({}, () => assert.fail('não devia chamar')), null);
});
