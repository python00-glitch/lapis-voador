// Três navegadores reais numa mesma chamada, com câmera falsa.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');

const PORT = 3457, URL_ = `http://localhost:${PORT}`, SHOTS = 'test/shots';
mkdirSync(SHOTS, { recursive: true });
const server = spawn('node', ['server.js'], { env: { ...process.env, PORT, ICE_SERVERS: '[]' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => server.stdout.once('data', r));
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const errors = [], ok = (m) => console.log('ok  ', m);

async function person(name, viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, permissions: opts.noCam ? [] : ['camera', 'microphone'], ...opts.ctx });
  const page = await ctx.newPage();
  if (opts.noCam) await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('x', 'NotAllowedError')); });
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('willReadFrequently')) errors.push(`${name}: ${m.text()}`); });
  return page;
}
const enter = async (p, name, animal) => { await p.fill('#nome', name); await p.click(`#bichos [value=${animal}]`); await p.click('#entrar'); await p.waitForSelector('#sala:not([hidden])'); };
const ink = (p) => p.evaluate(() => { const c = document.querySelector('#folha'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
async function scribble(p, y = 0.3, x0 = 0.25, x1 = 0.75) {
  const b = await p.locator('#folha').boundingBox();
  await p.mouse.move(b.x + b.width * x0, b.y + b.height * y); await p.mouse.down();
  for (let i = 1; i <= 24; i++) await p.mouse.move(b.x + b.width * (x0 + (x1 - x0) * i / 24), b.y + b.height * (y + Math.sin(i / 2) * 0.05));
  await p.mouse.up(); await p.waitForTimeout(250);
}
const videoOk = (p, n) => p.waitForFunction((n) => [...document.querySelectorAll('.janela:not(.semvideo) video')].filter((v) => v.videoWidth && v.currentTime > 0).length >= n, n, { timeout: 15000 });
const hold = async (p) => { const b = await p.locator('#adulto').boundingBox(); await p.mouse.move(b.x + 20, b.y + 20); await p.mouse.down(); await p.waitForTimeout(2150); await p.mouse.up(); };
const shot = (p, n) => p.screenshot({ path: `${SHOTS}/${n}.png` });

try {
  const nina = await person('Nina', { width: 1280, height: 800 });
  await nina.goto(URL_); await nina.waitForTimeout(2200);
  await nina.mouse.move(980, 520); await shot(nina, '1-inicio');
  await nina.click('#criar'); await nina.waitForTimeout(700);
  await nina.fill('#nome', 'Nina'); await shot(nina, '2-preparo');
  await enter(nina, 'Nina', 'onca');
  await nina.waitForSelector('#painel[open]'); await nina.waitForTimeout(500); await shot(nina, '3-convite');
  const link = await nina.inputValue('.link input');
  await nina.click('#painel >> text=Fechar');

  const theo = await person('Theo', { width: 390, height: 844 }, { ctx: { hasTouch: true } });
  await theo.goto(link); await theo.waitForTimeout(400); await shot(theo, '4-preparo-celular');
  await enter(theo, 'Theo', 'sapo');
  const lia = await person('Lia', { width: 844, height: 390 }, { noCam: true });
  await lia.goto(link); await enter(lia, 'Lia', 'arara');
  await Promise.all([videoOk(nina, 2), videoOk(theo, 2), videoOk(lia, 2)]);
  ok('vídeo ao vivo entre os três; quem não tem câmera vê os outros e aparece como bicho');

  await scribble(nina);
  const a = await ink(nina);
  assert.ok(a > 1000); assert.equal(await ink(theo), a); assert.equal(await ink(lia), a);
  ok('o traço chega idêntico nas três telas');
  await scribble(theo, 0.6); assert.equal(await ink(theo), a); assert.equal(await ink(nina), a);
  ok('sem o lápis ninguém desenha');

  await nina.click('#pinceis [value=adesivo]'); await nina.click('#adesivos [value=coroa]');
  const b = await nina.locator('#folha').boundingBox(); await nina.mouse.click(b.x + b.width / 2, b.y + b.height * 0.1);
  await nina.waitForTimeout(200); await shot(nina, '5-minha-vez'); await shot(theo, '6-esperando-celular'); await shot(lia, '7-celular-deitado');

  await nina.click('#passar'); await nina.waitForTimeout(400); await shot(nina, '8-lapis-voando'); await nina.waitForTimeout(700);
  assert.match(await theo.textContent('#faixaTexto'), /sua vez/);
  await theo.click('#pinceis [value=arcoiris]'); await scribble(theo, 0.75, 0.1, 0.45);
  const c = await ink(theo); assert.ok(c > a); assert.equal(await ink(nina), c); await shot(theo, '9-vez-celular');
  await theo.click('#desfazer'); await theo.waitForTimeout(250); assert.ok(await ink(nina) < c);
  ok('passar o lápis e desfazer');

  await theo.context().setOffline(true); await theo.evaluate(() => 0); await theo.context().setOffline(false);
  await theo.reload(); await theo.click('#entrar'); await theo.waitForSelector('#sala:not([hidden])');
  await videoOk(theo, 2); await videoOk(nina, 2);
  assert.equal(await theo.locator('.janela').count(), 3); assert.match(await theo.textContent('#faixaTexto'), /sua vez/);
  assert.equal(await ink(theo), await ink(nina));
  ok('recarregar a página devolve o lugar, a vez, o desenho e o vídeo');

  await nina.click('#adulto'); assert.equal(await nina.locator('#painel[open]').count(), 0);
  await hold(nina); await nina.waitForSelector('#painel[open]'); await nina.waitForTimeout(400); await shot(nina, '10-adulto');
  await nina.click('#painel >> text=20 s'); await nina.click('#painel >> text=Voltar ao desenho');
  await theo.waitForFunction(() => /Termina/.test(document.querySelector('#faixaTexto').textContent), null, { timeout: 14000 }); await shot(theo, '11-acabando');
  await lia.waitForFunction(() => /sua vez/.test(document.querySelector('#faixaTexto').textContent), null, { timeout: 14000 });
  ok('toque curto não abre o painel; tempo ajustado; a vez passa sozinha');

  await hold(nina); await nina.click('#painel >> text=Todos juntos'); await nina.waitForTimeout(200);
  await scribble(lia, 0.4); await scribble(theo, 0.9);
  assert.equal(await ink(lia), await ink(theo));
  await nina.locator('.pessoa', { hasText: 'Theo' }).getByText('Silenciar').click(); await theo.waitForSelector('#mic.desligado');
  await nina.locator('.pessoa', { hasText: 'Lia' }).getByText('Remover').click(); await lia.waitForSelector('#fim:not([hidden])');
  const late = await person('Zé', { width: 390, height: 700 });
  await late.goto(link); await late.fill('#nome', 'Zé'); await late.click('#entrar');
  await late.waitForFunction(() => /trancada/.test(document.querySelector('#recado').textContent));
  ok('modo livre, silenciar, remover e trancar');

  await nina.click('#painel >> text=Encerrar para todos');
  for (const p of [nina, theo]) { await p.waitForSelector('#fim:not([hidden])'); await p.waitForFunction(() => document.querySelector('#obra').naturalWidth === 1200); }
  await nina.waitForTimeout(300); await shot(nina, '12-fim');
  const [dl] = await Promise.all([nina.waitForEvent('download'), nina.click('#salvar')]);
  assert.equal(dl.suggestedFilename(), 'lapis-voador.png');
  ok('encerrar mostra o desenho e salva a imagem');
  assert.deepEqual(errors, []);
  ok('nenhum erro no console');
} catch (e) { console.error('FALHOU', e, errors); process.exitCode = 1; } finally { await browser.close(); server.kill(); }
