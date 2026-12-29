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
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/willReadFrequently|XNNPACK/.test(m.text())) errors.push(`${name}: ${m.text()}`); });
  return page;
}
const enter = async (p, name, animal) => { await p.fill('#nome', name); await p.click(`#bichos [value=${animal}]`); await p.click('#entrar'); await p.waitForSelector('#sala:not([hidden])'); };
// A folha da cabeça tem o mesmo tamanho em todo aparelho: a tinta tem de bater ponto a ponto.
const ink = (p) => p.evaluate(() => { let n = 0; for (const c of document.querySelectorAll('.cabeca canvas')) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; } return n; });
const inkParado = (p) => p.evaluate(() => [...document.querySelectorAll('.parado')].map((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return 1; return 0; }).join(''));
const abre = async (p, aba) => { if (await p.locator('#gaveta').isHidden()) await p.click('#abrir'); if (aba) await p.click(aba); };
async function scribble(p, y = 0.3, x0 = 0.25, x1 = 0.75) {
  const b = await p.locator('.janela').first().boundingBox();
  await p.mouse.move(b.x + b.width * x0, b.y + b.height * y); await p.mouse.down();
  for (let i = 1; i <= 24; i++) await p.mouse.move(b.x + b.width * (x0 + (x1 - x0) * i / 24), b.y + b.height * (y + Math.sin(i / 2) * 0.05));
  await p.mouse.up(); await p.waitForTimeout(250);
}
const videoOk = (p, n) => p.waitForFunction((n) => [...document.querySelectorAll('.janela:not(.semvideo) video')].filter((v) => v.videoWidth && v.currentTime > 0).length >= n, n, { timeout: 15000 });
const hold = async (p) => { await abre(p); const b = await p.locator('#adulto').boundingBox(); await p.mouse.move(b.x + 20, b.y + 20); await p.mouse.down(); await p.waitForTimeout(2150); await p.mouse.up(); };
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

  await abre(nina); await nina.click('#pinceis [value=adesivo]'); await nina.click('#adesivos [value=coroa]');
  const b = await nina.locator('.janela').first().boundingBox(); await nina.mouse.click(b.x + b.width / 2, b.y + b.height * 0.2);
  assert.ok(await nina.locator('#gaveta').isHidden()); ok('tocar na folha recolhe a gaveta');
  await nina.waitForTimeout(200); await shot(nina, '5-minha-vez'); await shot(theo, '6-esperando-celular'); await shot(lia, '7-celular-deitado');

  await nina.click('#passar'); await nina.waitForTimeout(400); await shot(nina, '8-lapis-voando'); await nina.waitForTimeout(700);
  assert.match(await theo.textContent('#faixaTexto'), /sua vez/);
  await abre(theo, '#abaDesenho'); await theo.click('#pinceis [value=arcoiris]'); await scribble(theo, 0.75, 0.1, 0.45);
  const c = await ink(theo); assert.ok(c > a); assert.equal(await ink(nina), c); await shot(theo, '9-vez-celular');
  await theo.click('#desfazer'); await theo.waitForTimeout(250); assert.ok(await ink(nina) < c);
  ok('passar o lápis e desfazer');

  await abre(theo, '#abaDesenho'); await theo.click('#gruda'); await scribble(theo, 0.5); await theo.waitForTimeout(200);
  assert.match(await inkParado(theo), /1/); assert.equal(await inkParado(theo), await inkParado(lia)); await theo.click('#desfazer'); await theo.waitForTimeout(250);
  assert.doesNotMatch(await inkParado(lia), /1/); await abre(theo); await theo.click('#gruda');
  ok('desenho parado também chega igual e desfaz');

  await abre(theo, '#abaFantasia'); assert.equal(await theo.locator('#alvos button').count(), 3);
  await theo.click('#roupas [value=dragao]'); await theo.locator('#alvos button', { hasText: 'Lia' }).click(); await theo.click('#roupas [value=coelho]'); await theo.click('#roupas [value=heroi]'); await theo.click('#abrir');
  await lia.waitForFunction(() => document.querySelectorAll('.roupa svg').length === 2 && document.querySelectorAll('.corpo svg').length === 1); await shot(lia, '9b-fantasias');
  await abre(lia); assert.equal(await lia.locator('#alvos button').count(), 1); assert.ok(await lia.evaluate(() => document.querySelector('#ferramentas').inert)); await lia.click('#abrir');
  ok('quem tem o lápis fantasia todos; quem espera só se fantasia');

  // S Pen: palma primeiro, depois a caneta com o botão lateral apertado.
  const antes = await ink(theo);
  const s = await theo.evaluate(() => {
    const f = document.querySelector('#folha'), r = document.querySelector('.janela').getBoundingClientRect();
    const ev = (t, id, tipo, x, y, o = {}) => f.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: tipo, clientX: r.x + r.width * x, clientY: r.y + r.height * y, bubbles: true, cancelable: true, buttons: 1, button: t === 'pointermove' ? -1 : 0, ...o }));
    ev('pointerdown', 50, 'touch', 0.8, 0.9); ev('pointermove', 50, 'touch', 0.82, 0.92);
    ev('pointerdown', 60, 'pen', 0.3, 0.4, { button: 2, buttons: 2 });
    for (let i = 1; i < 20; i++) ev('pointermove', 60, 'pen', 0.3 + i * 0.02, 0.4, { buttons: 2 });
    ev('pointerup', 60, 'pen', 0.68, 0.4, { buttons: 0 });
    ev('pointerdown', 51, 'touch', 0.5, 0.8); ev('pointermove', 51, 'touch', 0.6, 0.8); ev('pointerup', 51, 'touch', 0.6, 0.8);
    return f.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
  });
  assert.equal(s, false); await theo.waitForTimeout(300);
  const comCaneta = await ink(theo); assert.ok(comCaneta > antes + 500); assert.equal(await ink(nina), comCaneta);
  await theo.click('#desfazer'); await theo.waitForTimeout(250); assert.equal(await ink(theo), antes); assert.equal(await ink(nina), antes);
  ok('a caneta vence a palma da mão, e o botão da S Pen não atrapalha');

  await theo.context().setOffline(true); await theo.evaluate(() => 0); await theo.context().setOffline(false);
  await theo.reload(); await theo.click('#entrar'); await theo.waitForSelector('#sala:not([hidden])');
  await videoOk(theo, 2); await videoOk(nina, 2);
  assert.equal(await theo.locator('.janela').count(), 3); assert.match(await theo.textContent('#faixaTexto'), /sua vez/);
  assert.equal(await ink(theo), await ink(nina));
  assert.ok(await nina.locator('#tchau').isHidden());
  ok('recarregar a página devolve o lugar, a vez, o desenho e o vídeo');

  await abre(nina); await nina.click('#adulto'); assert.equal(await nina.locator('#painel[open]').count(), 0);
  await hold(nina); await nina.waitForSelector('#painel[open]'); await nina.waitForTimeout(400); await shot(nina, '10-adulto');
  await nina.click('#painel >> text=20 s'); await nina.click('#painel >> text=Voltar ao desenho');
  await theo.waitForFunction(() => /Termina/.test(document.querySelector('#faixaTexto').textContent), null, { timeout: 14000 }); await shot(theo, '11-acabando');
  await lia.waitForFunction(() => /sua vez/.test(document.querySelector('#faixaTexto').textContent), null, { timeout: 14000 });
  ok('toque curto não abre o painel; tempo ajustado; a vez passa sozinha');

  await hold(nina); await nina.click('#painel >> text=Todos juntos'); await nina.waitForTimeout(200);
  await scribble(lia, 0.4); await scribble(theo, 0.7);
  assert.equal(await ink(lia), await ink(theo));
  await nina.locator('.pessoa', { hasText: 'Theo' }).getByText('Silenciar').click(); await theo.waitForSelector('#mic.desligado', { state: 'attached' });
  await nina.locator('.pessoa', { hasText: 'Lia' }).getByText('Remover').click(); await lia.waitForSelector('#fim:not([hidden])');
  await theo.waitForSelector('#tchau:not([hidden])'); assert.match(await theo.textContent('#tchau h2'), /^Tchau, Lia!$/); await theo.waitForTimeout(1100); await shot(theo, '13-tchau');
  await theo.click('#tchau'); await theo.waitForSelector('#tchau', { state: 'hidden' }); ok('quem sai ganha um tchauzinho, e um toque fecha');
  const late = await person('Zé', { width: 390, height: 700 });
  await late.goto(link); await late.fill('#nome', 'Zé'); await late.click('#entrar');
  await late.waitForFunction(() => /trancada/.test(document.querySelector('#recado').textContent));
  ok('modo livre, silenciar, remover e trancar');

  await nina.click('#painel >> text=Encerrar para todos');
  for (const p of [nina, theo]) { await p.waitForSelector('#fim:not([hidden])'); await p.waitForFunction(() => document.querySelector('#obra').naturalWidth === 1200); }
  await nina.waitForTimeout(900); await shot(nina, '14-tchauzinho'); await nina.waitForSelector('#tchau', { state: 'hidden' }); await shot(nina, '12-fim');
  const [dl] = await Promise.all([nina.waitForEvent('download'), nina.click('#salvar')]);
  assert.equal(dl.suggestedFilename(), 'lapis-voador.png');
  ok('encerrar mostra o desenho e salva a imagem');
  assert.deepEqual(errors, []);
  ok('nenhum erro no console');
} catch (e) { console.error('FALHOU', e, errors); process.exitCode = 1; } finally { await browser.close(); server.kill(); }
