// Roda fora da tela para o desenho não engasgar. Recebe um quadro da própria câmera, devolve só números.
import { FaceLandmarker, PoseLandmarker, FilesetResolver } from './visao/1.5.0/vision_bundle.mjs';

const BASE = new URL('./visao/1.5.0', import.meta.url).href;
const pecas = FilesetResolver.forVisionTasks(BASE, true);
const cria = async (Tipo, modelo, extra) => Tipo.createFromOptions(await pecas, { baseOptions: { modelAssetPath: `${BASE}/${modelo}.task`, delegate: 'CPU' }, runningMode: 'VIDEO', ...extra });
let rosto, corpo, pedindo = false, ombros = null, vez = 0;

onmessage = async ({ data: { foto, t, comCorpo } }) => {
  try {
    rosto ??= await cria(FaceLandmarker, 'rosto', { numFaces: 1 });
    if (comCorpo && !pedindo) { pedindo = true; cria(PoseLandmarker, 'corpo', { numPoses: 1 }).then((c) => { corpo = c; }, () => {}); }
    const w = foto.width / foto.height; // tudo em alturas do quadro, já espelhado como na tela
    const p = (q) => [(1 - q.x) * w, q.y], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (!comCorpo) ombros = null;
    else if (corpo && vez++ % 2 === 0) {
      const o = corpo.detectForVideo(foto, t).landmarks[0];
      ombros = null;
      if (o && Math.min(o[11].visibility ?? 1, o[12].visibility ?? 1) > 0.4) {
        const [a, b] = [p(o[11]), p(o[12])].sort((m, n) => m[0] - n[0]);
        ombros = [(a[0] + b[0]) / 2 / w, (a[1] + b[1]) / 2, dist(a, b), Math.atan2(b[1] - a[1], b[0] - a[0])];
      }
    }
    const f = rosto.detectForVideo(foto, t).faceLandmarks[0];
    foto.close();
    if (!f) return postMessage({ pose: null });
    const [le, re] = [p(f[263]), p(f[33])].sort((m, n) => m[0] - n[0]);
    const centro = p(f[168]), r = Math.atan2(re[1] - le[1], re[0] - le[0]);
    const s = Math.max(dist(p(f[234]), p(f[454])), dist(p(f[10]), p(f[152])) * 0.72); // de lado, a largura encolhe
    const local = (q) => { const x = (q[0] - centro[0]) / s, y = (q[1] - centro[1]) / s; return [x * Math.cos(r) + y * Math.sin(r), y * Math.cos(r) - x * Math.sin(r)]; };
    const meio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const cima = p(f[13]), baixo = p(f[14]);
    const olhos = [meio(p(f[362]), p(f[263])), meio(p(f[33]), p(f[133]))].sort((m, n) => m[0] - n[0]);
    postMessage({ pose: [centro[0] / w, centro[1], s, r, ...local(meio(cima, baixo)), dist(cima, baixo) / s, ...local(olhos[0]), ...local(olhos[1]), ...local(p(f[4])), ...(ombros ?? [])].map((v) => Math.round(v * 1e4) / 1e4) });
  } catch (e) { foto.close?.(); postMessage({ erro: String(e?.message ?? e) }); }
};
