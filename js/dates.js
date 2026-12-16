/**
 * Location-agnostic calendar date helpers (YYYY-MM-DD).
 * Uses Temporal.PlainDate when natively available, with pure UTC day math fallback
 * so calendar dates never drift across timezones or DST transitions.
 */

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const HAS_TEMPORAL = typeof globalThis.Temporal !== 'undefined' && typeof globalThis.Temporal.PlainDate !== 'undefined';

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function isValidISO(iso) {
  if (typeof iso !== 'string') return false;
  const match = ISO_RE.exec(iso);
  if (!match) return false;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const check = new Date(Date.UTC(y, m - 1, d));
  return check.getUTCFullYear() === y && check.getUTCMonth() === m - 1 && check.getUTCDate() === d;
}

function parseParts(iso) {
  const match = ISO_RE.exec(iso);
  if (!match) throw new Error(`Data ISO non valida: ${iso}`);
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3])
  };
}

export function toISO(year, month, day) {
  return `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`;
}

export function todayISO() {
  if (HAS_TEMPORAL && globalThis.Temporal.Now?.plainDateISO) {
    return globalThis.Temporal.Now.plainDateISO().toString();
  }
  const now = new Date();
  return toISO(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function addDays(iso, days) {
  if (HAS_TEMPORAL) {
    return globalThis.Temporal.PlainDate.from(iso).add({ days }).toString();
  }
  const { year, month, day } = parseParts(iso);
  const dt = new Date(Date.UTC(year, month - 1, day + days));
  return toISO(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function diffDays(fromISO, toISOStr) {
  if (HAS_TEMPORAL) {
    const a = globalThis.Temporal.PlainDate.from(fromISO);
    const b = globalThis.Temporal.PlainDate.from(toISOStr);
    return a.until(b, { largestUnit: 'day' }).days;
  }
  const a = parseParts(fromISO);
  const b = parseParts(toISOStr);
  const msA = Date.UTC(a.year, a.month - 1, a.day);
  const msB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((msB - msA) / 86400000);
}

export function compareISO(a, b) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function getYearMonth(iso) {
  const { year, month } = parseParts(iso);
  return { year, month };
}

export function getDayNumber(iso) {
  return parseParts(iso).day;
}

export function formatDateIT(iso, style = 'medium') {
  if (!isValidISO(iso)) return '';
  const { year, month, day } = parseParts(iso);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const optsByStyle = {
    short: { day: 'numeric', month: 'short', timeZone: 'UTC' },
    medium: { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' },
    long: { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' },
    full: { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }
  };
  return new Intl.DateTimeFormat('it-IT', optsByStyle[style] || optsByStyle.medium).format(utcDate);
}

export function formatMonthYearIT(year, month) {
  const utcDate = new Date(Date.UTC(year, month - 1, 1));
  const raw = new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(utcDate);
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

/**
 * Returns a Monday-first calendar grid (35 or 42 cells) for a given year and 1-based month.
 */
export function getMonthGrid(year, month) {
  const firstDayUTC = new Date(Date.UTC(year, month - 1, 1));
  const jsWeekday = firstDayUTC.getUTCDay(); // 0=Sun..6=Sat
  const mondayOffset = (jsWeekday + 6) % 7; // 0=Mon..6=Sun
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const totalCells = mondayOffset + daysInMonth > 35 ? 42 : 35;

  const firstGridISO = addDays(toISO(year, month, 1), -mondayOffset);
  const cells = [];
  for (let i = 0; i < totalCells; i++) {
    const iso = addDays(firstGridISO, i);
    const parts = parseParts(iso);
    cells.push({
      iso,
      day: parts.day,
      inCurrentMonth: parts.year === year && parts.month === month
    });
  }
  return cells;
}
