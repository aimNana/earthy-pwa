/**
 * Cycle extraction, adaptive weighted predictions, delay handling, and symptom pattern engine.
 * Pure ES module with zero DOM or network dependencies.
 */

import { addDays, compareISO, diffDays, todayISO } from './dates.js';

export const FLOW_LEVELS = [
  { id: 'spotting', label: 'Spotting', short: 'Spot', isPeriod: false },
  { id: 'light', label: 'Leggero', short: 'Legg.', isPeriod: true },
  { id: 'medium', label: 'Medio', short: 'Medio', isPeriod: true },
  { id: 'heavy', label: 'Abbondante', short: 'Abb.', isPeriod: true }
];

export const BLEEDING_FLOWS = new Set(['light', 'medium', 'heavy']);

export const DEFAULT_SYMPTOMS = [
  'Crampi',
  'Mal di testa',
  'Tensione al seno',
  'Gonfiore',
  'Stanchezza',
  'Sonno disturbato',
  'Acne',
  'Dolore lombare'
];

export const DEFAULT_MOODS = [
  'Serena',
  'Focus',
  'Irritabile',
  'Ansiosa',
  'Sensibile'
];

export const ENERGY_LEVELS = [
  { id: 'low', label: 'Bassa' },
  { id: 'medium', label: 'Media' },
  { id: 'high', label: 'Alta' }
];

export const PHASE_LABELS = {
  menstrual: 'Mestruazione',
  follicular: 'Fase Follicolare',
  ovulation: 'Ovulazione',
  luteal: 'Fase Luteale'
};

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function getCycleDayMap(days = {}) {
  return days && typeof days === 'object' ? days : {};
}

/**
 * Extracts chronological cycles from logged days.
 * Spotting alone does not start a cycle; 1-day pauses inside bleeding stay grouped.
 */
export function extractCycles(days = {}, excludedStarts = []) {
  const excludedSet = new Set(Array.isArray(excludedStarts) ? excludedStarts : []);
  const bleedingDates = Object.keys(days)
    .filter((iso) => BLEEDING_FLOWS.has(days[iso]?.flow))
    .sort(compareISO);

  if (bleedingDates.length === 0) return [];

  const groups = [];
  let current = {
    start: bleedingDates[0],
    periodEnd: bleedingDates[0],
    bleedingDays: [bleedingDates[0]]
  };

  for (let i = 1; i < bleedingDates.length; i++) {
    const iso = bleedingDates[i];
    const gapFromLastBleed = diffDays(current.periodEnd, iso);
    const spanFromStart = diffDays(current.start, iso);

    // Same menstruation if consecutive/1-day gap, or too soon (<14 days) to be a new cycle
    if (gapFromLastBleed <= 2 || spanFromStart < 14) {
      current.periodEnd = iso;
      current.bleedingDays.push(iso);
    } else {
      groups.push(current);
      current = {
        start: iso,
        periodEnd: iso,
        bleedingDays: [iso]
      };
    }
  }
  groups.push(current);

  const rawCycles = groups.map((g, idx) => {
    const next = groups[idx + 1] || null;
    const length = next ? diffDays(g.start, next.start) : null;
    const periodLength = clamp(diffDays(g.start, g.periodEnd) + 1, 1, 12);
    return {
      start: g.start,
      periodEnd: g.periodEnd,
      periodLength,
      bleedingDaysCount: g.bleedingDays.length,
      length,
      isExcluded: excludedSet.has(g.start),
      isAutoOutlier: false
    };
  });

  const nonExcludedLengths = rawCycles
    .filter((c) => c.length !== null && !c.isExcluded)
    .map((c) => c.length);

  if (nonExcludedLengths.length >= 3) {
    const med = median(nonExcludedLengths);
    for (const c of rawCycles) {
      if (c.length !== null && Math.abs(c.length - med) >= 8) {
        c.isAutoOutlier = true;
      }
    }
  }

  return rawCycles;
}

/**
 * Computes weighted moving average stats over up to 6 most recent completed non-excluded cycles.
 */
export function computeStats(cycles = [], settings = {}) {
  const lutealLength = clamp(Number(settings.lutealLength) || 14, 10, 17);
  const fallbackCycle = clamp(Number(settings.defaultCycleLength) || 28, 20, 45);
  const fallbackPeriod = clamp(Number(settings.defaultPeriodLength) || 5, 2, 10);

  const completed = cycles.filter((c) => c.length !== null && !c.isExcluded);
  const recentCompleted = completed.slice(-6);

  let avgCycleLength = fallbackCycle;
  if (recentCompleted.length > 0) {
    let weightedSum = 0;
    let weightTotal = 0;
    recentCompleted.forEach((c, idx) => {
      const weight = idx + 1; // newer cycles weigh proportionally more
      weightedSum += c.length * weight;
      weightTotal += weight;
    });
    avgCycleLength = weightedSum / weightTotal;
  }

  const periodSource = cycles.filter((c) => !c.isExcluded).slice(-6);
  let avgPeriodLength = fallbackPeriod;
  if (periodSource.length > 0) {
    let pSum = 0;
    let pWeight = 0;
    periodSource.forEach((c, idx) => {
      const w = idx + 1;
      pSum += c.periodLength * w;
      pWeight += w;
    });
    avgPeriodLength = pSum / pWeight;
  }

  const lengths = completed.map((c) => c.length);
  const minLength = lengths.length ? Math.min(...lengths) : null;
  const maxLength = lengths.length ? Math.max(...lengths) : null;

  let variability = 2;
  if (recentCompleted.length >= 2) {
    const deviations = recentCompleted.map((c) => Math.abs(c.length - avgCycleLength));
    const maxDev = Math.max(...deviations);
    variability = clamp(Math.ceil(maxDev), 1, 4);
  } else if (recentCompleted.length === 1) {
    variability = 1;
  }

  return {
    avgCycleLength,
    roundedCycleLength: clamp(Math.round(avgCycleLength), 20, 45),
    avgPeriodLength,
    roundedPeriodLength: clamp(Math.round(avgPeriodLength), 2, 10),
    lutealLength,
    minLength,
    maxLength,
    variability,
    completedCount: completed.length,
    totalCyclesCount: cycles.length
  };
}

function resolvePhaseForCycleDay(cycleDay, periodLen, totalCycleLen, lutealLength, hasLoggedBleed, forceNoBleed = false) {
  const safePeriodLen = clamp(periodLen, 1, Math.max(1, totalCycleLen - 6));
  const ovulDay = clamp(totalCycleLen - lutealLength, safePeriodLen + 2, totalCycleLen - 4);
  const ovulStart = Math.max(safePeriodLen + 1, ovulDay - 1);
  const ovulEnd = Math.min(totalCycleLen - 2, ovulDay + 1);

  if (hasLoggedBleed || (!forceNoBleed && cycleDay <= safePeriodLen)) {
    return { phase: 'menstrual', subPhase: 'menstrual', ovulDay };
  }
  if (cycleDay < ovulStart) {
    return { phase: 'follicular', subPhase: 'follicular', ovulDay };
  }
  if (cycleDay <= ovulEnd) {
    return { phase: 'ovulation', subPhase: 'ovulation', ovulDay };
  }
  const daysRemaining = totalCycleLen - cycleDay + 1;
  return {
    phase: 'luteal',
    subPhase: daysRemaining <= 4 ? 'luteal_late' : 'luteal_early',
    ovulDay
  };
}

function buildForecastWindow(daysUntil, variability) {
  if (daysUntil <= 0) return 'Ciclo atteso oggi';
  if (daysUntil === 1) {
    return variability <= 1 ? 'Prossimo ciclo tra 1–2 giorni' : `Prossimo ciclo tra 1–${1 + variability} giorni`;
  }
  const low = Math.max(1, daysUntil - variability);
  const high = daysUntil + variability;
  if (low === high) return `Prossimo ciclo tra ${low} giorni`;
  return `Prossimo ciclo tra ${low}–${high} giorni`;
}

/**
 * Evaluates full cycle phase, sub-phase, prediction, and delay status for any calendar date.
 */
export function getDayStatus(targetISO, cycles = [], stats, days = {}, refTodayISO = todayISO()) {
  if (!cycles.length) {
    return {
      hasHistory: false,
      iso: targetISO,
      phase: null,
      subPhase: null,
      phaseLabel: 'Nessun ciclo registrato',
      cycleDay: null,
      expectedLength: stats.roundedCycleLength,
      isPredicted: false,
      isOverdue: false,
      overdueDays: 0,
      daysUntilNext: null,
      nextPeriodStart: null,
      headline: 'Inizia il tracciamento',
      subtitle: 'Segna il tuo ultimo ciclo o inserisci i cicli passati'
    };
  }

  const firstCycle = cycles[0];
  if (compareISO(targetISO, firstCycle.start) < 0) {
    return {
      hasHistory: true,
      beforeHistory: true,
      iso: targetISO,
      phase: null,
      subPhase: null,
      phaseLabel: 'Prima dello storico',
      cycleDay: null,
      expectedLength: stats.roundedCycleLength,
      isPredicted: false,
      isOverdue: false,
      overdueDays: 0,
      daysUntilNext: null,
      nextPeriodStart: null,
      headline: 'Nessun dato precedente',
      subtitle: 'Giorno precedente al primo ciclo registrato'
    };
  }

  // 1. Check completed past cycles
  for (let i = 0; i < cycles.length - 1; i++) {
    const c = cycles[i];
    const next = cycles[i + 1];
    if (compareISO(targetISO, c.start) >= 0 && compareISO(targetISO, next.start) < 0) {
      const cycleDay = diffDays(c.start, targetISO) + 1;
      const hasBleed = BLEEDING_FLOWS.has(days[targetISO]?.flow);
      // In past completed cycles, only actual logged bleeding or <= periodEnd are menstrual
      const inRecordedPeriod = compareISO(targetISO, c.periodEnd) <= 0;
      const resolved = resolvePhaseForCycleDay(
        cycleDay,
        c.periodLength,
        c.length,
        stats.lutealLength,
        hasBleed || inRecordedPeriod,
        !hasBleed && !inRecordedPeriod
      );
      const daysUntilNext = c.length - cycleDay + 1;
      return {
        hasHistory: true,
        iso: targetISO,
        cycleIndex: i,
        cycleStart: c.start,
        cycleLength: c.length,
        expectedLength: c.length,
        phase: resolved.phase,
        subPhase: resolved.subPhase,
        phaseLabel: PHASE_LABELS[resolved.phase],
        cycleDay,
        isPredicted: false,
        isOverdue: false,
        overdueDays: 0,
        daysUntilNext,
        nextPeriodStart: next.start,
        headline: `Giorno ${cycleDay} di ${c.length}`,
        subtitle: `Ciclo concluso (${c.length} giorni)`
      };
    }
  }

  // 2. Current active cycle (or future projections)
  const lastCycle = cycles[cycles.length - 1];
  const expectedLen = stats.roundedCycleLength;
  const expectedPeriodLen = Math.max(lastCycle.periodLength, stats.roundedPeriodLength);
  const cycleDayRaw = diffDays(lastCycle.start, targetISO) + 1;
  const expectedNextStart = addDays(lastCycle.start, expectedLen);
  const isTargetAfterToday = compareISO(targetISO, refTodayISO) > 0;

  // Delay handling: while target is <= today (or before future projection anchor) and past expected length
  const isTodayOverdue = compareISO(refTodayISO, expectedNextStart) >= 0;
  const futureAnchor = isTodayOverdue ? addDays(refTodayISO, 1) : expectedNextStart;

  if (compareISO(targetISO, futureAnchor) < 0) {
    // Inside current cycle (either normal days 1..expectedLen, or overdue up to today)
    if (cycleDayRaw > expectedLen) {
      const overdueDays = diffDays(expectedNextStart, targetISO);
      const subtitle =
        overdueDays === 0
          ? `Giorno ${cycleDayRaw} — ciclo atteso oggi`
          : `Giorno ${cycleDayRaw} — ciclo atteso da ${overdueDays} ${overdueDays === 1 ? 'giorno' : 'giorni'}`;
      return {
        hasHistory: true,
        iso: targetISO,
        cycleIndex: cycles.length - 1,
        cycleStart: lastCycle.start,
        expectedLength: expectedLen,
        phase: 'luteal',
        subPhase: 'luteal_late',
        phaseLabel: PHASE_LABELS.luteal,
        cycleDay: cycleDayRaw,
        isPredicted: false,
        isOverdue: true,
        overdueDays,
        daysUntilNext: 0,
        nextPeriodStart: expectedNextStart,
        headline: `Giorno ${cycleDayRaw}`,
        subtitle
      };
    }

    const hasBleed = BLEEDING_FLOWS.has(days[targetISO]?.flow);
    const explicitNoFlow = days[targetISO]?.flow === 'none' || days[targetISO]?.flow === 'spotting';
    const inRecordedPeriod = compareISO(targetISO, lastCycle.periodEnd) <= 0;
    const isPredicted = isTargetAfterToday || (!inRecordedPeriod && !hasBleed);

    const resolved = resolvePhaseForCycleDay(
      cycleDayRaw,
      expectedPeriodLen,
      expectedLen,
      stats.lutealLength,
      hasBleed || inRecordedPeriod,
      explicitNoFlow || (!isTargetAfterToday && !inRecordedPeriod && !hasBleed && compareISO(targetISO, refTodayISO) < 0)
    );

    const daysUntilNext = expectedLen - cycleDayRaw + 1;
    return {
      hasHistory: true,
      iso: targetISO,
      cycleIndex: cycles.length - 1,
      cycleStart: lastCycle.start,
      expectedLength: expectedLen,
      phase: resolved.phase,
      subPhase: resolved.subPhase,
      phaseLabel: PHASE_LABELS[resolved.phase],
      cycleDay: cycleDayRaw,
      isPredicted,
      isOverdue: false,
      overdueDays: 0,
      daysUntilNext,
      nextPeriodStart: expectedNextStart,
      headline: `Giorno ${cycleDayRaw} di ~${expectedLen}`,
      subtitle:
        resolved.phase === 'menstrual' && !isTargetAfterToday
          ? 'Mestruazione in corso'
          : buildForecastWindow(daysUntilNext, stats.variability)
    };
  }

  // 3. Future predicted cycles (projecting forward from futureAnchor)
  const offsetFromAnchor = diffDays(futureAnchor, targetISO);
  const projectedCycleOffset = Math.floor(offsetFromAnchor / expectedLen);
  const projectedCycleDay = (offsetFromAnchor % expectedLen) + 1;
  const projectedStart = addDays(futureAnchor, projectedCycleOffset * expectedLen);
  const projectedNextStart = addDays(projectedStart, expectedLen);

  const resolved = resolvePhaseForCycleDay(
    projectedCycleDay,
    stats.roundedPeriodLength,
    expectedLen,
    stats.lutealLength,
    false,
    false
  );
  const daysUntilNext = expectedLen - projectedCycleDay + 1;

  return {
    hasHistory: true,
    iso: targetISO,
    cycleIndex: cycles.length + projectedCycleOffset,
    cycleStart: projectedStart,
    expectedLength: expectedLen,
    phase: resolved.phase,
    subPhase: resolved.subPhase,
    phaseLabel: PHASE_LABELS[resolved.phase],
    cycleDay: projectedCycleDay,
    isPredicted: true,
    isOverdue: false,
    overdueDays: 0,
    daysUntilNext,
    nextPeriodStart: projectedNextStart,
    headline: `Giorno ${projectedCycleDay} stimato`,
    subtitle: `Previsione · ciclo previsto il ${projectedNextStart.split('-').reverse().join('/')}`
  };
}

/**
 * Analyzes recurring symptoms and moods across phases and cycle days.
 */
export function computeSymptomPatterns(days = {}, cycles = [], stats) {
  if (!cycles.length) return [];
  const entries = Object.entries(days);
  if (!entries.length) return [];

  const buckets = new Map();
  for (const [iso, entry] of entries) {
    if (!entry) continue;
    const tags = [
      ...(Array.isArray(entry.symptoms) ? entry.symptoms : []),
      ...(Array.isArray(entry.moods) ? entry.moods : [])
    ];
    if (!tags.length) continue;

    const status = getDayStatus(iso, cycles, stats, days, iso);
    if (!status.hasHistory || status.beforeHistory || !status.phase) continue;

    const daysBeforeEnd = status.cycleLength ? status.cycleLength - status.cycleDay + 1 : null;

    for (const tag of tags) {
      let bucket = buckets.get(tag);
      if (!bucket) {
        bucket = {
          tag,
          totalCount: 0,
          byPhase: { menstrual: 0, follicular: 0, ovulation: 0, luteal: 0 },
          cycleDays: [],
          daysBeforeEnd: []
        };
        buckets.set(tag, bucket);
      }
      bucket.totalCount += 1;
      bucket.byPhase[status.phase] += 1;
      bucket.cycleDays.push(status.cycleDay);
      if (daysBeforeEnd !== null && daysBeforeEnd >= 1 && daysBeforeEnd <= 7) {
        bucket.daysBeforeEnd.push(daysBeforeEnd);
      }
    }
  }

  const patterns = [];
  for (const bucket of buckets.values()) {
    if (bucket.totalCount < 2) continue;
    const topPhaseEntry = Object.entries(bucket.byPhase).sort((a, b) => b[1] - a[1])[0];
    const [topPhase, topCount] = topPhaseEntry;
    const minDay = Math.min(...bucket.cycleDays);
    const maxDay = Math.max(...bucket.cycleDays);
    const avgBefore =
      bucket.daysBeforeEnd.length >= 2
        ? Math.round(bucket.daysBeforeEnd.reduce((s, n) => s + n, 0) / bucket.daysBeforeEnd.length)
        : null;

    let summary = `Registrato ${bucket.totalCount} volte, soprattutto in ${PHASE_LABELS[topPhase]}`;
    if (topPhase === 'luteal' && avgBefore !== null) {
      summary = `Compare spesso circa ${avgBefore} ${avgBefore === 1 ? 'giorno' : 'giorni'} prima delle mestruazioni (${bucket.totalCount} volte)`;
    } else if (maxDay - minDay <= 5) {
      summary = `Ricorrente tra il giorno ${minDay} e ${maxDay} del ciclo (${PHASE_LABELS[topPhase]})`;
    }

    patterns.push({
      tag: bucket.tag,
      totalCount: bucket.totalCount,
      topPhase,
      topCount,
      minDay,
      maxDay,
      avgBeforePeriod: avgBefore,
      summary
    });
  }

  return patterns.sort((a, b) => b.totalCount - a.totalCount);
}

export function getTodayPatternHints(todayStatus, patterns = []) {
  if (!todayStatus?.hasHistory || !todayStatus.phase || !patterns.length) return [];
  return patterns
    .filter((p) => {
      if (p.topPhase !== todayStatus.phase) return false;
      if (p.avgBeforePeriod !== null && todayStatus.daysUntilNext !== null) {
        return Math.abs(todayStatus.daysUntilNext - p.avgBeforePeriod) <= 2;
      }
      return Math.abs(todayStatus.cycleDay - (p.minDay + p.maxDay) / 2) <= 3;
    })
    .slice(0, 3);
}
