// Gera a arte animada do README a partir dos desenhos do jogo: node docs/arte.mjs
import { writeFileSync } from 'node:fs';
import { ANIMALS, STICKERS, PENCIL } from '../public/art.js';
const calmo = '@media(prefers-reduced-motion:reduce){*{animation:none!important}}';
const salva = (n, w, h, css, corpo, y = 0) => writeFileSync(new URL(`imagens/${n}.svg`, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${y} ${w} ${h - y}"><style>${css}${calmo}</style>${corpo}</svg>\n`);

const cores = ['#f2647a', '#2fb5a8', '#8a5cf0', '#4c9bf5', '#1c7a55', '#ffc52e'];
salva('bichos', 1200, 200,
  '.b{animation:b 2.6s ease-in-out infinite alternate}@keyframes b{0%{transform:translateY(9px)}100%{transform:translateY(-7px)}}.pupila{animation:o 5s ease-in-out infinite}@keyframes o{0%,30%,100%{transform:none}40%,60%{transform:translateX(2.4px)}70%,90%{transform:translateX(-2.4px)}}',
  Object.values(ANIMALS).map((a, i) => `<rect x="${i * 202}" width="190" height="200" rx="${26 + (i % 3) * 5}" fill="${cores[i]}"/><g transform="translate(${i * 202 + 30} 36) scale(1.3)"><g class="b" style="animation-delay:${-i * .7}s">${a.svg}</g></g>`).join(''));

salva('adesivos', 1200, 130,
  '.a{animation:a 2.2s ease-in-out infinite alternate}@keyframes a{0%{transform:rotate(-9deg)}100%{transform:rotate(9deg)}}',
  `<rect width="1200" height="130" rx="30" fill="#0f4f41"/>${Object.values(STICKERS).map(([, c], i) => `<g transform="translate(${89 + i * 146} 65) scale(.86)"><g class="a" style="animation-delay:${-i * .5}s">${c.map(([f, d], j) => `<path d="${d}" fill="${f}"${j ? '' : ' stroke="#fff" stroke-width="9" stroke-linejoin="round" paint-order="stroke"'}/>`).join('')}</g></g>`).join('')}`);

const risco = 'M20 74C180 10 300 96 440 60S600 -6 640 44 560 104 610 66 860 20 960 60';
salva('risco', 1200, 120,
  '.r{stroke-dasharray:100;animation:r 6s ease-in-out infinite}@keyframes r{0%{stroke-dashoffset:100}60%,92%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}.l{offset-path:path("' + risco + '");offset-rotate:0deg;offset-distance:100%;animation:l 6s ease-in-out infinite}@keyframes l{0%{offset-distance:0%}60%,100%{offset-distance:100%}}',
  `<path class="r" pathLength="100" d="${risco}" fill="none" stroke="#ffc52e" stroke-width="11" stroke-linecap="round"/><g class="l"><g transform="rotate(-24) scale(.8) translate(-6 -30)">${PENCIL.replace(/<\/?svg[^>]*>/g, '').replaceAll('var(--tinta,#ffc52e)', '#f2647a')}</g></g>`, -50);
