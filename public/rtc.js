// Vídeo e voz direto entre os aparelhos. Quem chega por último é quem liga para os outros.
export class Mesh {
  constructor({ send, onStream, onPose }) {
    Object.assign(this, { send, onStream, onPose, stream: null, ice: [], peers: new Map() });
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
