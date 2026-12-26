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

// TURN da Cloudflare: tem ponto perto de quase todo mundo. Devolve null se não der.
export async function cloudflare(env, busca = fetch) {
  const [id, token] = [env.CLOUDFLARE_TURN_ID, env.CLOUDFLARE_TURN_TOKEN].map((v) => (v ?? '').trim());
  if (!id || !token) return null;
  try {
    const r = await busca(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(id)}/credentials/generate-ice-servers`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: '{"ttl":172800}', signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) throw new Error(`resposta ${r.status}`);
    const lista = (await r.json()).iceServers.map((s) => ({ ...s, urls: [s.urls].flat().filter((u) => !/:53(\?|$)/.test(u)) })); // navegador bloqueia a porta 53
    if (!lista.some((s) => s.urls.some((u) => u.startsWith('turn')))) throw new Error('sem TURN na resposta');
    return lista;
  } catch (e) { console.warn('TURN da Cloudflare falhou:', e.message); return null; }
}
