import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const exportDir = resolve(rootDir, 'figma-export');
const iconsOutDir = resolve(exportDir, '01-icone-e-vettori');
const screensOutDir = resolve(exportDir, '02-nuovi-componenti-e-schermate');

mkdirSync(iconsOutDir, { recursive: true });
mkdirSync(screensOutDir, { recursive: true });

const C = {
  bg: '#F7ECCD',
  surface: '#FCF7EA',
  surface2: '#EFE2BC',
  border: '#D8CCA8',
  text: '#132605',
  muted: '#465735',
  menstrual: '#922935',
  menstrualSoft: '#EDD2D0',
  follicular: '#BCC76A',
  follicularSoft: '#E8EBC1',
  ovulation: '#E2A6A2',
  ovulationSoft: '#F4DFDA',
  luteal: '#132605',
  lutealSoft: '#D8DEC9'
};

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function wrapSvg(width, height, body, viewBox = `0 0 ${width} ${height}`) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${viewBox}" fill="none">\n${body}\n</svg>\n`;
}

function closeXMarkup(cx, cy, size = 34) {
  const r = size / 2;
  const halfCross = 4;
  return [
    `  <g id="Button/CloseX">`,
    `    <circle cx="${cx}" cy="${cy}" r="${r - 0.5}" fill="${C.surface}" stroke="${C.border}" stroke-width="1"/>`,
    `    <path d="M ${cx - halfCross} ${cy - halfCross} L ${cx + halfCross} ${cy + halfCross} M ${cx + halfCross} ${cy - halfCross} L ${cx - halfCross} ${cy + halfCross}" stroke="${C.text}" stroke-width="1.8" stroke-linecap="round"/>`,
    `  </g>`
  ].join('\n');
}

function pillButton(x, y, w, h, label, { bg = C.text, fg = C.bg, stroke = null, fontSize = 12, weight = 600, id = 'Button' } = {}) {
  const strokeAttr = stroke ? ` stroke="${stroke}" stroke-width="1"` : '';
  return [
    `  <g id="${esc(id)}">`,
    `    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${bg}"${strokeAttr}/>`,
    `    <text x="${x + w / 2}" y="${y + h / 2 + fontSize * 0.35}" text-anchor="middle" fill="${fg}" font-family="DM Sans" font-size="${fontSize}" font-weight="${weight}">${esc(label)}</text>`,
    `  </g>`
  ].join('\n');
}

/* ---------- 1. Standalone Icons & Vectors (01-icone-e-vettori) ---------- */

const MOOD_VECTOR_CONTENTS = {
  '01-felice': {
    label: 'Felice',
    inner: `<path d="M36 60C21 55 10 42 10 27C10 17 18 11 26.5 11C31.5 11 34.4 13.8 36 16.5C37.6 13.8 40.5 11 45.5 11C54 11 62 17 62 27C62 42 51 55 36 60Z" fill="#E2A6A2"/>
  <path d="M23 30L27 32.5L23 35" stroke="#132605" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M49 30L45 32.5L49 35" stroke="#132605" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M32 34C32 36.8 34 38.5 36 38.5C38 38.5 40 36.8 40 34" stroke="#132605" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  '02-entusiasta': {
    label: 'Entusiasta',
    inner: `<path d="M12 42C12 24 22 14 36 14C50 14 60 24 60 42C60 54 50 58 36 58C22 58 12 54 12 42Z" fill="#E5C16C"/>
  <path d="M23 32L28 34.5L23 37" stroke="#132605" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M49 32L44 34.5L49 37" stroke="#132605" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M31 40H41" stroke="#132605" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  '03-serena': {
    label: 'Serena',
    inner: `<path d="M14 48C14 55 19 59 25 56C28 54 31 59 36 59C41 59 44 54 47 56C53 59 58 55 58 48V35C58 21 48 13 36 13C24 13 14 21 14 35V48Z" fill="#BCC76A"/>
  <path d="M22 33C23.5 36 27.5 36 29 33" stroke="#132605" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M43 33C44.5 36 48.5 36 50 33" stroke="#132605" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M32.5 36.5C33.8 39 38.2 39 39.5 36.5" stroke="#132605" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  '04-tranquilla': {
    label: 'Tranquilla',
    inner: `<path d="M16 37C16 20 25 12 36 12C47 12 56 20 56 37C56 52 47 60 36 60C25 60 16 52 16 37Z" fill="#C7D4C0"/>
  <circle cx="28" cy="34" r="2.3" fill="#132605"/>
  <circle cx="44" cy="34" r="2.3" fill="#132605"/>
  <path d="M32 41.5H40" stroke="#132605" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  '05-stanca': {
    label: 'Stanca',
    inner: `<path d="M10 38C10 24 21 17 36 17C51 17 62 24 62 38C62 51 51 56 36 56C21 56 10 51 10 38Z" fill="#D4CEBE"/>
  <path d="M21 34L29 31.5" stroke="#132605" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M51 34L43 31.5" stroke="#132605" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M31 41.5H41" stroke="#132605" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  '06-assonnata': {
    label: 'Assonnata',
    inner: `<rect x="13" y="16" width="46" height="40" rx="18" fill="#B3C2BF"/>
  <circle cx="27" cy="33" r="4" stroke="#132605" stroke-width="2"/>
  <path d="M23 32H31" stroke="#132605" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="45" cy="33" r="4" stroke="#132605" stroke-width="2"/>
  <path d="M41 32H49" stroke="#132605" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M32 43H40" stroke="#132605" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  '07-giu': {
    label: 'Giu',
    inner: `<path d="M14 40C14 23 23 15 36 15C49 15 58 23 58 40C58 53 49 58 36 58C23 58 14 53 14 40Z" fill="#9AB2BC"/>
  <path d="M26 32V36" stroke="#132605" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M46 32V36" stroke="#132605" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M26 39V48" stroke="#F7ECCD" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M46 39V48" stroke="#F7ECCD" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M33 35.5H39" stroke="#132605" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  '08-ansiosa': {
    label: 'Ansiosa',
    inner: `<path d="M36 13C42 13 46 16 49 18C54 19 59 24 58 31C61 36 59 44 54 48C53 54 46 58 39 57C34 60 27 58 23 54C16 53 12 46 14 39C11 33 14 25 20 22C22 16 29 13 36 13Z" fill="#C5A9B8"/>
  <circle cx="27" cy="33" r="4.2" fill="#FCF7EA" stroke="#132605" stroke-width="2"/>
  <circle cx="27" cy="33" r="1.5" fill="#132605"/>
  <circle cx="45" cy="33" r="4.2" fill="#FCF7EA" stroke="#132605" stroke-width="2"/>
  <circle cx="45" cy="33" r="1.5" fill="#132605"/>
  <path d="M31.5 43H40.5" stroke="#132605" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  '09-stressata': {
    label: 'Stressata',
    inner: `<circle cx="17" cy="24" r="7" fill="#C97B63"/>
  <circle cx="55" cy="24" r="7" fill="#C97B63"/>
  <rect x="13" y="17" width="46" height="40" rx="20" fill="#C97B63"/>
  <circle cx="27" cy="33" r="4.5" stroke="#132605" stroke-width="2"/>
  <circle cx="27" cy="33" r="1.5" fill="#132605"/>
  <circle cx="45" cy="33" r="4.5" stroke="#132605" stroke-width="2"/>
  <circle cx="45" cy="33" r="1.5" fill="#132605"/>
  <path d="M24 44L28 41.5L32 44L36 41.5L40 44L44 41.5L48 44" stroke="#132605" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  '10-irritabile': {
    label: 'Irritabile',
    inner: `<path d="M14 40C14 29 17 18 22 13L29 22L36 12L43 22L50 13C55 18 58 29 58 40C58 53 49 59 36 59C23 59 14 53 14 40Z" fill="#922935"/>
  <path d="M22 31L31 35" stroke="#F7ECCD" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M50 31L41 35" stroke="#F7ECCD" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="27" cy="37" r="2.2" fill="#F7ECCD"/>
  <circle cx="45" cy="37" r="2.2" fill="#F7ECCD"/>
  <path d="M31 46C33 43 39 43 41 46" stroke="#F7ECCD" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  '11-delusa': {
    label: 'Delusa',
    inner: `<path d="M12 37C12 24 22 15 36 15C50 15 60 24 60 37C60 49 50 57 36 57C22 57 12 49 12 37Z" fill="#DFC686"/>
  <path d="M22 33C24 31 28 31 30 33" stroke="#132605" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M42 33C44 31 48 31 50 33" stroke="#132605" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M29 44C32 40.5 40 40.5 43 44" stroke="#132605" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  '12-apatica': {
    label: 'Apatica',
    inner: `<path d="M14 23C14 16 21 15 28 17C33 18.5 39 18.5 44 17C51 15 58 16 58 23V48C58 55 50 58 43 56C38 54.5 34 54.5 29 56C22 58 14 55 14 48V23Z" fill="#D6C2CC"/>
  <circle cx="27" cy="34" r="4" stroke="#132605" stroke-width="2"/>
  <circle cx="45" cy="34" r="4" stroke="#132605" stroke-width="2"/>
  <path d="M32 44H40" stroke="#132605" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`
  }
};

function exportStandaloneIcons() {
  // Logo normalized to 64x64 with 512 viewBox
  const rawLogo = readFileSync(resolve(rootDir, 'icons/icon.svg'), 'utf8');
  const logo64 = rawLogo.replace('width="512" height="512"', 'width="64" height="64"');
  writeFileSync(resolve(iconsOutDir, 'logo-earthy.svg'), logo64);

  const files = {
    'button-close-x-34.svg': wrapSvg(34, 34, closeXMarkup(17, 17, 34)),
    'button-calendar-34.svg': wrapSvg(
      34,
      34,
      `  <g id="Button/Calendar">
    <circle cx="17" cy="17" r="16.5" fill="${C.surface}" stroke="${C.border}" stroke-width="1"/>
    <g transform="translate(9 9)">
      <rect x="2" y="3" width="12" height="11" rx="2.5" stroke="${C.text}" stroke-width="1.5"/>
      <path d="M2 6.5H14M5.5 1.8V4M10.5 1.8V4" stroke="${C.text}" stroke-width="1.5" stroke-linecap="round"/>
    </g>
  </g>`
    ),
    'badge-install-phone-32.svg': wrapSvg(
      32,
      32,
      `  <g id="Badge/InstallPhone">
    <rect x="0" y="0" width="32" height="32" rx="10" fill="${C.surface}"/>
    <g transform="translate(7 7)">
      <rect x="4.5" y="1.8" width="9" height="14.4" rx="2.2" stroke="${C.text}" stroke-width="1.5"/>
      <path d="M9 5.5V10.5M9 10.5L6.8 8.3M9 10.5L11.2 8.3" stroke="${C.text}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
  </g>`
    ),
    'icon-nav-oggi.svg': wrapSvg(
      20,
      20,
      `  <circle cx="10" cy="10" r="6.8" stroke="${C.text}" stroke-width="1.8"/>`
    ),
    'icon-nav-consigli.svg': wrapSvg(
      20,
      20,
      `  <path d="M10 2.8L11.7 8.3L17.2 10L11.7 11.7L10 17.2L8.3 11.7L2.8 10L8.3 8.3L10 2.8Z" stroke="${C.text}" stroke-width="1.6" stroke-linejoin="round"/>`
    ),
    'icon-nav-analisi.svg': wrapSvg(
      20,
      20,
      `  <path d="M4 16V10M10 16V5M16 16V7.5" stroke="${C.text}" stroke-width="1.8" stroke-linecap="round"/>`
    ),
    'icon-tip-eat.svg': wrapSvg(
      20,
      20,
      `  <path d="M4 15.5C10.5 15.5 16 10 16 4C9.5 4 4 9.5 4 15.5Z" stroke="${C.text}" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M4 15.5L11.5 8" stroke="${C.text}" stroke-width="1.5" stroke-linecap="round"/>`
    ),
    'icon-tip-move.svg': wrapSvg(
      20,
      20,
      `  <path d="M2.5 11H5.5L8 5.5L12 14.5L14.5 11H17.5" stroke="${C.text}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`
    ),
    'icon-tip-do.svg': wrapSvg(
      20,
      20,
      `  <path d="M10 3L11.8 8.2L17 10L11.8 11.8L10 17L8.2 11.8L3 10L8.2 8.2L10 3Z" stroke="${C.text}" stroke-width="1.5" stroke-linejoin="round"/>`
    ),
    'icon-menu-profile.svg': wrapSvg(
      18,
      18,
      `  <circle cx="9" cy="6" r="3" stroke="${C.text}" stroke-width="1.5"/>
  <path d="M3.5 15C3.5 12.2 6 10.5 9 10.5C12 10.5 14.5 12.2 14.5 15" stroke="${C.text}" stroke-width="1.5" stroke-linecap="round"/>`
    ),
    'icon-menu-cycle.svg': wrapSvg(
      18,
      18,
      `  <path d="M3 5H15M3 9H15M3 13H15" stroke="${C.text}" stroke-width="1.5" stroke-linecap="round"/>
  <circle cx="7" cy="5" r="1.5" fill="${C.surface}" stroke="${C.text}" stroke-width="1.4"/>
  <circle cx="12" cy="9" r="1.5" fill="${C.surface}" stroke="${C.text}" stroke-width="1.4"/>
  <circle cx="8" cy="13" r="1.5" fill="${C.surface}" stroke="${C.text}" stroke-width="1.4"/>`
    ),
    'icon-menu-pin.svg': wrapSvg(
      18,
      18,
      `  <path d="M9 2.2L14.5 4.5V8.8C14.5 12.2 12.1 15 9 16C5.9 15 3.5 12.2 3.5 8.8V4.5L9 2.2Z" stroke="${C.text}" stroke-width="1.5" stroke-linejoin="round"/>`
    ),
    'icon-menu-backup.svg': wrapSvg(
      18,
      18,
      `  <path d="M9 3V11M9 11L6 8M9 11L12 8" stroke="${C.text}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M3.5 12.5V14.5H14.5V12.5" stroke="${C.text}" stroke-width="1.5" stroke-linecap="round"/>`
    ),
    'icon-menu-install.svg': wrapSvg(
      18,
      18,
      `  <rect x="4.5" y="1.8" width="9" height="14.4" rx="2.2" stroke="${C.text}" stroke-width="1.5"/>
  <path d="M9 5.5V10.5M9 10.5L6.8 8.3M9 10.5L11.2 8.3" stroke="${C.text}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`
    ),
    'icon-menu-lock.svg': wrapSvg(
      18,
      18,
      `  <rect x="4" y="8" width="10" height="7" rx="2" stroke="${C.text}" stroke-width="1.5"/>
  <path d="M6.5 8V5.8C6.5 4.3 7.6 3.2 9 3.2C10.4 3.2 11.5 4.3 11.5 5.8V8" stroke="${C.text}" stroke-width="1.5"/>`
    ),
    'icon-menu-delete.svg': wrapSvg(
      18,
      18,
      `  <path d="M3.5 5H14.5M7 5V3.2H11V5M5.5 5L6.2 14.5H11.8L12.5 5" stroke="${C.menstrual}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`
    )
  };

  for (const [slug, data] of Object.entries(MOOD_VECTOR_CONTENTS)) {
    files[`mood-${slug}.svg`] = wrapSvg(72, 72, `  <g id="Mood/${data.label}">\n  ${data.inner}\n  </g>`);
  }

  for (const [filename, content] of Object.entries(files)) {
    writeFileSync(resolve(iconsOutDir, filename), content);
  }
  return Object.keys(files).length + 1;
}

/* ---------- 2. New & Updated UI Components / Modals / Artboard ---------- */

function buildBannerMarkup(ox = 0, oy = 0) {
  return `  <g id="Banner · Installa PWA" transform="translate(${ox} ${oy})">
    <rect x="0.5" y="0.5" width="350" height="55" rx="18" fill="${C.follicularSoft}" stroke="${C.follicular}" stroke-width="1"/>
    <g id="Icon Badge" transform="translate(12 12)">
      <rect x="0" y="0" width="32" height="32" rx="10" fill="${C.surface}"/>
      <g transform="translate(7 7)">
        <rect x="4.5" y="1.8" width="9" height="14.4" rx="2.2" stroke="${C.text}" stroke-width="1.5"/>
        <path d="M9 5.5V10.5M9 10.5L6.8 8.3M9 10.5L11.2 8.3" stroke="${C.text}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
    </g>
    <text x="54" y="25" fill="${C.text}" font-family="DM Sans" font-size="13" font-weight="600">Installa Earthy</text>
    <text x="54" y="40" fill="${C.muted}" font-family="DM Sans" font-size="11" font-weight="400">App a schermo intero e offline</text>
    ${pillButton(242, 14, 68, 28, 'Installa', { bg: C.text, fg: C.bg, fontSize: 11, id: 'Install Pill' })}
    <path d="M324 23L332 31M332 23L324 31" stroke="${C.muted}" stroke-width="1.6" stroke-linecap="round"/>
  </g>`;
}

function gaussian(x, mu, sigma) {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z);
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function buildSmoothPath(points) {
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const midX = ((prev.x + curr.x) / 2).toFixed(1);
    d += ` Q ${prev.x.toFixed(1)} ${prev.y.toFixed(1)} ${midX} ${((prev.y + curr.y) / 2).toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

function buildHormoneCardMarkup(ox = 0, oy = 0) {
  const totalLen = 28;
  const lutealLen = 14;
  const ovulDay = 14;
  const periodLen = 5;
  const activeDay = 22;

  const padX = 10;
  const topY = 22;
  const baseY = 92;
  const plotW = 300;
  const plotH = baseY - topY;
  const dayToX = (d) => padX + ((d - 1) / (totalLen - 1)) * plotW;

  const estPts = [];
  const progPts = [];
  const lhPts = [];
  for (let d = 1; d <= totalLen; d++) {
    const x = dayToX(d);
    const e = clamp(0.1 + 0.88 * gaussian(d, ovulDay - 1.2, 3.08) + 0.44 * gaussian(d, ovulDay + lutealLen * 0.48, 3.5), 0.08, 0.96);
    const p = clamp(0.06 + (d <= ovulDay ? 0.06 : 0.9 * gaussian(d, ovulDay + lutealLen * 0.52, 3.78)), 0.06, 0.96);
    const lh = clamp(0.06 + 0.92 * gaussian(d, ovulDay, 1.15), 0.06, 0.98);
    estPts.push({ x, y: baseY - e * plotH });
    progPts.push({ x, y: baseY - p * plotH });
    lhPts.push({ x, y: baseY - lh * plotH });
  }

  const markerX = dayToX(activeDay);
  const activeP = clamp(0.06 + 0.9 * gaussian(activeDay, ovulDay + lutealLen * 0.52, 3.78), 0.06, 0.96);
  const dotY = baseY - activeP * plotH;

  const bands = [
    { key: 'menstrual', start: 1, end: 5, fill: C.menstrualSoft, active: false },
    { key: 'follicular', start: 6, end: 12, fill: C.follicularSoft, active: false },
    { key: 'ovulation', start: 13, end: 15, fill: C.ovulationSoft, active: false },
    { key: 'luteal', start: 16, end: 28, fill: C.lutealSoft, active: true }
  ];

  const bandSvg = [];
  for (let i = 0; i < bands.length; i++) {
    const b = bands[i];
    const x1 = i === 0 ? padX : (dayToX(bands[i - 1].end) + dayToX(b.start)) / 2;
    const x2 = i === bands.length - 1 ? 310 : (dayToX(b.end) + dayToX(bands[i + 1].start)) / 2;
    bandSvg.push(
      `      <rect x="${x1.toFixed(1)}" y="${topY}" width="${(x2 - x1).toFixed(1)}" height="${plotH}" fill="${b.fill}" fill-opacity="${b.active ? '0.88' : '0.45'}"/>`
    );
    if (i > 0) {
      bandSvg.push(
        `      <line x1="${x1.toFixed(1)}" y1="${topY}" x2="${x1.toFixed(1)}" y2="${baseY}" stroke="${C.border}" stroke-width="1" stroke-dasharray="2 3"/>`
      );
    }
  }

  function phaseChip(x, y, w, label, range, dotColor, isActive) {
    const bg = isActive ? C.lutealSoft : C.bg;
    const stroke = isActive ? C.luteal : C.border;
    return `    <g id="Chip/${esc(label)}" transform="translate(${x} ${y})">
      <rect x="0.5" y="0.5" width="${w - 1}" height="41" rx="12" fill="${bg}" stroke="${stroke}" stroke-width="1"/>
      <circle cx="13" cy="14" r="4.5" fill="${dotColor}"/>
      <text x="23" y="18" fill="${C.text}" font-family="DM Sans" font-size="11.5" font-weight="700">${esc(label)}</text>
      <text x="9" y="33" fill="${C.muted}" font-family="DM Sans" font-size="11" font-weight="600">${esc(range)}</text>
    </g>`;
  }

  return `  <g id="Card · Ormoni nel ciclo" transform="translate(${ox} ${oy})">
    <rect x="0.5" y="0.5" width="350" height="303" rx="24" fill="${C.surface}" stroke="${C.border}" stroke-width="1"/>
    <text x="19" y="35" fill="${C.text}" font-family="Playfair Display" font-size="18" font-weight="700">Ormoni nel ciclo</text>
    ${pillButton(226, 17, 106, 22, 'Progesterone ↑', { bg: C.lutealSoft, fg: C.text, fontSize: 10.5, weight: 700, id: 'Status Pill' })}
    <text x="19" y="54" fill="${C.muted}" font-family="DM Sans" font-size="11.5" font-weight="400">Intero ciclo (G1–G28) · Oggi sei al Giorno 22</text>

    <g id="Hormone Chart SVG" transform="translate(19 64)">
${bandSvg.join('\n')}
      <line x1="10" y1="92" x2="310" y2="92" stroke="${C.border}" stroke-width="1"/>
      <path d="${buildSmoothPath(lhPts)}" stroke="${C.ovulation}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="${buildSmoothPath(estPts)}" stroke="${C.follicular}" stroke-width="2.8" stroke-linecap="round"/>
      <path d="${buildSmoothPath(progPts)}" stroke="${C.luteal}" stroke-width="2.8" stroke-linecap="round"/>
      <line x1="${markerX.toFixed(1)}" y1="20" x2="${markerX.toFixed(1)}" y2="94" stroke="${C.menstrual}" stroke-width="1.6" stroke-dasharray="4 3"/>
      <circle cx="${markerX.toFixed(1)}" cy="${dotY.toFixed(1)}" r="4.5" fill="${C.bg}" stroke="${C.text}" stroke-width="2.2"/>
      <rect x="${(markerX - 33).toFixed(1)}" y="3" width="66" height="15" rx="7.5" fill="${C.menstrual}"/>
      <text x="${markerX.toFixed(1)}" y="13.5" text-anchor="middle" fill="${C.bg}" font-family="DM Sans" font-size="9.5" font-weight="700">Oggi · G22</text>
      <line x1="${dayToX(1).toFixed(1)}" y1="92" x2="${dayToX(1).toFixed(1)}" y2="95" stroke="${C.muted}" stroke-width="1"/>
      <text x="${dayToX(1).toFixed(1)}" y="107" text-anchor="start" fill="${C.muted}" font-family="DM Sans" font-size="10" font-weight="600">G1</text>
      <line x1="${dayToX(periodLen).toFixed(1)}" y1="92" x2="${dayToX(periodLen).toFixed(1)}" y2="95" stroke="${C.muted}" stroke-width="1"/>
      <text x="${dayToX(periodLen).toFixed(1)}" y="107" text-anchor="middle" fill="${C.muted}" font-family="DM Sans" font-size="10" font-weight="600">G5</text>
      <line x1="${dayToX(ovulDay).toFixed(1)}" y1="92" x2="${dayToX(ovulDay).toFixed(1)}" y2="95" stroke="${C.muted}" stroke-width="1"/>
      <text x="${dayToX(ovulDay).toFixed(1)}" y="107" text-anchor="middle" fill="${C.muted}" font-family="DM Sans" font-size="10" font-weight="600">G14</text>
      <line x1="${dayToX(totalLen).toFixed(1)}" y1="92" x2="${dayToX(totalLen).toFixed(1)}" y2="95" stroke="${C.muted}" stroke-width="1"/>
      <text x="${dayToX(totalLen).toFixed(1)}" y="107" text-anchor="end" fill="${C.muted}" font-family="DM Sans" font-size="10" font-weight="600">G28</text>
    </g>

    <g id="Phase Range Strip" transform="translate(19 188)">
${phaseChip(0, 0, 153, 'Mestr.', 'G1–5', C.menstrual, false)}
${phaseChip(160, 0, 153, 'Follic.', 'G6–12', C.follicular, false)}
${phaseChip(0, 48, 153, 'Ovul.', 'G13–15', C.ovulation, false)}
${phaseChip(160, 48, 153, 'Luteale', 'G16–28', C.luteal, true)}
    </g>

    <g id="Legend" transform="translate(19 286)">
      <circle cx="4" cy="0" r="4" fill="${C.follicular}"/>
      <text x="13" y="4" fill="${C.muted}" font-family="DM Sans" font-size="11.5">Estrogeni</text>
      <circle cx="80" cy="0" r="4" fill="${C.luteal}"/>
      <text x="89" y="4" fill="${C.muted}" font-family="DM Sans" font-size="11.5">Progesterone</text>
      <circle cx="177" cy="0" r="4" fill="${C.ovulation}"/>
      <text x="186" y="4" fill="${C.muted}" font-family="DM Sans" font-size="11.5">Picco LH</text>
    </g>
  </g>`;
}

function buildConsigliContextMarkup(ox = 0, oy = 0) {
  return `  <g id="Card · Personalizzato su oggi" transform="translate(${ox} ${oy})">
    <rect x="0.5" y="0.5" width="350" height="195" rx="24" fill="${C.surface}" stroke="${C.border}" stroke-width="1"/>
    <text x="19" y="32" fill="${C.muted}" font-family="DM Sans" font-size="11" font-weight="700" letter-spacing="0.6">PERSONALIZZATO SU OGGI</text>
    ${pillButton(218, 16, 114, 24, '↩ Torna a Luteale', { bg: C.surface2, fg: C.text, stroke: C.border, fontSize: 10.5, weight: 600, id: 'Button/TornaFase' })}

    <g id="Active Signals" transform="translate(19 52)">
      <g id="Mood/Serena">
        <rect x="0.5" y="0.5" width="82" height="29" rx="14.5" fill="${C.follicularSoft}" stroke="${C.follicular}" stroke-width="1"/>
        <g transform="translate(9 6.5) scale(0.22)">
          ${MOOD_VECTOR_CONTENTS['03-serena'].inner}
        </g>
        <text x="31" y="19" fill="${C.text}" font-family="DM Sans" font-size="12" font-weight="600">Serena</text>
      </g>
      <g id="Mood/Tranquilla" transform="translate(89 0)">
        <rect x="0.5" y="0.5" width="99" height="29" rx="14.5" fill="${C.follicularSoft}" stroke="${C.follicular}" stroke-width="1"/>
        <g transform="translate(9 6.5) scale(0.22)">
          ${MOOD_VECTOR_CONTENTS['04-tranquilla'].inner}
        </g>
        <text x="31" y="19" fill="${C.text}" font-family="DM Sans" font-size="12" font-weight="600">Tranquilla</text>
      </g>
      ${pillButton(195, 0, 86, 30, 'Stanchezza', { bg: C.text, fg: C.bg, fontSize: 11.5, weight: 600, id: 'Chip/Stanchezza' })}
      ${pillButton(0, 37, 74, 30, 'Gonfiore', { bg: C.text, fg: C.bg, fontSize: 11.5, weight: 600, id: 'Chip/Gonfiore' })}
    </g>

    <text x="19" y="142" fill="${C.muted}" font-family="DM Sans" font-size="12.5" font-weight="400">Oggi hai registrato Serena, Tranquilla, Stanchezza,</text>
    <text x="19" y="160" fill="${C.muted}" font-family="DM Sans" font-size="12.5" font-weight="400">Gonfiore: i suggerimenti qui sotto sono stati</text>
    <text x="19" y="178" fill="${C.muted}" font-family="DM Sans" font-size="12.5" font-weight="400">calibrati su come ti senti.</text>
  </g>`;
}

function buildCalendarHeaderMarkup(ox = 0, oy = 0) {
  return `  <g id="Header Calendario" transform="translate(${ox} ${oy})">
    <text x="0" y="26" fill="${C.text}" font-family="Playfair Display" font-size="22" font-weight="700">Calendario</text>
    ${pillButton(252, 4, 53, 29, 'Oggi', { bg: C.surface2, fg: C.text, stroke: C.border, fontSize: 12, weight: 600, id: 'Button/Oggi' })}
${closeXMarkup(334, 20, 34)}
  </g>`;
}

function buildMenuInstallItemMarkup(ox = 0, oy = 0) {
  return `  <g id="Item/Installa come app" transform="translate(${ox} ${oy})">
    <rect x="0" y="0" width="222" height="36" rx="12" fill="none"/>
    <g transform="translate(10 9.5)">
      <rect x="4.5" y="1.8" width="9" height="14.4" rx="2.2" stroke="${C.text}" stroke-width="1.5"/>
      <path d="M9 5.5V10.5M9 10.5L6.8 8.3M9 10.5L11.2 8.3" stroke="${C.text}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <text x="37" y="22.5" fill="${C.text}" font-family="DM Sans" font-size="13" font-weight="600">Installa come app</text>
    <rect x="174" y="9" width="38" height="18" rx="9" fill="${C.surface2}"/>
    <text x="193" y="21.5" text-anchor="middle" fill="${C.muted}" font-family="DM Sans" font-size="10.5" font-weight="700">PWA</text>
  </g>`;
}

function buildProfileModalMarkup(ox = 0, oy = 0) {
  return `  <g id="Modal · Nome e profilo" transform="translate(${ox} ${oy})">
    <rect x="0.5" y="0.5" width="350" height="317" rx="24" fill="${C.surface}" stroke="${C.border}" stroke-width="1"/>
    <text x="19" y="37" fill="${C.text}" font-family="Playfair Display" font-size="19" font-weight="700">Nome e profilo</text>
${closeXMarkup(315, 31, 34)}

    <g id="Profile Preview" transform="translate(19 58)">
      <rect x="0.5" y="0.5" width="312" height="63" rx="16" fill="${C.bg}" stroke="${C.border}" stroke-width="1"/>
      <circle cx="33" cy="32" r="21" fill="${C.text}"/>
      <text x="33" y="38" text-anchor="middle" fill="${C.bg}" font-family="Playfair Display" font-size="18" font-weight="700">D</text>
      <text x="65" y="27" fill="${C.muted}" font-family="DM Sans" font-size="12">Il tuo nome personalizza i saluti e</text>
      <text x="65" y="44" fill="${C.muted}" font-family="DM Sans" font-size="12">compare come iniziale in alto.</text>
    </g>

    <text x="19" y="143" fill="${C.muted}" font-family="DM Sans" font-size="11" font-weight="700" letter-spacing="0.5">COME VUOI ESSERE CHIAMAΤΑ</text>
    <rect x="19.5" y="151.5" width="311" height="38" rx="13" fill="${C.bg}" stroke="${C.border}" stroke-width="1.3"/>
    <text x="31" y="175" fill="${C.text}" font-family="DM Sans" font-size="14" font-weight="500">Domiziana</text>

    <g id="Mood Toggle Row" transform="translate(19 201)">
      <rect x="0.5" y="0.5" width="312" height="53" rx="14" fill="${C.bg}" stroke="${C.border}" stroke-width="1"/>
      <text x="13" y="23" fill="${C.text}" font-family="DM Sans" font-size="13" font-weight="700">Check-in mood all’apertura</text>
      <text x="13" y="40" fill="${C.muted}" font-family="DM Sans" font-size="11">Chiede come ti senti al primo avvio del giorno</text>
      <rect x="278" y="16" width="20" height="20" rx="5" fill="${C.text}"/>
      <path d="M283 26L286.5 29.5L293 22.5" stroke="${C.bg}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </g>

    <line x1="19" y1="264" x2="331" y2="264" stroke="${C.border}" stroke-width="1"/>
    ${pillButton(210, 273, 122, 34, 'Salva profilo', { bg: C.text, fg: C.bg, fontSize: 12.5, weight: 600, id: 'Button/SalvaProfilo' })}
  </g>`;
}

function buildCycleSettingsModalMarkup(ox = 0, oy = 0) {
  function settingNumRow(y, title, help, val) {
    return `    <g transform="translate(19 ${y})">
      <line x1="0" y1="0" x2="312" y2="0" stroke="${C.border}" stroke-width="1"/>
      <text x="0" y="23" fill="${C.text}" font-family="DM Sans" font-size="13" font-weight="700">${esc(title)}</text>
      <text x="0" y="40" fill="${C.muted}" font-family="DM Sans" font-size="11.5">${esc(help)}</text>
      <rect x="248" y="12" width="64" height="34" rx="12" fill="${C.bg}" stroke="${C.border}" stroke-width="1.3"/>
      <text x="280" y="34" text-anchor="middle" fill="${C.text}" font-family="DM Sans" font-size="14" font-weight="600">${esc(val)}</text>
    </g>`;
  }

  return `  <g id="Modal · Ciclo e tag sintomi" transform="translate(${ox} ${oy})">
    <rect x="0.5" y="0.5" width="350" height="351" rx="24" fill="${C.surface}" stroke="${C.border}" stroke-width="1"/>
    <text x="19" y="37" fill="${C.text}" font-family="Playfair Display" font-size="19" font-weight="700">Ciclo e tag sintomi</text>
${closeXMarkup(315, 31, 34)}

    <g transform="translate(19 62)">
      <text x="0" y="16" fill="${C.text}" font-family="DM Sans" font-size="13" font-weight="700">Cicli registrati</text>
      <text x="0" y="33" fill="${C.muted}" font-family="DM Sans" font-size="11.5">4 cicli nello storico</text>
      ${pillButton(196, 6, 116, 31, 'Inserisci passati', { bg: C.surface2, fg: C.text, stroke: C.border, fontSize: 11.5, weight: 600, id: 'Button/Passati' })}
    </g>

${settingNumRow(112, 'Fase luteale stimata (giorni)', 'Di solito tra 12 e 15 giorni', '14')}
${settingNumRow(170, 'Durata ciclo predefinita', 'Usata solo prima di avere 2 cicli', '28')}
${settingNumRow(228, 'Durata flusso predefinita', 'Giorni stimati di mestruazione', '5')}

    <g transform="translate(19 286)">
      <line x1="0" y1="0" x2="312" y2="0" stroke="${C.border}" stroke-width="1"/>
      <text x="0" y="23" fill="${C.text}" font-family="DM Sans" font-size="13" font-weight="700">Sintomi e stati d’animo</text>
      <text x="0" y="40" fill="${C.muted}" font-family="DM Sans" font-size="11.5">Aggiungi o nascondi tag</text>
      ${pillButton(212, 11, 100, 31, 'Gestisci tag', { bg: C.surface2, fg: C.text, stroke: C.border, fontSize: 11.5, weight: 600, id: 'Button/GestisciTag' })}
    </g>
  </g>`;
}

function buildPinModalMarkup(ox = 0, oy = 0) {
  return `  <g id="Modal · Privacy e PIN" transform="translate(${ox} ${oy})">
    <rect x="0.5" y="0.5" width="350" height="251" rx="24" fill="${C.surface}" stroke="${C.border}" stroke-width="1"/>
    <text x="19" y="37" fill="${C.text}" font-family="Playfair Display" font-size="19" font-weight="700">Privacy e PIN</text>
${closeXMarkup(315, 31, 34)}

    <g id="PIN Status Card" transform="translate(19 58)">
      <rect x="0.5" y="0.5" width="312" height="84" rx="16" fill="${C.bg}" stroke="${C.border}" stroke-width="1"/>
      <text x="14" y="26" fill="${C.text}" font-family="DM Sans" font-size="13.5" font-weight="700">PIN disattivato</text>
      <text x="14" y="46" fill="${C.muted}" font-family="DM Sans" font-size="12">Accesso diretto all’apertura. Puoi attivare un</text>
      <text x="14" y="63" fill="${C.muted}" font-family="DM Sans" font-size="12">PIN facoltativo per cifrare i dati con AES-GCM.</text>
    </g>

    ${pillButton(19, 155, 112, 33, 'Attiva PIN', { bg: C.text, fg: C.bg, fontSize: 12, weight: 600, id: 'Button/AttivaPIN' })}
    <text x="19" y="211" fill="${C.muted}" font-family="DM Sans" font-size="12">Nessun account, nessun tracker e nessuna richiesta</text>
    <text x="19" y="228" fill="${C.muted}" font-family="DM Sans" font-size="12">esterna: tutti i dati restano su questo dispositivo.</text>
  </g>`;
}

function buildBackupModalMarkup(ox = 0, oy = 0) {
  return `  <g id="Modal · Backup e Dati" transform="translate(${ox} ${oy})">
    <rect x="0.5" y="0.5" width="350" height="243" rx="24" fill="${C.surface}" stroke="${C.border}" stroke-width="1"/>
    <text x="19" y="37" fill="${C.text}" font-family="Playfair Display" font-size="19" font-weight="700">Backup e Dati</text>
${closeXMarkup(315, 31, 34)}

    <text x="19" y="72" fill="${C.muted}" font-family="DM Sans" font-size="12.5">Esporta una copia JSON protetta da password</text>
    <text x="19" y="90" fill="${C.muted}" font-family="DM Sans" font-size="12.5">prima di cambiare dispositivo o svuotare il browser.</text>

    ${pillButton(19, 112, 166, 34, 'Esporta backup cifrato', { bg: C.text, fg: C.bg, fontSize: 12, weight: 600, id: 'Button/Esporta' })}
    ${pillButton(193, 112, 134, 34, 'Importa backup', { bg: C.surface2, fg: C.text, stroke: C.border, fontSize: 12, weight: 600, id: 'Button/Importa' })}

    <line x1="19" y1="168" x2="331" y2="168" stroke="${C.border}" stroke-width="1"/>
    ${pillButton(19, 184, 182, 34, 'Elimina tutti i dati locali', { bg: C.menstrual, fg: C.bg, fontSize: 12, weight: 600, id: 'Button/Elimina' })}
  </g>`;
}

function buildInstallGuideModalMarkup(ox = 0, oy = 0) {
  return `  <g id="Modal · Installa Earthy" transform="translate(${ox} ${oy})">
    <rect x="0.5" y="0.5" width="350" height="245" rx="24" fill="${C.surface}" stroke="${C.border}" stroke-width="1"/>
    <text x="19" y="37" fill="${C.text}" font-family="Playfair Display" font-size="19" font-weight="700">Installa Earthy</text>
${closeXMarkup(315, 31, 34)}

    <text x="19" y="70" fill="${C.muted}" font-family="DM Sans" font-size="12">Su iPhone e iPad puoi aggiungere Earthy alla</text>
    <text x="19" y="86" fill="${C.muted}" font-family="DM Sans" font-size="12">schermata Home in 3 tocchi:</text>

    <text x="19" y="114" fill="${C.text}" font-family="DM Sans" font-size="12.5" font-weight="500">1. Apri questa pagina in Safari.</text>
    <text x="19" y="136" fill="${C.text}" font-family="DM Sans" font-size="12.5" font-weight="500">2. Tocca Condividi (quadrato con freccia).</text>
    <text x="19" y="158" fill="${C.text}" font-family="DM Sans" font-size="12.5" font-weight="500">3. Tocca “Aggiungi alla schermata Home”.</text>

    <line x1="19" y1="184" x2="331" y2="184" stroke="${C.border}" stroke-width="1"/>
    ${pillButton(231, 195, 100, 34, 'Ho capito', { bg: C.text, fg: C.bg, fontSize: 12.5, weight: 600, id: 'Button/HoCapito' })}
  </g>`;
}

function buildOptionsArtboardMarkup() {
  const height = 1310;
  return [
    `  <g id="09 · Impostazioni &amp; Opzioni">`,
    `    <rect x="0" y="0" width="390" height="${height}" rx="28" fill="${C.bg}"/>`,
    `    <text x="20" y="34" fill="${C.muted}" font-family="DM Sans" font-size="11" font-weight="700" letter-spacing="0.8">OPZIONI &amp; PRIVACY</text>`,
    `    <text x="20" y="58" fill="${C.text}" font-family="Playfair Display" font-size="22" font-weight="700">Schermate del menu</text>`,
    buildProfileModalMarkup(19.5, 76),
    buildCycleSettingsModalMarkup(19.5, 410),
    buildPinModalMarkup(19.5, 778),
    buildBackupModalMarkup(19.5, 1046),
    `  </g>`
  ].join('\n');
}

function exportScreenSvgs() {
  const screenFiles = {
    '01-banner-installa-pwa.svg': wrapSvg(351, 56, buildBannerMarkup(0, 0)),
    '02-card-ormoni-nel-ciclo.svg': wrapSvg(351, 304, buildHormoneCardMarkup(0, 0)),
    '03-card-consigli-contesto-multi-mood.svg': wrapSvg(351, 196, buildConsigliContextMarkup(0, 0)),
    '04-header-calendario-con-x.svg': wrapSvg(351, 40, buildCalendarHeaderMarkup(0, 0)),
    '05-menu-voce-installa-app.svg': wrapSvg(222, 36, buildMenuInstallItemMarkup(0, 0)),
    '06-modale-nome-e-profilo.svg': wrapSvg(351, 318, buildProfileModalMarkup(0, 0)),
    '07-modale-ciclo-e-tag.svg': wrapSvg(351, 352, buildCycleSettingsModalMarkup(0, 0)),
    '08-modale-privacy-e-pin.svg': wrapSvg(351, 252, buildPinModalMarkup(0, 0)),
    '09-modale-backup-e-dati.svg': wrapSvg(351, 244, buildBackupModalMarkup(0, 0)),
    '10-modale-guida-installa-pwa.svg': wrapSvg(351, 246, buildInstallGuideModalMarkup(0, 0)),
    '11-artboard-09-impostazioni-opzioni.svg': wrapSvg(390, 1310, buildOptionsArtboardMarkup())
  };

  for (const [filename, content] of Object.entries(screenFiles)) {
    writeFileSync(resolve(screensOutDir, filename), content);
  }
  return Object.keys(screenFiles).length;
}

const iconCount = exportStandaloneIcons();
const screenCount = exportScreenSvgs();

const readmeTxt = `EARTHY — PACCHETTO SVG PER FIGMA
=================================
Puoi trascinare qualsiasi file .svg direttamente dentro il tuo file Figma:
ogni elemento verra importato come vettori, forme e testi editabili.

1) 01-icone-e-vettori/ (${iconCount} file)
   - logo-earthy.svg, button-close-x-34.svg, button-calendar-34.svg, badge-install-phone-32.svg
   - icon-nav-*.svg (tab in basso), icon-tip-*.svg (Alimentazione, Movimento, Focus & Cura)
   - icon-menu-*.svg (tutte le icone del menu profilo)
   - mood-01..12-*.svg (tutti i 12 personaggi Mood)

2) 02-nuovi-componenti-e-schermate/ (${screenCount} file, dimensioni gia calibrate sul file Figma)
   - 01-banner-installa-pwa.svg
     -> Trascina dentro "03 · Home · Oggi" subito sotto l'Header.
   - 02-card-ormoni-nel-ciclo.svg
     -> Sostituisce la vecchia "Card · Curve Ormonali" in "03 · Home · Oggi".
   - 03-card-consigli-contesto-multi-mood.svg
     -> Sostituisce "Card · Personalizzato su oggi" in "04 · Consigli".
   - 04-header-calendario-con-x.svg
     -> Sostituisce l'Header di "06 · Calendario" con il tasto circolare X a destra.
   - 05-menu-voce-installa-app.svg
     -> Trascina dentro "Profile Dropdown Menu" in "08 · Menu Profilo" sotto "Backup cifrato".
   - 06..10-modale-*.svg
     -> Le singole finestre modali aggiornate con icona circolare X.
   - 11-artboard-09-impostazioni-opzioni.svg
     -> Nuovo artboard completo "09 · Impostazioni & Opzioni" da affiancare a destra di "08 · Menu Profilo".
`;

writeFileSync(resolve(exportDir, 'LEGGIMI.txt'), readmeTxt);
console.log(`Exported ${iconCount} icons/vectors + ${screenCount} components/screens into figma-export/`);
