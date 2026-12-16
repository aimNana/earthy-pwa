const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function gaussian(x, mu, sigma) {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z);
}

function evaluateHormones(day, totalLen, lutealLen) {
  const ovulDay = clamp(totalLen - lutealLen, 8, totalLen - 6);
  // Estrogen: primary peak just before ovulation, secondary gentler rise in mid-luteal
  const eFollicular = 0.88 * gaussian(day, ovulDay - 1.2, Math.max(2.6, totalLen * 0.11));
  const eLuteal = 0.44 * gaussian(day, ovulDay + lutealLen * 0.48, Math.max(2.8, lutealLen * 0.25));
  const estrogen = clamp(0.1 + eFollicular + eLuteal, 0.08, 0.96);

  // Progesterone: low until ovulation, peaks mid-luteal, drops before next period
  const pRise = day <= ovulDay ? 0.06 : 0.9 * gaussian(day, ovulDay + lutealLen * 0.52, Math.max(2.6, lutealLen * 0.27));
  const progesterone = clamp(0.06 + pRise, 0.06, 0.96);

  // LH: sharp surge centered right at ovulation
  const lh = clamp(0.06 + 0.92 * gaussian(day, ovulDay, 1.15), 0.06, 0.98);

  return { estrogen, progesterone, lh, ovulDay };
}

function buildPhaseBands(totalLen, periodLen, ovulDay) {
  const pLen = clamp(periodLen || 5, 2, Math.max(2, ovulDay - 3));
  const ovulStart = clamp(ovulDay - 1, pLen + 2, totalLen - 3);
  const ovulEnd = clamp(ovulDay + 1, ovulStart, totalLen - 2);

  return [
    { key: 'menstrual', label: 'Mestr.', start: 1, end: pLen, fill: '#EDD2D0' },
    { key: 'follicular', label: 'Follic.', start: pLen + 1, end: ovulStart - 1, fill: '#E8EBC1' },
    { key: 'ovulation', label: 'Ovul.', start: ovulStart, end: ovulEnd, fill: '#F4DFDA' },
    { key: 'luteal', label: 'Luteale', start: ovulEnd + 1, end: totalLen, fill: '#D8DEC9' }
  ].filter((band) => band.start <= band.end);
}

function phaseForDay(day, bands) {
  const match = bands.find((b) => day >= b.start && day <= b.end);
  return match ? match.key : 'luteal';
}

function getHormoneBadge(day, totalLen, lutealLen, phaseId) {
  const ovulDay = clamp(totalLen - lutealLen, 8, totalLen - 6);
  if (phaseId === 'menstrual' || day <= 4) {
    return { text: 'Ormoni ai minimi', phase: 'menstrual' };
  }
  if (Math.abs(day - ovulDay) <= 1) {
    return { text: 'Picco Estrogeni & LH', phase: 'ovulation' };
  }
  if (day < ovulDay) {
    return { text: 'Estrogeni ↑', phase: 'follicular' };
  }
  if (totalLen - day <= 3) {
    return { text: 'Calo pre-mestruale', phase: 'luteal' };
  }
  return { text: 'Progesterone ↑', phase: 'luteal' };
}

function buildSmoothPath(points) {
  if (!points.length) return '';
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

export function renderHormoneChart(
  container,
  { todayStatus, stats, previewPhase, inspectDay = null, onInspectDay }
) {
  container.replaceChildren();

  const totalLen = Math.max(20, todayStatus.expectedLength || stats.roundedCycleLength);
  const lutealLen = stats.lutealLength || 14;
  const ovulDay = clamp(totalLen - lutealLen, 8, totalLen - 6);
  const periodLen = stats.roundedPeriodLength || 5;
  const bands = buildPhaseBands(totalLen, periodLen, ovulDay);

  let activeDay = todayStatus.hasHistory && todayStatus.cycleDay
    ? clamp(todayStatus.cycleDay, 1, totalLen)
    : Math.round(totalLen / 2);

  if (inspectDay !== null) {
    activeDay = clamp(inspectDay, 1, totalLen);
  } else if (previewPhase) {
    if (previewPhase === 'menstrual') activeDay = 2;
    else if (previewPhase === 'follicular') activeDay = Math.max(6, Math.round(ovulDay * 0.65));
    else if (previewPhase === 'ovulation') activeDay = ovulDay;
    else activeDay = clamp(ovulDay + Math.round(lutealLen * 0.45), ovulDay + 2, totalLen - 1);
  }

  const isShowingToday =
    inspectDay === null && !previewPhase && todayStatus.hasHistory && Boolean(todayStatus.cycleDay);

  const activePhase =
    inspectDay !== null
      ? phaseForDay(activeDay, bands)
      : previewPhase || todayStatus.phase || phaseForDay(activeDay, bands);

  const badgeInfo = getHormoneBadge(activeDay, totalLen, lutealLen, activePhase);

  // Header
  const head = document.createElement('div');
  head.className = 'section-head-row';
  const title = document.createElement('h2');
  title.className = 'section-title';
  title.textContent = inspectDay !== null ? `Ormoni · Giorno ${activeDay}` : 'Ormoni nel ciclo';

  const pill = document.createElement('span');
  pill.className = 'hormone-status-pill';
  pill.dataset.phase = badgeInfo.phase;
  pill.textContent = badgeInfo.text;
  head.append(title, pill);
  container.appendChild(head);

  const subtitle = document.createElement('p');
  subtitle.className = 'hormone-subtitle';
  if (inspectDay !== null) {
    subtitle.textContent = `Intero ciclo (G1–G${totalLen}) · Stai esplorando il Giorno ${activeDay}`;
  } else if (previewPhase) {
    subtitle.textContent = `Intero ciclo (G1–G${totalLen}) · Anteprima fase selezionata`;
  } else if (isShowingToday) {
    subtitle.textContent = `Intero ciclo (G1–G${totalLen}) · Oggi sei al Giorno ${activeDay}`;
  } else {
    subtitle.textContent = `Ciclo tipico di ${totalLen} giorni · Tocca una fase per esplorare`;
  }
  container.appendChild(subtitle);

  // SVG Graph
  const width = 320;
  const height = 118;
  const padX = 10;
  const topY = 22;
  const baseY = 92;
  const plotW = width - padX * 2;
  const plotH = baseY - topY;
  const dayToX = (d) => padX + ((d - 1) / Math.max(1, totalLen - 1)) * plotW;

  const estrogenPts = [];
  const progPts = [];
  const lhPts = [];

  for (let d = 1; d <= totalLen; d++) {
    const x = dayToX(d);
    const h = evaluateHormones(d, totalLen, lutealLen);
    estrogenPts.push({ x, y: baseY - h.estrogen * plotH });
    progPts.push({ x, y: baseY - h.progesterone * plotH });
    lhPts.push({ x, y: baseY - h.lh * plotH });
  }

  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: 'hormone-chart-svg',
    role: 'img',
    'aria-label': `Andamento stimato di Estrogeni, Progesterone e LH su tutto il ciclo, giorno attivo ${activeDay}`
  });

  // Colored phase background bands (drawn before curves)
  for (let i = 0; i < bands.length; i++) {
    const band = bands[i];
    const x1 = i === 0 ? padX : (dayToX(bands[i - 1].end) + dayToX(band.start)) / 2;
    const x2 =
      i === bands.length - 1
        ? width - padX
        : (dayToX(band.end) + dayToX(bands[i + 1].start)) / 2;

    svg.appendChild(
      svgEl('rect', {
        x: x1.toFixed(1),
        y: topY,
        width: Math.max(1, x2 - x1).toFixed(1),
        height: plotH,
        fill: band.fill,
        'fill-opacity': band.key === activePhase ? '0.85' : '0.42'
      })
    );

    if (i > 0) {
      svg.appendChild(
        svgEl('line', {
          x1: x1.toFixed(1),
          y1: topY,
          x2: x1.toFixed(1),
          y2: baseY,
          stroke: '#D8CCA8',
          'stroke-width': 1,
          'stroke-dasharray': '2 3'
        })
      );
    }
  }

  // Baseline
  svg.appendChild(
    svgEl('line', {
      x1: padX,
      y1: baseY,
      x2: width - padX,
      y2: baseY,
      stroke: '#D8CCA8',
      'stroke-width': 1
    })
  );

  // Curves
  svg.appendChild(
    svgEl('path', {
      d: buildSmoothPath(lhPts),
      fill: 'none',
      stroke: '#E2A6A2',
      'stroke-width': 2.2,
      'stroke-linecap': 'round'
    })
  );
  svg.appendChild(
    svgEl('path', {
      d: buildSmoothPath(estrogenPts),
      fill: 'none',
      stroke: '#BCC76A',
      'stroke-width': 2.8,
      'stroke-linecap': 'round'
    })
  );
  svg.appendChild(
    svgEl('path', {
      d: buildSmoothPath(progPts),
      fill: 'none',
      stroke: '#132605',
      'stroke-width': 2.8,
      'stroke-linecap': 'round'
    })
  );

  // Active Day vertical marker + top indicator pill
  const markerX = dayToX(activeDay);
  const activeVals = evaluateHormones(activeDay, totalLen, lutealLen);
  const dominantVal = Math.max(activeVals.estrogen, activeVals.progesterone);
  const dotY = baseY - dominantVal * plotH;

  svg.appendChild(
    svgEl('line', {
      x1: markerX.toFixed(1),
      y1: topY - 2,
      x2: markerX.toFixed(1),
      y2: baseY + 2,
      stroke: '#922935',
      'stroke-width': 1.6,
      'stroke-dasharray': '4 3'
    })
  );

  svg.appendChild(
    svgEl('circle', {
      cx: markerX.toFixed(1),
      cy: dotY.toFixed(1),
      r: 4.5,
      fill: '#F7ECCD',
      stroke: '#132605',
      'stroke-width': 2.2
    })
  );

  const markerLabelText = isShowingToday ? `Oggi · G${activeDay}` : `G${activeDay}`;
  const pillW = markerLabelText.length * 5.6 + 12;
  const pillX = clamp(markerX - pillW / 2, padX, width - padX - pillW);
  svg.appendChild(
    svgEl('rect', {
      x: pillX.toFixed(1),
      y: 3,
      width: pillW.toFixed(1),
      height: 15,
      rx: 7.5,
      fill: '#922935'
    })
  );
  const pillText = svgEl('text', {
    x: (pillX + pillW / 2).toFixed(1),
    y: 13.5,
    'text-anchor': 'middle',
    fill: '#F7ECCD',
    'font-size': '9.5',
    'font-weight': '700'
  });
  pillText.textContent = markerLabelText;
  svg.appendChild(pillText);

  // X-axis day ticks & numbers
  const candidateDays = [...new Set([1, periodLen, ovulDay, totalLen])].sort((a, b) => a - b);
  let lastPlacedX = -Infinity;
  for (const d of candidateDays) {
    const x = dayToX(d);
    const isStart = d === 1;
    const isEnd = d === totalLen;
    if (!isStart && !isEnd) {
      if (x - lastPlacedX < 28 || x > width - padX - 24) continue;
    }
    svg.appendChild(
      svgEl('line', {
        x1: x.toFixed(1),
        y1: baseY,
        x2: x.toFixed(1),
        y2: baseY + 3,
        stroke: '#465735',
        'stroke-width': 1
      })
    );
    const tick = svgEl('text', {
      x: x.toFixed(1),
      y: baseY + 15,
      'text-anchor': isStart ? 'start' : isEnd ? 'end' : 'middle',
      fill: '#465735',
      'font-size': '10',
      'font-weight': '600'
    });
    tick.textContent = `G${d}`;
    svg.appendChild(tick);
    lastPlacedX = x;
  }

  if (typeof onInspectDay === 'function') {
    svg.addEventListener('click', (e) => {
      const rect = svg.getBoundingClientRect();
      if (!rect.width) return;
      const relX = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      const day = clamp(Math.round(relX * (totalLen - 1)) + 1, 1, totalLen);
      onInspectDay(day);
    });
  }

  container.appendChild(svg);

  // 4-Phase Day-Range Strip directly below the SVG
  const phaseStrip = document.createElement('div');
  phaseStrip.className = 'hormone-phase-strip';
  phaseStrip.setAttribute('role', 'group');
  phaseStrip.setAttribute('aria-label', 'Fasi del ciclo sul grafico');

  for (const band of bands) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'hormone-phase-chip';
    chip.dataset.phase = band.key;
    chip.dataset.active = String(band.key === activePhase);

    const top = document.createElement('span');
    top.className = 'hormone-phase-chip-top';
    const dot = document.createElement('span');
    dot.className = 'phase-dot';
    dot.dataset.phase = band.key;
    const lbl = document.createElement('span');
    lbl.textContent = band.label;
    top.append(dot, lbl);

    const range = document.createElement('span');
    range.className = 'hormone-phase-range';
    range.textContent = `G${band.start}–${band.end}`;

    chip.append(top, range);

    if (typeof onInspectDay === 'function') {
      chip.addEventListener('click', () => {
        if (inspectDay !== null && todayStatus.hasHistory && todayStatus.phase === band.key) {
          onInspectDay(null);
        } else {
          onInspectDay(Math.round((band.start + band.end) / 2));
        }
      });
    }

    phaseStrip.appendChild(chip);
  }
  container.appendChild(phaseStrip);

  // Legend row + optional reset
  const foot = document.createElement('div');
  foot.className = 'hormone-foot';

  const legend = document.createElement('div');
  legend.className = 'hormone-legend';
  const items = [
    { key: 'follicular', label: 'Estrogeni' },
    { key: 'luteal', label: 'Progesterone' },
    { key: 'ovulation', label: 'Picco LH' }
  ];
  for (const it of items) {
    const row = document.createElement('span');
    row.className = 'hormone-legend-item';
    const dot = document.createElement('span');
    dot.className = 'phase-dot';
    dot.dataset.phase = it.key;
    const txt = document.createElement('span');
    txt.textContent = it.label;
    row.append(dot, txt);
    legend.appendChild(row);
  }
  foot.appendChild(legend);

  if (inspectDay !== null && typeof onInspectDay === 'function') {
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'btn btn-ghost btn-xs';
    reset.textContent = 'Torna a oggi';
    reset.addEventListener('click', () => onInspectDay(null));
    foot.appendChild(reset);
  }

  container.appendChild(foot);
}
