// Bichos, adesivos e ícones: tudo recorte de papel em SVG, desenhado para este app.
const eye = (x, y, r = 7) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><g class="pupila"><circle cx="${x}" cy="${y}" r="${r * 0.62}" fill="#2a1238"/><circle cx="${x + r * 0.22}" cy="${y - r * 0.24}" r="${r * 0.2}" fill="#fff"/></g>`;

export const ANIMALS = {
  capivara: { label: 'Capivara', svg: `
    <path d="M22 24q-6-14 6-15 10 0 11 13zM78 24q6-14-6-15-10 0-11 13z" fill="#7d4524"/>
    <path d="M18 44Q17 17 50 16q33 1 32 28l3 28q1 23-35 23T15 72z" fill="#b56f3c"/>
    <path d="M27 63q3-13 23-13t23 13l2 14q-1 13-25 13T25 77z" fill="#d79a62"/>
    <path d="M37 58q5-5 9 0l-2 6q-5 2-7-6zM63 58q-5-5-9 0l2 6q5 2 7-6z" fill="#4a2413"/>
    <path d="M50 68v7m-11 1q11 8 22 0" stroke="#4a2413" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    ${eye(29, 42, 6.5)}${eye(71, 42, 6.5)}` },
  onca: { label: 'Onça', svg: `
    <circle cx="20" cy="23" r="14" fill="#e59a1c"/><circle cx="80" cy="23" r="14" fill="#e59a1c"/>
    <circle cx="20" cy="23" r="7" fill="#2a1238"/><circle cx="80" cy="23" r="7" fill="#2a1238"/>
    <path d="M12 54Q10 15 50 14t38 40q0 40-38 40T12 54z" fill="#ffbf2b"/>
    <path d="M38 23q4-6 7 0t-7 0zM55 20q6-3 7 4t-7-4zM46 32q4-4 8 0t-8 0zM17 50q6-2 5 5t-5-5zM19 64q6-2 6 5t-6-5zM83 50q-6-2-5 5t5-5zM81 64q-6-2-6 5t6-5zM27 30q5-4 6 2t-6-2zM73 30q-5-4-6 2t6-2z" fill="#a04e16" stroke="#a04e16" stroke-width="2.4"/>
    <ellipse cx="50" cy="73" rx="22" ry="16" fill="#fff3d4"/>
    <path d="M41 61h18l-9 10z" fill="#e2506a" stroke="#e2506a" stroke-width="3" stroke-linejoin="round"/>
    <path d="M50 71v6m-11-1q5 7 11 1 6 6 11-1" stroke="#2a1238" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    ${eye(33, 47, 8)}${eye(67, 47, 8)}` },
  sapo: { label: 'Sapo', svg: `
    <circle cx="27" cy="28" r="18" fill="#6cbf3a"/><circle cx="73" cy="28" r="18" fill="#6cbf3a"/>
    <path d="M6 62q2-34 44-34t44 34q-2 32-44 32T6 62z" fill="#6cbf3a"/>
    <path d="M14 72q36 24 72 0-6 20-36 20T14 72z" fill="#d6ef94"/>
    <path d="M15 64q35 24 70 0" stroke="#1d5a2b" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="44" cy="52" r="2.2" fill="#1d5a2b"/><circle cx="56" cy="52" r="2.2" fill="#1d5a2b"/>
    <circle cx="19" cy="58" r="5" fill="#f2647a"/><circle cx="81" cy="58" r="5" fill="#f2647a"/>
    ${eye(27, 27, 11)}${eye(73, 27, 11)}` },
  arara: { label: 'Arara', svg: `
    <path d="M44 16Q38 2 27 6q7 3 8 13zM52 14Q53-1 41 0q6 5 4 15zM58 16Q66 3 56 0q3 7-3 15z" fill="#ffc52e"/>
    <path d="M12 58Q10 12 50 12t38 46q0 37-38 37T12 58z" fill="#e23c40"/>
    <path d="M14 70q8 24 36 25 28-1 36-25-6 12-20 12H34q-14 0-20-12z" fill="#2f7fe0"/>
    <path d="M17 52q0-19 17-19 12 0 14 16 0 18-15 19-16-1-16-16zM83 52q0-19-17-19-12 0-14 16 0 18 15 19 16-1 16-16z" fill="#fff6ea"/>
    <path d="M34 50q2-13 16-13t16 13q1 14-16 34-17-20-16-34z" fill="#2a1238"/>
    <path d="M42 45q8-7 13-1" stroke="#7a5c8c" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    ${eye(27, 49, 7)}${eye(73, 49, 7)}` },
  tatu: { label: 'Tatu', svg: `
    <path d="M27 34Q14 8 25 4q14 5 14 26zM73 34Q86 8 75 4 61 9 61 30z" fill="#c98f86"/>
    <path d="M28 29Q21 13 26 10q7 5 8 18zM72 29q7-16 2-19-7 5-8 18z" fill="#f4c0b4"/>
    <path d="M14 48q2-30 36-30t36 30q-1 22-18 32-8 15-18 15T32 80Q15 70 14 48z" fill="#d9a79b"/>
    <path d="M17 41q4-23 33-23t33 23q-33-13-66 0z" fill="#8f6a86"/>
    <path d="M24 32q26-9 52 0M35 22q15-4 30 0" stroke="#c7a3bd" stroke-width="3" fill="none" stroke-linecap="round"/>
    <ellipse cx="50" cy="83" rx="9" ry="7" fill="#5c3350"/>
    <path d="M37 71q13 8 26 0" stroke="#5c3350" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${eye(32, 53, 7.5)}${eye(68, 53, 7.5)}` },
  preguica: { label: 'Preguiça', svg: `
    <path d="M8 55Q6 11 50 11t42 44q0 40-42 40T8 55z" fill="#8c7456"/>
    <path d="M36 14l6-9 4 8 6-10 4 10 8-6 0 10z" fill="#8c7456"/>
    <path d="M17 57q0-31 33-31t33 31q-2 30-33 30T17 57z" fill="#f0dcb4"/>
    <path d="M42 46q-7-9-17-4-11 7-11 20 15 2 24-5 6-5 4-11zM58 46q7-9 17-4 11 7 11 20-15 2-24-5-6-5-4-11z" fill="#5a4632"/>
    <ellipse cx="50" cy="62" rx="8" ry="5.6" fill="#2a1238"/>
    <path d="M33 72q17 13 34 0" stroke="#5a4632" stroke-width="3.6" fill="none" stroke-linecap="round"/>
    ${eye(33, 50, 6.2)}${eye(67, 50, 6.2)}` },
};
export const animal = (k) => `<svg viewBox="0 -2 100 100" aria-hidden="true">${(ANIMALS[k] ?? ANIMALS.capivara).svg}</svg>`;

// Adesivos: coordenadas de -50 a 50; cada camada é [cor, caminho].
export const STICKERS = {
  estrela: ['Estrela', [['#ffc52e', 'M0-46 13-15 46-13 21 9 29 42 0 24-29 42-21 9-46-13-13-15z']]],
  coracao: ['Coração', [['#f2415f', 'M0 42Q-48 8-45-17-41-41-20-39-6-37 0-22 6-37 20-39 41-41 45-17 48 8 0 42z']]],
  coroa: ['Coroa', [['#ffc52e', 'M-44 30-48-22-24-2 0-36 24-2 48-22 44 30z'], ['#f2415f', 'M-7 14a7 7 0 1 0 14 0 7 7 0 1 0-14 0'], ['#2fb5a8', 'M-31 16a5 5 0 1 0 10 0 5 5 0 1 0-10 0M21 16a5 5 0 1 0 10 0 5 5 0 1 0-10 0']]],
  bigode: ['Bigode', [['#5a2f1c', 'M0-8Q-12-22-26-10-36 0-49-10-47 18-22 18-6 17 0 5 6 17 22 18 47 18 49-10 36 0 26-10 12-22 0-8z']]],
  oculos: ['Óculos', [['#8a5cf0', 'M-48-16h40q4 6 16 0h40v14q-3 22-22 22T5 2h-10q-2 18-21 18T-48-2z'], ['#c9f0ff', 'M-41-9h28v7q-2 15-14 15t-14-15zM13-9h28v7q-2 15-14 15t-14-15z']]],
  folha: ['Folha', [['#4fa33a', 'M-40 40Q-48-34 42-44 40 46-28 32z'], ['#c9ec7e', 'M-37 42-41 39 18-25 21-21z']]],
  festa: ['Chapéu de festa', [['#2fb5a8', 'M0-38 34 40Q0 52-34 40z'], ['#ffc52e', 'M-13-8 17 2 22 14-19 4zM-25 20 27 27 32 38-30 32z'], ['#f2647a', 'M-10-40a10 10 0 1 0 20 0 10 10 0 1 0-20 0']]],
  raio: ['Raio', [['#ff7a2f', 'M10-48-32 8-6 8-14 48 32-12 6-12z']]],
};
export const sticker = (k) => `<svg viewBox="-56 -56 112 112" aria-hidden="true">${STICKERS[k][1].map(([c, d], i) => `<path d="${d}" fill="${c}"${i ? '' : ' stroke="#fff" stroke-width="9" stroke-linejoin="round" paint-order="stroke"'}/>`).join('')}</svg>`;

const line = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICON = {
  mic: line('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
  micOff: line('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M3 3l18 18"/>'),
  cam: line('<rect x="3" y="6" width="12" height="12" rx="3"/><path d="m15 11 6-4v10l-6-4"/>'),
  camOff: line('<rect x="3" y="6" width="12" height="12" rx="3"/><path d="m15 11 6-4v10l-6-4M2 2l20 20"/>'),
  lock: line('<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  gruda: line('<circle cx="12" cy="14" r="7"/><path d="M9.500 13h.01M14.500 13h.01M10 17q2 1.500 4 0M5 7 3 5M12 4V2M19 7l2-2"/>'),
  seta: '<svg class="seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>',
  undo: line('<path d="M8 5 4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3"/>'),
  pass: line('<path d="M4 17C6 8 13 6 19 9M14 4l6 5-6 5"/>'),
  giz: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="m8 32 2-9L26 7q5-2 8 3 1 3-1 5L17 30z" fill="var(--tinta)"/><path d="m8 32 2-9 7 7z" fill="#fff"/><path d="m20 13 7 7M23 10l7 7" stroke="#2a1238" stroke-width="2"/></svg>',
  caneta: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13 17h14v17q-7 4-14 0z" fill="#fff"/><path d="m14 17 3-7h6l3 7z" fill="#cfc4dc"/><path d="M18 10q0-6 2-6t2 6z" fill="var(--tinta)"/><path d="M13 23h14v5H13z" fill="var(--tinta)"/></svg>',
  arcoiris: '<svg viewBox="0 0 40 40" fill="none" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path d="M5 31a15 15 0 0 1 30 0" stroke="#f2415f"/><path d="M9.500 31a10.500 10.500 0 0 1 21 0" stroke="#ffc52e"/><path d="M14 31a6 6 0 0 1 12 0" stroke="#4c9bf5"/></svg>',
  borracha: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="m6 25 9 9h8l12-12q2-3 0-5l-9-9q-3-2-5 0z" fill="#ff9eb0"/><path d="m6 25 9 9h8l3-3-14-14-6 5q-1 2 0 3z" fill="#fff"/></svg>',
};

export const PENCIL = `<svg viewBox="0 0 220 60" aria-hidden="true">
  <path d="M46 8h132v44H46L6 30z" fill="#ffe0ae"/><path d="M6 30l15-8v16z" fill="var(--tinta,#ffc52e)"/>
  <path d="M46 8q8 7 0 15 8 7 0 14 8 8 0 15h132V8z" fill="var(--tinta,#ffc52e)"/><path d="M50 23h128v14H50q4-7 0-14z" fill="#fff" opacity=".38"/>
  <path d="M172 8h14v44h-14z" fill="#fff"/><path d="M186 8h14q14 4 14 22t-14 22h-14z" fill="#8a5cf0"/></svg>`;

const leaf = (x, y, r, s, c, v) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0Q-46-60-34-130-20-190 0-220 22-190 35-130 46-60 0 0z" fill="${c}"/><path d="M0-6V-196M0-50l-24-20M0-50l24-20M0-90l-26-22M0-90l26-22M0-130l-20-20M0-130l20-20" stroke="${v}" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
export const foliage = (kind) => {
  const back = kind === 'fundo';
  const [c, v] = back ? ['#1c7a55', '#14614a'] : ['#0f4f41', '#0a3d34'];
  let out = '';
  for (let i = 0; i < 13; i++) {
    const x = i * 128 - 40, k = (i * 7) % 5;
    out += leaf(x + (back ? 64 : 0), 330, (k - 2) * 17, (back ? 1.12 : 0.74) + k * 0.06, c, v);
  }
  return `<svg class="mato ${kind}" viewBox="0 0 1440 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${out}<path d="M0 ${back ? 262 : 268}q180-34 360 0t360 0 360 0 360 0v60H0z" fill="${c}"/></svg>`;
};
