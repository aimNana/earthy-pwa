/**
 * 12 Earthy organic mood characters (harmonized palette), pure DOM SVG builder,
 * and 5-minute smart replacement rule for multiple daily mood check-ins.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
export const FIVE_MINUTES_MS = 5 * 60 * 1000;

export const MOOD_CATALOG = [
  { id: 'happy', label: 'Felice', color: '#E2A6A2' },
  { id: 'excited', label: 'Entusiasta', color: '#E5C16C' },
  { id: 'peaceful', label: 'Serena', color: '#BCC76A' },
  { id: 'calm', label: 'Tranquilla', color: '#C7D4C0' },
  { id: 'tired', label: 'Stanca', color: '#D4CEBE' },
  { id: 'sleepy', label: 'Assonnata', color: '#B3C2BF' },
  { id: 'sad', label: 'Giù', color: '#9AB2BC' },
  { id: 'anxious', label: 'Ansiosa', color: '#C5A9B8' },
  { id: 'stressed', label: 'Stressata', color: '#C97B63' },
  { id: 'irritable', label: 'Irritabile', color: '#922935' },
  { id: 'disappointed', label: 'Delusa', color: '#DFC686' },
  { id: 'numb', label: 'Apatica', color: '#D6C2CC' }
];

const MOOD_BY_ID = new Map(MOOD_CATALOG.map((m) => [m.id, m]));
const MOOD_BY_LABEL = new Map(MOOD_CATALOG.map((m) => [m.label.toLowerCase(), m]));

export function getMoodMeta(idOrLabel) {
  if (!idOrLabel) return null;
  return MOOD_BY_ID.get(idOrLabel) || MOOD_BY_LABEL.get(String(idOrLabel).toLowerCase()) || null;
}

function el(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function strokePath(d, stroke = '#132605', width = 2.4, linejoin = 'round') {
  return el('path', {
    d,
    fill: 'none',
    stroke,
    'stroke-width': width,
    'stroke-linecap': 'round',
    'stroke-linejoin': linejoin
  });
}

export function createMoodSvg(moodId, size = 72) {
  const svg = el('svg', {
    width: size,
    height: size,
    viewBox: '0 0 72 72',
    fill: 'none',
    'aria-hidden': 'true'
  });

  switch (moodId) {
    case 'happy':
      svg.append(
        el('path', {
          d: 'M36 60C21 55 10 42 10 27C10 17 18 11 26.5 11C31.5 11 34.4 13.8 36 16.5C37.6 13.8 40.5 11 45.5 11C54 11 62 17 62 27C62 42 51 55 36 60Z',
          fill: '#E2A6A2'
        }),
        strokePath('M23 30L27 32.5L23 35'),
        strokePath('M49 30L45 32.5L49 35'),
        strokePath('M32 34C32 36.8 34 38.5 36 38.5C38 38.5 40 36.8 40 34')
      );
      break;
    case 'excited':
      svg.append(
        el('path', {
          d: 'M12 42C12 24 22 14 36 14C50 14 60 24 60 42C60 54 50 58 36 58C22 58 12 54 12 42Z',
          fill: '#E5C16C'
        }),
        strokePath('M23 32L28 34.5L23 37'),
        strokePath('M49 32L44 34.5L49 37'),
        strokePath('M31 40H41')
      );
      break;
    case 'peaceful':
      svg.append(
        el('path', {
          d: 'M14 48C14 55 19 59 25 56C28 54 31 59 36 59C41 59 44 54 47 56C53 59 58 55 58 48V35C58 21 48 13 36 13C24 13 14 21 14 35V48Z',
          fill: '#BCC76A'
        }),
        strokePath('M22 33C23.5 36 27.5 36 29 33'),
        strokePath('M43 33C44.5 36 48.5 36 50 33'),
        strokePath('M32.5 36.5C33.8 39 38.2 39 39.5 36.5')
      );
      break;
    case 'calm':
      svg.append(
        el('path', {
          d: 'M16 37C16 20 25 12 36 12C47 12 56 20 56 37C56 52 47 60 36 60C25 60 16 52 16 37Z',
          fill: '#C7D4C0'
        }),
        el('circle', { cx: 28, cy: 34, r: 2.3, fill: '#132605' }),
        el('circle', { cx: 44, cy: 34, r: 2.3, fill: '#132605' }),
        strokePath('M32 41.5H40')
      );
      break;
    case 'tired':
      svg.append(
        el('path', {
          d: 'M10 38C10 24 21 17 36 17C51 17 62 24 62 38C62 51 51 56 36 56C21 56 10 51 10 38Z',
          fill: '#D4CEBE'
        }),
        strokePath('M21 34L29 31.5', '#132605', 2.3),
        strokePath('M51 34L43 31.5', '#132605', 2.3),
        strokePath('M31 41.5H41', '#132605', 2.3)
      );
      break;
    case 'sleepy':
      svg.append(
        el('rect', { x: 13, y: 16, width: 46, height: 40, rx: 18, fill: '#B3C2BF' }),
        el('circle', { cx: 27, cy: 33, r: 4, stroke: '#132605', 'stroke-width': 2 }),
        strokePath('M23 32H31', '#132605', 2),
        el('circle', { cx: 45, cy: 33, r: 4, stroke: '#132605', 'stroke-width': 2 }),
        strokePath('M41 32H49', '#132605', 2),
        strokePath('M32 43H40', '#132605', 2.2)
      );
      break;
    case 'sad':
      svg.append(
        el('path', {
          d: 'M14 40C14 23 23 15 36 15C49 15 58 23 58 40C58 53 49 58 36 58C23 58 14 53 14 40Z',
          fill: '#9AB2BC'
        }),
        strokePath('M26 32V36'),
        strokePath('M46 32V36'),
        strokePath('M26 39V48', '#F7ECCD', 2.5),
        strokePath('M46 39V48', '#F7ECCD', 2.5),
        strokePath('M33 35.5H39', '#132605', 2.3)
      );
      break;
    case 'anxious':
      svg.append(
        el('path', {
          d: 'M36 13C42 13 46 16 49 18C54 19 59 24 58 31C61 36 59 44 54 48C53 54 46 58 39 57C34 60 27 58 23 54C16 53 12 46 14 39C11 33 14 25 20 22C22 16 29 13 36 13Z',
          fill: '#C5A9B8'
        }),
        el('circle', { cx: 27, cy: 33, r: 4.2, fill: '#FCF7EA', stroke: '#132605', 'stroke-width': 2 }),
        el('circle', { cx: 27, cy: 33, r: 1.5, fill: '#132605' }),
        el('circle', { cx: 45, cy: 33, r: 4.2, fill: '#FCF7EA', stroke: '#132605', 'stroke-width': 2 }),
        el('circle', { cx: 45, cy: 33, r: 1.5, fill: '#132605' }),
        strokePath('M31.5 43H40.5', '#132605', 2.3)
      );
      break;
    case 'stressed':
      svg.append(
        el('circle', { cx: 17, cy: 24, r: 7, fill: '#C97B63' }),
        el('circle', { cx: 55, cy: 24, r: 7, fill: '#C97B63' }),
        el('rect', { x: 13, y: 17, width: 46, height: 40, rx: 20, fill: '#C97B63' }),
        el('circle', { cx: 27, cy: 33, r: 4.5, stroke: '#132605', 'stroke-width': 2 }),
        el('circle', { cx: 27, cy: 33, r: 1.5, fill: '#132605' }),
        el('circle', { cx: 45, cy: 33, r: 4.5, stroke: '#132605', 'stroke-width': 2 }),
        el('circle', { cx: 45, cy: 33, r: 1.5, fill: '#132605' }),
        strokePath('M24 44L28 41.5L32 44L36 41.5L40 44L44 41.5L48 44', '#132605', 2.1)
      );
      break;
    case 'irritable':
      svg.append(
        el('path', {
          d: 'M14 40C14 29 17 18 22 13L29 22L36 12L43 22L50 13C55 18 58 29 58 40C58 53 49 59 36 59C23 59 14 53 14 40Z',
          fill: '#922935'
        }),
        strokePath('M22 31L31 35', '#F7ECCD', 2.5),
        strokePath('M50 31L41 35', '#F7ECCD', 2.5),
        el('circle', { cx: 27, cy: 37, r: 2.2, fill: '#F7ECCD' }),
        el('circle', { cx: 45, cy: 37, r: 2.2, fill: '#F7ECCD' }),
        strokePath('M31 46C33 43 39 43 41 46', '#F7ECCD', 2.4)
      );
      break;
    case 'disappointed':
      svg.append(
        el('path', {
          d: 'M12 37C12 24 22 15 36 15C50 15 60 24 60 37C60 49 50 57 36 57C22 57 12 49 12 37Z',
          fill: '#DFC686'
        }),
        strokePath('M22 33C24 31 28 31 30 33', '#132605', 2.3),
        strokePath('M42 33C44 31 48 31 50 33', '#132605', 2.3),
        strokePath('M29 44C32 40.5 40 40.5 43 44', '#132605', 2.4)
      );
      break;
    case 'numb':
    default:
      svg.append(
        el('path', {
          d: 'M14 23C14 16 21 15 28 17C33 18.5 39 18.5 44 17C51 15 58 16 58 23V48C58 55 50 58 43 56C38 54.5 34 54.5 29 56C22 58 14 55 14 48V23Z',
          fill: '#D6C2CC'
        }),
        el('circle', { cx: 27, cy: 34, r: 4, stroke: '#132605', 'stroke-width': 2 }),
        el('circle', { cx: 45, cy: 34, r: 4, stroke: '#132605', 'stroke-width': 2 }),
        strokePath('M32 44H40', '#132605', 2.3)
      );
      break;
  }

  return svg;
}

/**
 * Records a mood on a day entry:
 * - If the previous mood was recorded <= 5 minutes ago, replaces it (fixes accidental taps).
 * - Otherwise appends the new mood with timestamp so daily shifts are preserved.
 */
export function recordMoodWithFiveMinRule(existingDay = {}, moodId, nowMs = Date.now()) {
  const meta = getMoodMeta(moodId);
  if (!meta) throw new Error(`Mood non riconosciuto: ${moodId}`);

  const prevLogs = Array.isArray(existingDay?.moodLogs) ? existingDay.moodLogs.map((m) => ({ ...m })) : [];
  const lastLog = prevLogs[prevLogs.length - 1] || null;
  let replaced = false;

  if (lastLog && typeof lastLog.at === 'number' && nowMs >= lastLog.at && nowMs - lastLog.at <= FIVE_MINUTES_MS) {
    prevLogs[prevLogs.length - 1] = { moodId: meta.id, label: meta.label, at: nowMs };
    replaced = true;
  } else {
    prevLogs.push({ moodId: meta.id, label: meta.label, at: nowMs });
  }

  const nextMoodLabels = [...new Set(prevLogs.map((m) => m.label))];
  const dayEntry = {
    flow: existingDay?.flow || 'none',
    energy: existingDay?.energy || '',
    symptoms: Array.isArray(existingDay?.symptoms) ? [...existingDay.symptoms] : [],
    moods: nextMoodLabels,
    moodLogs: prevLogs,
    note: existingDay?.note || ''
  };

  return { dayEntry, replaced, meta };
}

export function getLatestDayMood(dayEntry) {
  if (!dayEntry) return null;
  if (Array.isArray(dayEntry.moodLogs) && dayEntry.moodLogs.length > 0) {
    const last = dayEntry.moodLogs[dayEntry.moodLogs.length - 1];
    const meta = getMoodMeta(last.moodId || last.label);
    return meta ? { ...meta, at: last.at } : null;
  }
  if (Array.isArray(dayEntry.moods) && dayEntry.moods.length > 0) {
    const lastLabel = dayEntry.moods[dayEntry.moods.length - 1];
    const meta = getMoodMeta(lastLabel);
    return meta ? { ...meta, at: null } : { id: 'peaceful', label: lastLabel, color: '#BCC76A', at: null };
  }
  return null;
}

export function formatMoodTime(atMs) {
  if (!atMs) return '';
  return new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' }).format(new Date(atMs));
}
