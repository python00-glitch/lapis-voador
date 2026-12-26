// Vídeo e voz direto entre os aparelhos. Quem chega por último é quem liga para os outros.
export class Mesh {
  constructor({ send, onStream, onPose }) {
    Object.assign(this, { send, onStream, onPose, stream: null, ice: [], peers: new Map() });
    setInterval(() => this.cuida(), 2000);
  }

  open(id, caller) {
    this.close(id);
    const pc = new RTCPeerConnection({ iceServers: this.ice, iceTransportPolicy: this.soTurn ? 'relay' : 'all' });
    const peer = { pc, queue: Promise.resolve(), stream: new MediaStream() };
    this.peers.set(id, peer);
    // A posição do rosto também vai direto, sem passar pelo servidor. Perder uma não faz falta.
    peer.canal = pc.createDataChannel('rosto', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
    peer.canal.onmessage = ({ data }) => { try { this.onPose(id, JSON.parse(data)); } catch { /* ignora */ } };
    pc.onicecandidate = (e) => { if (e.candidate) this.send(id, { candidate: e.candidate }); };
    pc.ontrack = (e) => { peer.stream.addTrack(e.track); this.onStream(id, peer.stream); };
    const offer = async () => {
      try { await pc.setLocalDescription(); this.send(id, { description: pc.localDescription }); } catch { /* conexão já fechada */ }
    };
    pc.onconnectionstatechange = () => {
      if (this.soTurn && pc.connectionState === 'connected') this.onTurn(true);
      if (pc.connectionState === 'failed' && caller) { pc.restartIce(); }
    };
    const track = (k) => this.stream?.getTracks().find((t) => t.kind === k);
    if (caller) {
      for (const kind of ['audio', 'video']) {
        const t = track(kind);
        if (t) pc.addTransceiver(t, { direction: 'sendrecv', streams: [this.stream] });
        else pc.addTransceiver(kind, { direction: 'recvonly' });
      }
      pc.onnegotiationneeded = offer;
    } else {
      for (const t of this.stream?.getTracks() ?? []) pc.addTrack(t, this.stream);
    }
    return peer;
  }

  pose(p) {
    const txt = JSON.stringify(p);
    for (const { canal } of this.peers.values()) if (canal.readyState === 'open' && canal.bufferedAmount < 2000) canal.send(txt);
  }

  // De 2 em 2 segundos mede cada ligação e ajusta o vídeo: em rede fraca, menor e fluido em vez de travado; a voz vem primeiro.
  async cuida() {
    for (const [id, p] of this.peers) {
      if (p.pc.connectionState !== 'connected') continue;
      try {
        const m = mede(await p.pc.getStats(), p.antes);
        if (this.peers.get(id) !== p) continue;
        p.antes = m; p.rede = m;
        const nivel = proximoNivel(p, m);
        const chave = `${nivel}/${this.peers.size}`;
        if (chave === p.chave) continue;
        p.nivel = nivel; p.chave = chave;
        for (const s of p.pc.getSenders()) if (s.track) await ajusta(s, NIVEIS[nivel], this.peers.size);
      } catch { /* tenta de novo na próxima volta */ }
    }
  }

  signal(id, data) {
    const peer = this.peers.get(id) ?? this.open(id, false);
    const { pc } = peer;
    peer.queue = peer.queue.then(async () => {
      if (data.description) {
        await pc.setRemoteDescription(data.description);
        if (data.description.type === 'offer') {
          await pc.setLocalDescription();
          this.send(id, { description: pc.localDescription });
        }
      } else if (data.candidate) await pc.addIceCandidate(data.candidate);
    }).catch((e) => console.warn('sinal', e.message));
  }

  // Teste do TURN: obriga o vídeo a passar por ele e diz se passou.
  testaTurn(avisa) {
    this.soTurn = true; this.onTurn = (ok) => { clearTimeout(this.t); avisa(ok); };
  }
  close(id) {
    const p = this.peers.get(id);
    if (!p) return;
    p.pc.onconnectionstatechange = null;
    p.pc.close(); this.peers.delete(id);
  }
  closeAll() { for (const id of [...this.peers.keys()]) this.close(id); }
}

// [bits por segundo, dividir o tamanho por, quadros por segundo]
export const NIVEIS = [[900_000, 1, 24], [400_000, 1.5, 20], [180_000, 2.5, 15]];

export function mede(stats, antes) {
  const todos = [...stats.values()], acha = (t, f = () => true) => todos.find((s) => s.type === t && f(s));
  const par = stats.get(acha('transport')?.selectedCandidatePairId) ?? acha('candidate-pair', (s) => s.nominated && s.state === 'succeeded');
  const pontas = [stats.get(par?.localCandidateId), stats.get(par?.remoteCandidateId)];
  const volta = acha('remote-inbound-rtp', (s) => s.kind === 'video'), chega = acha('inbound-rtp', (s) => s.kind === 'video');
  const perdidos = chega?.packetsLost ?? 0, recebidos = chega?.packetsReceived ?? 0;
  const dp = perdidos - (antes?.perdidos ?? perdidos), dr = recebidos - (antes?.recebidos ?? recebidos);
  return {
    turn: pontas.some((c) => c?.candidateType === 'relay'), tcp: pontas[0]?.relayProtocol === 'tcp' || pontas[0]?.relayProtocol === 'tls',
    demora: Math.round((par?.currentRoundTripTime ?? 0) * 1000), cabe: par?.availableOutgoingBitrate ?? Infinity,
    perdaIda: volta?.fractionLost ?? 0, perdaVolta: dp > 0 ? dp / (dp + dr) : 0, perdidos, recebidos,
  };
}
// Piora na hora; só melhora depois de 5 medidas boas seguidas, para a imagem não ficar mudando de tamanho.
export function proximoNivel(p, m) {
  const agora = p.nivel ?? 0;
  const pede = m.perdaIda > 0.1 || m.cabe < 250_000 ? 2 : m.perdaIda > 0.04 || m.cabe < 550_000 ? 1 : 0;
  if (pede > agora) { p.boas = 0; return pede; }
  p.boas = pede < agora ? (p.boas ?? 0) + 1 : 0;
  if (p.boas < 5) return agora;
  p.boas = 0; return agora - 1;
}
async function ajusta(sender, [bits, menor, quadros], pessoas) {
  const q = sender.getParameters(), e = q.encodings?.[0];
  if (!e) return;
  if (sender.track.kind === 'audio') { e.priority = e.networkPriority = 'high'; e.maxBitrate = 32_000; } else {
    q.degradationPreference = 'maintain-framerate';
    e.maxBitrate = Math.round(bits / Math.max(1, pessoas * 0.75)); e.scaleResolutionDownBy = menor; e.maxFramerate = quadros;
  }
  await sender.setParameters(q);
}

const VIDEO = { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 } };
const AUDIO = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
export async function getMedia() {
  const md = navigator.mediaDevices;
  if (!md) return { stream: null, problem: 'inseguro' };
  let err;
  for (const c of [{ video: VIDEO, audio: AUDIO }, { video: VIDEO }, { audio: AUDIO }]) {
    try {
      const stream = await md.getUserMedia(c);
      return { stream, problem: !c.audio ? 'semMic' : !c.video ? 'semCam' : null };
    } catch (e) { err ??= e; }
  }
  return { stream: null, problem: err?.name === 'NotAllowedError' ? 'negado' : 'semNada' };
}
