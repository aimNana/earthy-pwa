import { BLEEDING_FLOWS, ENERGY_LEVELS, FLOW_LEVELS, getDayStatus } from './cycle-engine.js';
import { formatDateIT, formatMonthYearIT, getMonthGrid } from './dates.js';
import { createMoodSvg, formatMoodTime, getMoodMeta } from './moods.js';

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];

function hasAnyDayData(entry) {
  if (!entry) return false;
  return Boolean(
    (entry.flow && entry.flow !== 'none') ||
      entry.energy ||
      (entry.symptoms && entry.symptoms.length > 0) ||
      (entry.moods && entry.moods.length > 0) ||
      (entry.moodLogs && entry.moodLogs.length > 0) ||
      (entry.note && entry.note.trim().length > 0)
  );
}

export function renderCalendar(
  container,
  {
    year,
    month,
    todayISO,
    selectedISO,
    cycles,
    stats,
    days,
    onPrevMonth,
    onNextMonth,
    onGoToday,
    onSelectDay,
    onEditDay
  }
) {
  container.replaceChildren();

  // 1. Month Card
  const calCard = document.createElement('div');
  calCard.className = 'cal-surface-card';

  const header = document.createElement('div');
  header.className = 'cal-header';

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'btn btn-icon';
  prevBtn.setAttribute('aria-label', 'Mese precedente');
  prevBtn.textContent = '‹';
  prevBtn.addEventListener('click', onPrevMonth);

  const titleWrap = document.createElement('div');
  titleWrap.className = 'cal-title-wrap';
  const title = document.createElement('h2');
  title.className = 'cal-title';
  title.textContent = formatMonthYearIT(year, month);
  const todayBtn = document.createElement('button');
  todayBtn.type = 'button';
  todayBtn.className = 'btn btn-secondary btn-xs';
  todayBtn.textContent = 'Oggi';
  todayBtn.addEventListener('click', onGoToday);
  titleWrap.append(title, todayBtn);

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'btn btn-icon';
  nextBtn.setAttribute('aria-label', 'Mese successivo');
  nextBtn.textContent = '›';
  nextBtn.addEventListener('click', onNextMonth);

  header.append(prevBtn, titleWrap, nextBtn);
  calCard.appendChild(header);

  // Weekday headers
  const weekRow = document.createElement('div');
  weekRow.className = 'cal-weekdays';
  for (const w of WEEKDAYS) {
    const cell = document.createElement('div');
    cell.className = 'cal-weekday';
    cell.textContent = w;
    weekRow.appendChild(cell);
  }
  calCard.appendChild(weekRow);

  // Grid cells (clean single subtle dot per day with data)
  const grid = document.createElement('div');
  grid.className = 'cal-grid';

  const cells = getMonthGrid(year, month);
  for (const c of cells) {
    const status = getDayStatus(c.iso, cycles, stats, days, todayISO);
    const entry = days[c.iso];

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cal-cell';
    btn.dataset.phase = status.phase || 'none';
    btn.dataset.predicted = String(Boolean(status.isPredicted));
    btn.dataset.today = String(c.iso === todayISO);
    btn.dataset.selected = String(c.iso === selectedISO);
    btn.dataset.outside = String(!c.inCurrentMonth);
    btn.dataset.overdue = String(Boolean(status.isOverdue));

    const ariaParts = [formatDateIT(c.iso, 'full')];
    if (status.phaseLabel && status.hasHistory && !status.beforeHistory) {
      ariaParts.push(status.phaseLabel);
    }
    if (entry?.flow && entry.flow !== 'none') {
      ariaParts.push(`flusso ${entry.flow}`);
    }
    btn.setAttribute('aria-label', ariaParts.join(', '));
    btn.setAttribute('aria-pressed', String(c.iso === selectedISO));

    const num = document.createElement('span');
    num.className = 'cal-day-num';
    num.textContent = String(c.day);
    btn.appendChild(num);

    const dot = document.createElement('span');
    dot.className = 'cal-single-dot';
    dot.dataset.visible = String(hasAnyDayData(entry));
    btn.appendChild(dot);

    btn.addEventListener('click', () => onSelectDay(c.iso));
    grid.appendChild(btn);
  }
  calCard.appendChild(grid);

  // Compact Legend
  const legend = document.createElement('div');
  legend.className = 'cal-legend';
  const items = [
    { phase: 'menstrual', label: 'Mestr.', predicted: false },
    { phase: 'follicular', label: 'Follic.', predicted: false },
    { phase: 'ovulation', label: 'Ovul.', predicted: false },
    { phase: 'luteal', label: 'Luteale', predicted: false },
    { phase: 'menstrual', label: 'Previsto', predicted: true }
  ];
  for (const item of items) {
    const el = document.createElement('span');
    el.className = 'cal-legend-item';
    const swatch = document.createElement('span');
    swatch.className = 'cal-legend-swatch';
    swatch.dataset.phase = item.phase;
    swatch.dataset.predicted = String(item.predicted);
    const txt = document.createElement('span');
    txt.textContent = item.label;
    el.append(swatch, txt);
    legend.appendChild(el);
  }
  calCard.appendChild(legend);
  container.appendChild(calCard);

  // 2. Integrated Selected-Day Preview Card below grid
  const activeISO = selectedISO || todayISO;
  const selStatus = getDayStatus(activeISO, cycles, stats, days, todayISO);
  const selEntry = days[activeISO] || null;

  const detailCard = document.createElement('div');
  detailCard.className = 'cal-detail-card';

  const detHead = document.createElement('div');
  detHead.className = 'cal-detail-head';

  const detLeft = document.createElement('div');
  const detEyebrow = document.createElement('span');
  detEyebrow.className = 'eyebrow';
  detEyebrow.textContent = formatDateIT(activeISO, 'long');
  const detTitle = document.createElement('h2');
  detTitle.className = 'cal-detail-title';
  detTitle.textContent =
    selStatus.hasHistory && selStatus.cycleDay
      ? `Giorno ${selStatus.cycleDay} · ${selStatus.phaseLabel}`
      : selStatus.headline;
  detLeft.append(detEyebrow, detTitle);
  detHead.appendChild(detLeft);

  if (selStatus.hasHistory && selStatus.phase) {
    const badge = document.createElement('span');
    badge.className = 'phase-badge';
    badge.dataset.phase = selStatus.phase;
    badge.textContent = selStatus.isPredicted ? `${selStatus.phaseLabel} (prev.)` : selStatus.phaseLabel;
    detHead.appendChild(badge);
  }
  detailCard.appendChild(detHead);

  // Moods + Symptoms chips
  const signalsRow = document.createElement('div');
  signalsRow.className = 'chips-wrap';

  const moodEntries =
    Array.isArray(selEntry?.moodLogs) && selEntry.moodLogs.length > 0
      ? selEntry.moodLogs.map((m) => ({
          meta: getMoodMeta(m.moodId || m.label),
          label: m.label,
          time: formatMoodTime(m.at)
        }))
      : (selEntry?.moods || []).map((lbl) => ({
          meta: getMoodMeta(lbl),
          label: lbl,
          time: ''
        }));

  for (const m of moodEntries) {
    const pill = document.createElement('span');
    pill.className = 'mood-inline-pill';
    if (m.meta) {
      pill.appendChild(createMoodSvg(m.meta.id, 16));
    }
    const txt = document.createElement('span');
    txt.textContent = m.time ? `${m.label} (${m.time})` : m.label;
    pill.appendChild(txt);
    signalsRow.appendChild(pill);
  }

  for (const s of selEntry?.symptoms || []) {
    const chip = document.createElement('span');
    chip.className = 'chip-readonly';
    chip.textContent = s;
    signalsRow.appendChild(chip);
  }

  if (signalsRow.children.length > 0) {
    detailCard.appendChild(signalsRow);
  }

  // Note Box
  if (selEntry?.note && selEntry.note.trim().length > 0) {
    const noteBox = document.createElement('div');
    noteBox.className = 'cal-note-box';
    const noteLbl = document.createElement('span');
    noteLbl.className = 'eyebrow';
    noteLbl.textContent = 'Nota del giorno';
    const noteTxt = document.createElement('p');
    noteTxt.className = 'cal-note-text';
    noteTxt.textContent = selEntry.note.trim();
    noteBox.append(noteLbl, noteTxt);
    detailCard.appendChild(noteBox);
  }

  // Footer: flow/energy summary + Edit CTA
  const detFoot = document.createElement('div');
  detFoot.className = 'cal-detail-foot';

  const metaParts = [];
  if (selEntry?.flow && selEntry.flow !== 'none') {
    const fObj = FLOW_LEVELS.find((f) => f.id === selEntry.flow);
    metaParts.push(`Flusso: ${fObj ? fObj.label : selEntry.flow}`);
  } else {
    metaParts.push('Nessun flusso');
  }
  if (selEntry?.energy) {
    const eObj = ENERGY_LEVELS.find((e) => e.id === selEntry.energy);
    if (eObj) metaParts.push(`Energia: ${eObj.label}`);
  }

  const metaTxt = document.createElement('span');
  metaTxt.className = 'muted-copy';
  metaTxt.textContent = hasAnyDayData(selEntry)
    ? metaParts.join(' · ')
    : 'Nessun dato registrato per questo giorno';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'btn btn-primary btn-sm';
  editBtn.textContent = hasAnyDayData(selEntry) ? 'Modifica giorno' : '+ Aggiungi dati';
  editBtn.addEventListener('click', () => onEditDay(activeISO));

  detFoot.append(metaTxt, editBtn);
  detailCard.appendChild(detFoot);
  container.appendChild(detailCard);
}
