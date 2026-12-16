import { PHASE_LABELS } from './cycle-engine.js';
import { addDays, formatDateIT, getYearMonth, todayISO } from './dates.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function makeKpiIcon(type) {
  const svg = svgEl('svg', { width: 20, height: 20, viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': 'true' });
  if (type === 'cycle') {
    svg.append(
      svgEl('circle', { cx: 10, cy: 10, r: 7, stroke: '#D8CCA8', 'stroke-width': 2.5 }),
      svgEl('path', { d: 'M10 3A7 7 0 0 1 17 10', stroke: '#132605', 'stroke-width': 2.5, 'stroke-linecap': 'round' }),
      svgEl('path', { d: 'M17 10A7 7 0 0 1 10 17', stroke: '#BCC76A', 'stroke-width': 2.5, 'stroke-linecap': 'round' })
    );
  } else {
    svg.append(
      svgEl('path', {
        d: 'M10 3C10 3 5 8.8 5 12.2C5 15 7.2 17 10 17C12.8 17 15 15 15 12.2C15 8.8 10 3 10 3Z',
        fill: '#EDD2D0',
        stroke: '#922935',
        'stroke-width': 1.6
      })
    );
  }
  return svg;
}

function makeStatusIcon(ok) {
  const svg = svgEl('svg', { width: 13, height: 13, viewBox: '0 0 14 14', fill: 'none', 'aria-hidden': 'true' });
  if (ok) {
    svg.append(
      svgEl('circle', { cx: 7, cy: 7, r: 6, fill: '#BCC76A' }),
      svgEl('path', {
        d: 'M4.3 7.2L6.1 9L9.8 5.2',
        stroke: '#132605',
        'stroke-width': 1.5,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      })
    );
  } else {
    svg.append(
      svgEl('path', { d: 'M7 2L12.5 11.5H1.5L7 2Z', fill: '#C97B63' }),
      svgEl('path', { d: 'M7 5.5V8M7 9.8V10', stroke: '#FCF7EA', 'stroke-width': 1.4, 'stroke-linecap': 'round' })
    );
  }
  return svg;
}

function buildInsightsBarChart(recent) {
  const wrap = document.createElement('div');
  wrap.className = 'insights-chart-wrap';

  const maxData = Math.max(45, ...recent.map((c) => c.length));
  const minVal = 15;
  const maxVal = Math.ceil(maxData / 5) * 5;
  const span = Math.max(10, maxVal - minVal);

  const plotRow = document.createElement('div');
  plotRow.className = 'insights-plot-row';

  // Y axis ticks
  const yAxis = document.createElement('div');
  yAxis.className = 'insights-yaxis';
  const step = Math.round(span / 3);
  for (const val of [maxVal, minVal + step * 2, minVal + step, minVal]) {
    const tick = document.createElement('span');
    tick.textContent = String(val);
    yAxis.appendChild(tick);
  }
  plotRow.appendChild(yAxis);

  // Bars & Band SVG
  const barsCol = document.createElement('div');
  barsCol.className = 'insights-bars-col';

  const svgW = 296;
  const svgH = 114;
  const baseline = 108;
  const topLine = 10;
  const chartH = baseline - topLine;

  const yForVal = (v) => baseline - (Math.max(minVal, Math.min(maxVal, v)) - minVal) / span * chartH;

  const svg = svgEl('svg', {
    viewBox: `0 0 ${svgW} ${svgH}`,
    class: 'cycle-chart-svg',
    role: 'img',
    'aria-label': 'Grafico durata cicli nel tempo con fascia tipica 21-35 giorni'
  });

  // Shaded typical range band (21..35 days)
  const bandTop = yForVal(35);
  const bandBottom = yForVal(21);
  svg.appendChild(
    svgEl('rect', {
      x: 0,
      y: bandTop.toFixed(1),
      width: svgW,
      height: Math.max(4, bandBottom - bandTop).toFixed(1),
      rx: 4,
      fill: '#EFE2BC',
      'fill-opacity': 0.8
    })
  );

  for (const tickVal of [maxVal, minVal + step * 2, minVal + step, minVal]) {
    const gy = yForVal(tickVal);
    svg.appendChild(
      svgEl('line', {
        x1: 0,
        y1: gy.toFixed(1),
        x2: svgW,
        y2: gy.toFixed(1),
        stroke: '#D8CCA8',
        'stroke-width': 0.9
      })
    );
  }

  const slotW = svgW / Math.max(1, recent.length);
  const barW = Math.min(28, slotW * 0.52);

  recent.forEach((c, idx) => {
    const isAtypical = c.length < 21 || c.length > 35 || c.isAutoOutlier || c.isExcluded;
    const yTop = yForVal(c.length);
    const barH = Math.max(8, baseline - yTop);
    const x = idx * slotW + (slotW - barW) / 2;

    svg.appendChild(
      svgEl('rect', {
        x: x.toFixed(1),
        y: yTop.toFixed(1),
        width: barW.toFixed(1),
        height: barH.toFixed(1),
        rx: 7,
        fill: isAtypical ? '#C97B63' : '#BCC76A',
        opacity: c.isExcluded ? 0.55 : 1
      })
    );
  });

  barsCol.appendChild(svg);

  // Values & Start Dates rows
  const valsRow = document.createElement('div');
  valsRow.className = 'insights-x-row';
  const datesRow = document.createElement('div');
  datesRow.className = 'insights-x-row';

  for (const c of recent) {
    const isAtypical = c.length < 21 || c.length > 35 || c.isAutoOutlier || c.isExcluded;
    const vEl = document.createElement('span');
    vEl.className = 'insights-bar-val';
    vEl.dataset.atypical = String(isAtypical);
    vEl.textContent = String(c.length);
    valsRow.appendChild(vEl);

    const dEl = document.createElement('span');
    dEl.className = 'insights-bar-date';
    dEl.textContent = formatDateIT(c.start, 'short');
    datesRow.appendChild(dEl);
  }

  barsCol.append(valsRow, datesRow);
  plotRow.appendChild(barsCol);
  wrap.appendChild(plotRow);

  // Legend Box
  const legend = document.createElement('div');
  legend.className = 'insights-legend-box';
  const legendItems = [
    { kind: 'typical', text: 'Fascia tipica (21–35 giorni)' },
    { kind: 'normal', text: 'Durata nella norma' },
    { kind: 'atypical', text: 'Durata atipica (escludibile dalle medie)' }
  ];
  for (const li of legendItems) {
    const row = document.createElement('div');
    row.className = 'insights-legend-row';
    const sw = document.createElement('span');
    sw.className = 'insights-legend-swatch';
    sw.dataset.kind = li.kind;
    const lbl = document.createElement('span');
    lbl.textContent = li.text;
    row.append(sw, lbl);
    legend.appendChild(row);
  }
  wrap.appendChild(legend);

  return wrap;
}

function buildDotTimelineSvg(totalDays, periodDays, lutealLen) {
  const count = Math.min(40, Math.max(1, totalDays));
  const perRow = 28;
  const rows = count > perRow ? 2 : 1;
  const svgH = rows === 2 ? 24 : 12;
  const svgW = 318;
  const svg = svgEl('svg', {
    viewBox: `0 0 ${svgW} ${svgH}`,
    class: 'dot-timeline-svg',
    'aria-hidden': 'true'
  });

  const ovulStart = Math.max(periodDays + 2, totalDays - lutealLen - 1);
  const ovulEnd = ovulStart + 2;

  for (let d = 1; d <= count; d++) {
    let color = '#465735';
    if (d <= periodDays) color = '#922935';
    else if (d < ovulStart) color = '#BCC76A';
    else if (d <= ovulEnd) color = '#E2A6A2';

    const rowIdx = Math.floor((d - 1) / perRow);
    const colIdx = (d - 1) % perRow;
    const cx = 5.5 + colIdx * 11;
    const cy = 6 + rowIdx * 11;

    svg.appendChild(svgEl('circle', { cx: cx.toFixed(1), cy, r: 3.6, fill: color }));
  }

  return svg;
}

export function renderAnalytics(
  container,
  {
    cycles,
    stats,
    patterns,
    selectedYear,
    onChangeYear,
    onToggleExclude,
    onOpenReport,
    onOpenPastCycles,
    onOpenTodaySymptoms
  }
) {
  container.replaceChildren();

  // 1. Header
  const head = document.createElement('div');
  head.className = 'analytics-head';
  const h1 = document.createElement('h1');
  h1.className = 'page-title';
  h1.textContent = 'Analisi';

  const pdfBtn = document.createElement('button');
  pdfBtn.type = 'button';
  pdfBtn.className = 'btn btn-secondary btn-sm';
  pdfBtn.textContent = 'Report PDF';
  pdfBtn.addEventListener('click', onOpenReport);
  head.append(h1, pdfBtn);
  container.appendChild(head);

  // 2. Top 2 KPI Cards
  const kpiRow = document.createElement('div');
  kpiRow.className = 'kpi-grid';

  const kpis = [
    {
      label: 'Durata media ciclo',
      value: stats.completedCount > 0 ? `${Math.round(stats.avgCycleLength)} giorni` : `~${stats.roundedCycleLength} giorni`,
      icon: 'cycle'
    },
    {
      label: 'Durata media flusso',
      value: cycles.length > 0 ? `${Math.round(stats.avgPeriodLength)} giorni` : `~${stats.roundedPeriodLength} giorni`,
      icon: 'period'
    }
  ];

  for (const k of kpis) {
    const card = document.createElement('div');
    card.className = 'card kpi-card';
    const lbl = document.createElement('span');
    lbl.className = 'kpi-label';
    lbl.textContent = k.label;
    const valRow = document.createElement('div');
    valRow.className = 'kpi-value-row';
    const val = document.createElement('strong');
    val.className = 'kpi-value';
    val.textContent = k.value;
    valRow.append(makeKpiIcon(k.icon), val);
    card.append(lbl, valRow);
    kpiRow.appendChild(card);
  }
  container.appendChild(kpiRow);

  // 3. Card · Durata cicli nel tempo
  const completedAll = cycles.filter((c) => c.length !== null);
  const yearsAvailable = [...new Set(completedAll.map((c) => getYearMonth(c.start).year))].sort((a, b) => a - b);
  const activeYear = yearsAvailable.includes(selectedYear)
    ? selectedYear
    : yearsAvailable[yearsAvailable.length - 1] || getYearMonth(todayISO()).year;

  const chartCard = document.createElement('section');
  chartCard.className = 'card';

  const chartHead = document.createElement('div');
  chartHead.className = 'section-head-row';
  const chartTitle = document.createElement('h2');
  chartTitle.className = 'section-title';
  chartTitle.textContent = 'Durata cicli nel tempo';

  const yearNav = document.createElement('div');
  yearNav.className = 'year-nav';
  const yIdx = yearsAvailable.indexOf(activeYear);
  const prevYBtn = document.createElement('button');
  prevYBtn.type = 'button';
  prevYBtn.className = 'btn btn-ghost btn-xs';
  prevYBtn.textContent = '‹';
  prevYBtn.setAttribute('aria-label', 'Anno precedente');
  prevYBtn.disabled = yIdx <= 0;
  prevYBtn.addEventListener('click', () => {
    if (yIdx > 0) onChangeYear(yearsAvailable[yIdx - 1]);
  });

  const yLbl = document.createElement('span');
  yLbl.className = 'year-label';
  yLbl.textContent = `'${String(activeYear).slice(-2)}`;

  const nextYBtn = document.createElement('button');
  nextYBtn.type = 'button';
  nextYBtn.className = 'btn btn-ghost btn-xs';
  nextYBtn.textContent = '›';
  nextYBtn.setAttribute('aria-label', 'Anno successivo');
  nextYBtn.disabled = yIdx < 0 || yIdx >= yearsAvailable.length - 1;
  nextYBtn.addEventListener('click', () => {
    if (yIdx >= 0 && yIdx < yearsAvailable.length - 1) onChangeYear(yearsAvailable[yIdx + 1]);
  });

  yearNav.append(prevYBtn, yLbl, nextYBtn);
  chartHead.append(chartTitle, yearNav);
  chartCard.appendChild(chartHead);

  const yearCycles = completedAll.filter((c) => getYearMonth(c.start).year === activeYear).slice(-6);
  if (yearCycles.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'muted-copy';
    empty.textContent = 'Quando avrai almeno due cicli registrati vedrai qui il grafico con la tua fascia tipica.';
    chartCard.appendChild(empty);
  } else {
    chartCard.appendChild(buildInsightsBarChart(yearCycles));
  }
  container.appendChild(chartCard);

  // 4. Card · Pattern dei sintomi
  const patternCard = document.createElement('section');
  patternCard.className = 'card';
  const patternTitle = document.createElement('h2');
  patternTitle.className = 'section-title';
  patternTitle.textContent = 'Pattern dei sintomi';
  patternCard.appendChild(patternTitle);

  if (patterns.length === 0) {
    const emptyP = document.createElement('p');
    emptyP.className = 'muted-copy';
    emptyP.textContent =
      'Non ci sono ancora abbastanza dati per individuare un pattern. Continua a registrare sintomi e mood ogni giorno.';
    patternCard.appendChild(emptyP);
  } else {
    const list = document.createElement('ul');
    list.className = 'pattern-list';
    for (const p of patterns.slice(0, 6)) {
      const li = document.createElement('li');
      li.className = 'pattern-item';

      const headRow = document.createElement('div');
      headRow.className = 'pattern-head';
      const tag = document.createElement('strong');
      tag.textContent = p.tag;
      const phaseBadge = document.createElement('span');
      phaseBadge.className = 'phase-badge';
      phaseBadge.dataset.phase = p.topPhase;
      phaseBadge.textContent = PHASE_LABELS[p.topPhase];
      headRow.append(tag, phaseBadge);

      const desc = document.createElement('p');
      desc.className = 'muted-copy';
      desc.textContent = p.summary;
      li.append(headRow, desc);
      list.appendChild(li);
    }
    patternCard.appendChild(list);
  }

  const patCtaWrap = document.createElement('div');
  patCtaWrap.className = 'center-cta-wrap';
  const patCta = document.createElement('button');
  patCta.type = 'button';
  patCta.className = 'btn btn-secondary btn-sm';
  patCta.textContent = '+ Registra sintomi';
  patCta.addEventListener('click', onOpenTodaySymptoms);
  patCtaWrap.appendChild(patCta);
  patternCard.appendChild(patCtaWrap);
  container.appendChild(patternCard);

  // 5. Card · Riepilogo regolarità
  if (completedAll.length > 0) {
    const regCard = document.createElement('section');
    regCard.className = 'card regularity-card';

    const lastCompleted = completedAll[completedAll.length - 1];
    const allLengths = completedAll.map((c) => c.length);
    const minL = Math.min(...allLengths);
    const maxL = Math.max(...allLengths);
    const atypicalCount = completedAll.filter((c) => c.length < 21 || c.length > 35 || c.isAutoOutlier).length;

    const regRows = [
      {
        label: 'Ciclo precedente',
        val: `${lastCompleted.length} giorni`,
        ok: lastCompleted.length >= 21 && lastCompleted.length <= 35,
        status: lastCompleted.length >= 21 && lastCompleted.length <= 35 ? 'Nella norma' : 'Fuori fascia'
      },
      {
        label: 'Flusso precedente',
        val: `${lastCompleted.periodLength} giorni`,
        ok: lastCompleted.periodLength >= 2 && lastCompleted.periodLength <= 8,
        status: lastCompleted.periodLength >= 2 && lastCompleted.periodLength <= 8 ? 'Nella norma' : 'Da osservare'
      },
      {
        label: 'Variazione durata',
        val: minL === maxL ? `${minL} giorni` : `${minL} – ${maxL} giorni`,
        ok: atypicalCount === 0 && maxL - minL <= 7,
        status:
          atypicalCount > 0
            ? `${atypicalCount} ${atypicalCount === 1 ? 'ciclo atipico' : 'cicli atipici'}`
            : maxL - minL <= 7
              ? 'Regolare'
              : 'Variabile'
      }
    ];

    regRows.forEach((r, idx) => {
      if (idx > 0) {
        const div = document.createElement('div');
        div.className = 'regularity-divider';
        regCard.appendChild(div);
      }
      const row = document.createElement('div');
      row.className = 'regularity-row';

      const left = document.createElement('div');
      const lbl = document.createElement('span');
      lbl.className = 'kpi-label';
      lbl.textContent = r.label;
      const val = document.createElement('strong');
      val.className = 'regularity-val';
      val.textContent = r.val;
      left.append(lbl, val);

      const pill = document.createElement('span');
      pill.className = 'regularity-pill';
      pill.dataset.ok = String(r.ok);
      const txt = document.createElement('span');
      txt.textContent = r.status;
      pill.append(makeStatusIcon(r.ok), txt);

      row.append(left, pill);
      regCard.appendChild(row);
    });

    container.appendChild(regCard);
  }

  // 6. Card · Storico cicli (Dot Timeline)
  const historyCard = document.createElement('section');
  historyCard.className = 'card';

  const histHead = document.createElement('div');
  histHead.className = 'section-head-row';
  const histTitle = document.createElement('h2');
  histTitle.className = 'section-title';
  histTitle.textContent = 'Storico cicli';
  const addPastBtn = document.createElement('button');
  addPastBtn.type = 'button';
  addPastBtn.className = 'btn btn-ghost btn-xs';
  addPastBtn.textContent = '+ Inserisci passati';
  addPastBtn.addEventListener('click', onOpenPastCycles);
  histHead.append(histTitle, addPastBtn);
  historyCard.appendChild(histHead);

  if (cycles.length === 0) {
    const emptyH = document.createElement('p');
    emptyH.className = 'muted-copy';
    emptyH.textContent = 'Nessun ciclo nello storico. Inserisci rapidamente le date degli ultimi mesi.';
    historyCard.appendChild(emptyH);
  } else {
    const ul = document.createElement('ul');
    ul.className = 'history-list';
    for (const c of [...cycles].reverse()) {
      const li = document.createElement('li');
      li.className = 'history-timeline-item';

      const top = document.createElement('div');
      top.className = 'history-top-row';

      const leftInfo = document.createElement('div');
      const dur = document.createElement('strong');
      dur.textContent = c.length !== null ? `${c.length} giorni` : 'Ciclo in corso';
      const sub = document.createElement('span');
      sub.className = 'muted-copy';
      sub.textContent = ` · Iniziato ${formatDateIT(c.start, 'short')}`;
      leftInfo.append(dur, sub);
      top.appendChild(leftInfo);

      if (c.length !== null) {
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = c.isExcluded ? 'btn btn-secondary btn-xs' : 'btn btn-ghost btn-xs';
        toggleBtn.textContent = c.isExcluded ? 'Escluso' : 'Escludi';
        toggleBtn.addEventListener('click', () => onToggleExclude(c.start));
        top.appendChild(toggleBtn);
      }

      li.appendChild(top);
      const dotDays = c.length !== null ? c.length : Math.max(c.periodLength, stats.roundedCycleLength);
      li.appendChild(buildDotTimelineSvg(dotDays, c.periodLength, stats.lutealLength));
      ul.appendChild(li);
    }
    historyCard.appendChild(ul);
  }
  container.appendChild(historyCard);
}

export function renderMedicalReportContent(container, { cycles, stats, patterns }) {
  container.replaceChildren();

  const today = todayISO();
  const cutoff = addDays(today, -365);
  const recentCycles = cycles.filter((c) => c.start >= cutoff);
  const sourceCycles = recentCycles.length > 0 ? recentCycles : cycles.slice(-12);

  const header = document.createElement('div');
  header.className = 'report-header-block';
  const hTitle = document.createElement('h2');
  hTitle.textContent = 'Earthy — Riepilogo Clinico del Ciclo';
  const hDate = document.createElement('p');
  hDate.className = 'muted-copy';
  hDate.textContent = `Generato in locale il ${formatDateIT(today, 'full')} · Finestra: ultimi 12 mesi`;
  header.append(hTitle, hDate);
  container.appendChild(header);

  const summaryGrid = document.createElement('div');
  summaryGrid.className = 'report-summary-grid';
  const summaryRows = [
    ['Cicli analizzati', String(sourceCycles.length)],
    ['Durata media ciclo', stats.completedCount ? `${stats.avgCycleLength.toFixed(1)} giorni` : 'Dati insufficienti'],
    ['Intervallo min–max', stats.minLength ? `${stats.minLength}–${stats.maxLength} giorni` : '—'],
    ['Durata media flusso', cycles.length ? `${Math.round(stats.avgPeriodLength)} giorni` : '—']
  ];
  for (const [k, v] of summaryRows) {
    const box = document.createElement('div');
    box.className = 'report-stat-box';
    const lbl = document.createElement('span');
    lbl.textContent = k;
    const val = document.createElement('strong');
    val.textContent = v;
    box.append(lbl, val);
    summaryGrid.appendChild(box);
  }
  container.appendChild(summaryGrid);

  const tableWrap = document.createElement('div');
  tableWrap.className = 'report-table-wrap';
  const table = document.createElement('table');
  table.className = 'report-table';

  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const col of ['Inizio ciclo', 'Fine flusso', 'Durata flusso', 'Durata ciclo', 'Stato']) {
    const th = document.createElement('th');
    th.textContent = col;
    headRow.appendChild(th);
  }
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  if (sourceCycles.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 5;
    td.textContent = 'Nessun ciclo registrato nel periodo selezionato.';
    tr.appendChild(td);
    tbody.appendChild(tr);
  } else {
    for (const c of [...sourceCycles].reverse()) {
      const tr = document.createElement('tr');
      const vals = [
        formatDateIT(c.start, 'medium'),
        formatDateIT(c.periodEnd, 'medium'),
        `${c.periodLength} gg`,
        c.length !== null ? `${c.length} gg` : 'In corso',
        c.isExcluded ? 'Escluso da medie' : c.isAutoOutlier ? 'Fuori media' : 'Regolare'
      ];
      for (const v of vals) {
        const td = document.createElement('td');
        td.textContent = v;
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
  }
  table.appendChild(tbody);
  tableWrap.appendChild(table);
  container.appendChild(tableWrap);

  if (patterns.length > 0) {
    const pHeading = document.createElement('h3');
    pHeading.className = 'report-subheading';
    pHeading.textContent = 'Sintomi e segnali ricorrenti';
    container.appendChild(pHeading);

    const pList = document.createElement('ul');
    pList.className = 'report-pattern-list';
    for (const p of patterns.slice(0, 8)) {
      const li = document.createElement('li');
      li.textContent = `${p.tag}: ${p.summary}`;
      pList.appendChild(li);
    }
    container.appendChild(pList);
  }

  const disclaimer = document.createElement('p');
  disclaimer.className = 'report-disclaimer';
  disclaimer.textContent =
    'Nota: riepilogo generato da dati inseriti manualmente dall’utente sul proprio dispositivo. Le previsioni delle fasi sono stime statistiche.';
  container.appendChild(disclaimer);
}
