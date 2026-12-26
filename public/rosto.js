// Acompanha o rosto da própria pessoa, no próprio aparelho.
// Uma pose: [x, y, tamanho, giro, bocaX, bocaY, abertura, olho1X, olho1Y, olho2X, olho2Y, narizX, narizY, (ombros: x, y, largura, giro)]
export const BICHO = [0.5, 0.48, 0.52, 0, 0, 0.36, 0, -0.27, 0, 0.27, 0, 0, 0.22, 0.5, 1.02, 0.95, 0];
export const PALPITE = [0.5, 0.42, 0.34, 0, 0, 0.55, 0, -0.21, 0.02, 0.21, 0.02, 0, 0.3];
export const poseBoa = (p) => Array.isArray(p) && (p.length === 13 || p.length === 17) && p.every((v) => typeof v === 'number' && Math.abs(v) < 10) && p[2] > 0.01;

export class Rastro {
  constructor(video, aoVer) { Object.assign(this, { video, aoVer, comCorpo: false, ligado: false, falhou: false }); }
  liga(sim) {
    if (this.falhou || sim === this.ligado) return;
    this.ligado = sim;
    if (!sim) return clearTimeout(this.t);
    if (!this.obra) {
      try { this.obra = new Worker('/rosto-worker.js', { type: 'module' }); } catch { return this.desiste('sem worker'); }
      this.obra.onmessage = ({ data }) => {
        this.ocupado = false; this.custo = (this.custo ?? 0) * 0.8 + (performance.now() - this.saiu) * 0.2;
        if (data.erro) return this.desiste(data.erro);
        if (this.ligado && data.pose) this.aoVer(data.pose);
      };
      this.obra.onerror = (e) => this.desiste(e.message);
    }
    this.passo();
  }
  desiste(por) { console.info('Sem acompanhar o rosto:', por); this.falhou = true; this.ligado = false; clearTimeout(this.t); this.obra?.terminate(); }
  async passo() {
    if (!this.ligado) return;
    // Aparelho lento mede menos vezes: sobra força para o vídeo.
    this.t = setTimeout(() => this.passo(), Math.max(50, Math.min(200, (this.custo ?? 0) * 1.5)));
    const v = this.video;
    if (this.ocupado || document.hidden || v.readyState < 2 || !v.videoWidth) return;
    this.ocupado = true; this.saiu = performance.now();
    try {
      const foto = await createImageBitmap(v);
      this.obra.postMessage({ foto, t: performance.now(), comCorpo: this.comCorpo }, [foto]);
    } catch { this.ocupado = false; }
  }
  fecha() { this.liga(false); this.obra?.terminate(); this.falhou = true; }
}
