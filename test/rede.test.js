import { test } from 'node:test';
import assert from 'node:assert/strict';
import { proximoNivel, mede } from '../public/rtc.js';
const boa = { perdaIda: 0, cabe: 2e6 }, ruim = { perdaIda: 0.2, cabe: 1e5 };
test('vídeo encolhe na hora em rede ruim e só cresce depois de 5 medidas boas', () => {
  const p = {}; const vai = (m) => (p.nivel = proximoNivel(p, m));
  assert.equal(vai(boa), 0); assert.equal(vai(ruim), 2);
  assert.deepEqual([1, 2, 3, 4, 5].map(() => vai(boa)), [2, 2, 2, 2, 1]);
  assert.equal(vai(ruim), 2);
});
test('medida reconhece TURN por TCP, demora e perda', () => {
  const s = new Map(Object.entries({
    t: { type: 'transport', selectedCandidatePairId: 'p' }, p: { type: 'candidate-pair', localCandidateId: 'l', remoteCandidateId: 'r', currentRoundTripTime: 0.31 },
    l: { candidateType: 'relay', relayProtocol: 'tcp' }, r: { candidateType: 'srflx' }, i: { type: 'inbound-rtp', kind: 'video', packetsLost: 20, packetsReceived: 180 },
  }));
  const m = mede(s, { perdidos: 10, recebidos: 90 });
  assert.deepEqual([m.turn, m.tcp, m.demora, m.perdaVolta], [true, true, 310, 0.1]);
});
