// Caminhos do vídeo: STUN descobre o endereço; TURN retransmite quando a rede não deixa ligar direto.
const STUN = { urls: 'stun:stun.l.google.com:19302' };
export function iceServers(env) {
  if (env.ICE_SERVERS) {
    try { const l = JSON.parse(env.ICE_SERVERS); if (Array.isArray(l)) return l; } catch { /* cai no aviso */ }
    console.warn('ICE_SERVERS não é uma lista JSON válida: ignorado.');
  }
  const [onde, username, credential] = [env.TURN_ENDERECO, env.TURN_USUARIO, env.TURN_SENHA].map((v) => (v ?? '').trim());
  if (!onde && !username && !credential) return [STUN];
  const alvo = onde.replace(/^turns?:(\/\/)?/i, '').replace(/[/?].*$/, '');
  if (!/^[\w.-]+(:\d+)?$/.test(alvo) || !username || !credential) {
    console.warn('TURN incompleto: preencha TURN_ENDERECO, TURN_USUARIO e TURN_SENHA.');
    return [STUN];
  }
  const host = alvo.includes(':') ? alvo : `${alvo}:3478`;
  return [STUN, { urls: [`turn:${host}?transport=udp`, `turn:${host}?transport=tcp`], username, credential }];
}
