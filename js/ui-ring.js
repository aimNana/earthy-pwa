import { PHASE_LABELS } from './cycle-engine.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const PHASE_COLORS = {
  menstrual: '#922935',
  follicular: '#BCC76A',
  ovulation: '#E2A6A2',
  luteal: '#132605'
};

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad)
  };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const gap = 3;
  const s = startAngle + gap;
  const e = Math.max(s + 2, endAngle - gap);
  const start = polarToCartesian(cx, cy, r, e);
  const end = polarToCartesian(cx, cy, r, s);
  const largeArc = e - s <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function computePhaseArcs(totalLen, periodLen, lutealLen) {
  const safeTotal = Math.max(20, Math.round(totalLen));
  const safePeriod = Math.min(Math.max(2, Math.round(periodLen)), safeTotal - 6);
  const ovulDay = Math.min(safeTotal - 4, Math.max(safePeriod + 2, safeTotal - lutealLen));
  const ovulStart = Math.max(safePeriod, ovulDay - 1.5);
  const ovulEnd = Math.min(safeTotal - 2, ovulDay + 1.5);

  const toDeg = (dayPos) => (dayPos / safeTotal) * 360;

  return [
    { id: 'menstrual', start: 0, end: toDeg(safePeriod) },
    { id: 'follicular', start: toDeg(safePeriod), end: toDeg(ovulStart) },
    { id: 'ovulation', start: toDeg(ovulStart), end: toDeg(ovulEnd) },
    { id: 'luteal', start: toDeg(ovulEnd), end: 360 }
  ];
}

function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

export function renderCycleRing(container, { todayStatus, stats, previewPhase, onSelectPhase, onResetPreview }) {
  container.replaceChildren();

  const totalLen = todayStatus.expectedLength || stats.roundedCycleLength;
  const periodLen = stats.roundedPeriodLength;
  const arcs = computePhaseArcs(totalLen, periodLen, stats.lutealLength);
  const activePhase = previewPhase || todayStatus.phase || 'menstrual';

  const svg = createSvgEl('svg', {
    viewBox: '0 0 260 260',
    class: 'cycle-ring-svg',
    role: 'img',
    'aria-label': todayStatus.hasHistory
      ? `${todayStatus.headline}, ${PHASE_LABELS[activePhase]}`
      : 'Anello delle quattro fasi del ciclo'
  });

  svg.appendChild(
    createSvgEl('circle', {
      cx: 130,
      cy: 130,
      r: 96,
      fill: 'none',
      stroke: '#E5D8B3',
      'stroke-width': 20
    })
  );

  for (const arc of arcs) {
    const isHighlighted = todayStatus.hasHistory ? arc.id === activePhase : arc.id === previewPhase;
    const path = createSvgEl('path', {
      d: describeArc(130, 130, 96, arc.start, arc.end),
      fill: 'none',
      stroke: PHASE_COLORS[arc.id],
      'stroke-width': isHighlighted ? 26 : 17,
      'stroke-linecap': 'round',
      opacity: isHighlighted || !todayStatus.hasHistory ? 1 : 0.72,
      class: 'ring-arc-btn',
      tabindex: '0',
      role: 'button',
      'aria-label': `Anteprima ${PHASE_LABELS[arc.id]}`
    });
    path.addEventListener('click', () => onSelectPhase(arc.id));
    path.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelectPhase(arc.id);
      }
    });
    svg.appendChild(path);
  }

  // Current day marker on ring
  if (!previewPhase && todayStatus.hasHistory && todayStatus.cycleDay) {
    const markerAngle = todayStatus.isOverdue
      ? 355
      : ((Math.min(todayStatus.cycleDay, totalLen) - 0.5) / totalLen) * 360;
    const pt = polarToCartesian(130, 130, 96, markerAngle);

    svg.appendChild(
      createSvgEl('circle', {
        cx: pt.x.toFixed(2),
        cy: pt.y.toFixed(2),
        r: 9,
        fill: '#F7ECCD',
        stroke: todayStatus.isOverdue ? '#922935' : '#132605',
        'stroke-width': 3.5
      })
    );
  }

  // Center labels (>= 12px)
  const topLabel = previewPhase
    ? 'Anteprima fase'
    : todayStatus.hasHistory
      ? `Giorno ${todayStatus.cycleDay}`
      : 'Earthy';

  const midLabel = previewPhase
    ? PHASE_LABELS[previewPhase]
    : todayStatus.hasHistory
      ? todayStatus.phaseLabel
      : 'Pronta a iniziare';

  let bottomLabel = 'Tocca una fase per esplorarla';
  if (previewPhase) {
    bottomLabel = 'Tocca "Torna a oggi" sotto';
  } else if (todayStatus.hasHistory) {
    if (todayStatus.isOverdue) {
      bottomLabel =
        todayStatus.overdueDays === 0
          ? 'Ciclo atteso oggi'
          : `Atteso da ${todayStatus.overdueDays} ${todayStatus.overdueDays === 1 ? 'giorno' : 'giorni'}`;
    } else if (todayStatus.phase === 'menstrual') {
      bottomLabel = 'Mestruazione attiva';
    } else {
      bottomLabel = todayStatus.subtitle.replace('Prossimo ciclo ', 'Ciclo ');
    }
  }

  const t1 = createSvgEl('text', {
    x: 130,
    y: 105,
    'text-anchor': 'middle',
    'font-size': 13,
    'font-weight': 600,
    fill: '#465735'
  });
  t1.textContent = topLabel;

  const t2 = createSvgEl('text', {
    x: 130,
    y: 133,
    'text-anchor': 'middle',
    'font-size': 20,
    'font-weight': 700,
    class: 'svg-serif',
    fill: '#132605'
  });
  t2.textContent = midLabel;

  const t3 = createSvgEl('text', {
    x: 130,
    y: 156,
    'text-anchor': 'middle',
    'font-size': 12,
    'font-weight': 500,
    fill: todayStatus.isOverdue && !previewPhase ? '#922935' : '#465735'
  });
  t3.textContent = bottomLabel;

  svg.append(t1, t2, t3);
  container.appendChild(svg);

  // Legend pills row
  const legend = document.createElement('div');
  legend.className = 'phase-legend-grid';
  for (const phaseId of ['menstrual', 'follicular', 'ovulation', 'luteal']) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'phase-pill-btn';
    btn.dataset.phase = phaseId;
    btn.dataset.active = String(phaseId === activePhase && (todayStatus.hasHistory || Boolean(previewPhase)));

    const dot = document.createElement('span');
    dot.className = 'phase-dot';
    dot.dataset.phase = phaseId;

    const label = document.createElement('span');
    label.textContent = PHASE_LABELS[phaseId];

    btn.append(dot, label);
    btn.addEventListener('click', () => onSelectPhase(phaseId));
    legend.appendChild(btn);
  }
  container.appendChild(legend);

  if (previewPhase) {
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn btn-ghost btn-sm ring-reset-btn';
    resetBtn.textContent = 'Torna al giorno di oggi';
    resetBtn.addEventListener('click', onResetPreview);
    container.appendChild(resetBtn);
  }
}
