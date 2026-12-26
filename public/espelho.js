// Espelho maluco: estica e encolhe partes do rosto com WebGL.
const VS = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
const FS = `precision mediump float;varying vec2 v;uniform sampler2D t;uniform float w;uniform vec4 b[3];uniform float g;
void main(){vec2 p=vec2(v.x*w,v.y);
for(int i=0;i<3;i++){if(b[i].z>0.){vec2 d=p-b[i].xy;float r=length(d)/b[i].z;if(r<1.){float q=1.-r*r;q*=q;
if(g!=0.){float a=g*q;d=vec2(d.x*cos(a)-d.y*sin(a),d.x*sin(a)+d.y*cos(a));}
p=b[i].xy+d*(1.-b[i].w*q);}}}
gl_FragColor=texture2D(t,vec2(clamp(p.x/w,0.,1.),clamp(p.y,0.,1.)));}`;
// [parte, raio, força] em larguras de rosto
const RECEITA = {
  olhao: [['o1', 0.36, 0.62], ['o2', 0.36, 0.62]], bocao: [['boca', 0.55, 0.65]], narigao: [['nariz', 0.42, 0.7]],
  cabecao: [['testa', 1.15, 0.5]], cabecinha: [['meio', 1.3, -0.75]], redemoinho: [['meio', 0.85, 0.1]],
};

export class Espelho {
  constructor(canvas) {
    this.canvas = canvas;
    const g = this.g = canvas.getContext('webgl', { alpha: false, antialias: false });
    if (!g) return;
    const prog = g.createProgram();
    for (const [tipo, src] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const s = g.createShader(tipo); g.shaderSource(s, src); g.compileShader(s); g.attachShader(prog, s); }
    g.linkProgram(prog); g.useProgram(prog);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
    g.enableVertexAttribArray(0); g.bindAttribLocation(prog, 0, 'a'); g.vertexAttribPointer(g.getAttribLocation(prog, 'a'), 2, g.FLOAT, false, 0, 0);
    g.bindTexture(g.TEXTURE_2D, g.createTexture());
    for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v);
    this.u = Object.fromEntries(['w', 'b', 'g'].map((k) => [k, g.getUniformLocation(prog, k)]));
  }
  // Devolve falso se não deu para desenhar; aí fica o vídeo normal.
  pinta(video, qual, pose) {
    const { g, canvas } = this;
    if (!g || g.isContextLost() || !video.videoWidth) return false;
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) { canvas.width = video.videoWidth; canvas.height = video.videoHeight; }
    const w = canvas.width / canvas.height, [x, y, s, r, bx, by, , ax, ay, cx, cy, nx, ny] = pose;
    const partes = { o1: [ax, ay], o2: [cx, cy], boca: [bx, by], nariz: [nx, ny], testa: [0, 0.05], meio: [0, 0.25] };
    const b = new Float32Array(12);
    RECEITA[qual].forEach(([onde, raio, forca], i) => {
      const [px, py] = partes[onde];
      const X = x * w + s * (px * Math.cos(r) - py * Math.sin(r)), Y = y + s * (px * Math.sin(r) + py * Math.cos(r));
      b.set([w - X, Y, raio * s, forca], i * 4); // o canvas é espelhado por CSS, como o vídeo
    });
    g.viewport(0, 0, canvas.width, canvas.height);
    try { g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, video); } catch { return false; }
    g.uniform1f(this.u.w, w); g.uniform4fv(this.u.b, b); g.uniform1f(this.u.g, qual === 'redemoinho' ? 2.6 : 0);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    return true;
  }
}
