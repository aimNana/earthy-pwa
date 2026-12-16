import assert from 'node:assert/strict';
import test from 'node:test';

import { decryptJSON, encryptJSON, isEncryptedEnvelope } from '../js/crypto.js';
import {
  computeStats,
  computeSymptomPatterns,
  extractCycles,
  getDayStatus,
  getTodayPatternHints
} from '../js/cycle-engine.js';
import { getPersonalizedTips } from '../js/cycle-syncing.js';
import { addDays, diffDays, getMonthGrid, isValidISO } from '../js/dates.js';
import { FIVE_MINUTES_MS, MOOD_CATALOG, recordMoodWithFiveMinRule } from '../js/moods.js';

test('dates: leap years, DST transitions, and Monday-first month grid', () => {
  assert.equal(isValidISO('2024-02-29'), true);
  assert.equal(isValidISO('2026-02-29'), false);
  assert.equal(isValidISO('2026-02-30'), false);

  assert.equal(addDays('2024-02-28', 2), '2024-03-01');
  assert.equal(diffDays('2024-02-28', '2024-03-01'), 2);

  // European DST transitions (March & October 2026)
  assert.equal(addDays('2026-03-28', 2), '2026-03-30');
  assert.equal(diffDays('2026-03-28', '2026-03-30'), 2);
  assert.equal(addDays('2026-10-24', 2), '2026-10-26');
  assert.equal(diffDays('2026-10-24', '2026-10-26'), 2);

  const grid = getMonthGrid(2026, 12); // Dec 1, 2026 is Tuesday -> index 1
  assert.equal(grid.length, 35);
  assert.equal(grid[0].iso, '2026-11-30');
  assert.equal(grid[0].inCurrentMonth, false);
  assert.equal(grid[1].iso, '2026-12-01');
  assert.equal(grid[1].inCurrentMonth, true);
});

test('cycle-engine: ignores isolated spotting, extracts cycles, and excludes outliers', () => {
  const days = {
    // Cycle 1: 2026-08-01..05 (len 28)
    '2026-08-01': { flow: 'medium' },
    '2026-08-02': { flow: 'heavy' },
    '2026-08-03': { flow: 'light' },
    '2026-08-14': { flow: 'spotting' }, // ovulation spotting must NOT start a cycle
    // Cycle 2: 2026-08-29..09-02 (outlier 40 days)
    '2026-08-29': { flow: 'medium' },
    '2026-08-30': { flow: 'medium' },
    // Cycle 3: 2026-10-08..12 (28 days)
    '2026-10-08': { flow: 'medium' },
    '2026-10-10': { flow: 'light' }, // 1-day gap still merged
    // Cycle 4: 2026-11-05..09 (29 days)
    '2026-11-05': { flow: 'medium' },
    // Cycle 5 (current): 2026-12-04
    '2026-12-04': { flow: 'medium' }
  };

  const cyclesAll = extractCycles(days, []);
  assert.equal(cyclesAll.length, 5);
  assert.equal(cyclesAll[0].length, 28);
  assert.equal(cyclesAll[1].length, 40);
  assert.equal(cyclesAll[2].periodLength, 3);
  assert.equal(cyclesAll[2].length, 28);
  assert.equal(cyclesAll[3].length, 29);
  assert.equal(cyclesAll[4].length, null);
  assert.equal(cyclesAll[1].isAutoOutlier, true);

  // Exclude outlier cycle starting 2026-08-29
  const cyclesFiltered = extractCycles(days, ['2026-08-29']);
  const stats = computeStats(cyclesFiltered, { lutealLength: 14 });
  assert.ok(stats.avgCycleLength >= 28 && stats.avgCycleLength <= 29);
  assert.equal(stats.minLength, 28);
  assert.equal(stats.maxLength, 29);
});

test('cycle-engine: phases, delay message ("Giorno 31 — ciclo atteso da 2 giorni"), and future projections', () => {
  const days = {
    '2026-10-18': { flow: 'medium' },
    '2026-11-15': { flow: 'medium' },
    '2026-11-16': { flow: 'heavy' },
    '2026-11-17': { flow: 'medium' },
    '2026-11-18': { flow: 'light' },
    '2026-11-19': { flow: 'light' }
  };
  const cycles = extractCycles(days, []);
  const stats = computeStats(cycles, { lutealLength: 14 });
  assert.equal(stats.roundedCycleLength, 28);

  // Active cycle normal phases
  assert.equal(getDayStatus('2026-11-16', cycles, stats, days, '2026-11-20').phase, 'menstrual');
  assert.equal(getDayStatus('2026-11-22', cycles, stats, days, '2026-11-20').phase, 'follicular');
  assert.equal(getDayStatus('2026-11-28', cycles, stats, days, '2026-11-20').phase, 'ovulation');
  assert.equal(getDayStatus('2026-12-05', cycles, stats, days, '2026-11-20').subPhase, 'luteal_early');
  assert.equal(getDayStatus('2026-12-11', cycles, stats, days, '2026-11-20').subPhase, 'luteal_late');

  // Delay handling on 2026-12-15 (Day 31 of 28-day cycle => expected 2026-12-13, 2 days overdue)
  const overdueStatus = getDayStatus('2026-12-15', cycles, stats, days, '2026-12-15');
  assert.equal(overdueStatus.phase, 'luteal');
  assert.equal(overdueStatus.isOverdue, true);
  assert.equal(overdueStatus.cycleDay, 31);
  assert.equal(overdueStatus.overdueDays, 2);
  assert.equal(overdueStatus.subtitle, 'Giorno 31 — ciclo atteso da 2 giorni');

  // Future 90 days prediction stays valid and predicted
  const futureStatus = getDayStatus(addDays('2026-12-15', 60), cycles, stats, days, '2026-12-15');
  assert.equal(futureStatus.isPredicted, true);
  assert.ok(['menstrual', 'follicular', 'ovulation', 'luteal'].includes(futureStatus.phase));
});

test('cycle-engine: detects recurring symptom patterns and today hints', () => {
  const days = {
    '2026-09-01': { flow: 'medium' },
    '2026-09-26': { symptoms: ['Mal di testa'] }, // 3 days before next
    '2026-09-29': { flow: 'medium' },
    '2026-10-25': { symptoms: ['Mal di testa'] }, // 2 days before next
    '2026-10-27': { flow: 'medium' },
    '2026-11-24': { flow: 'medium' }
  };
  const cycles = extractCycles(days, []);
  const stats = computeStats(cycles, { lutealLength: 14 });
  const patterns = computeSymptomPatterns(days, cycles, stats);

  assert.equal(patterns.length, 1);
  assert.equal(patterns[0].tag, 'Mal di testa');
  assert.equal(patterns[0].topPhase, 'luteal');

  const todayNearEnd = getDayStatus('2026-12-19', cycles, stats, days, '2026-12-19');
  const hints = getTodayPatternHints(todayNearEnd, patterns);
  assert.equal(hints.length, 1);
  assert.equal(hints[0].tag, 'Mal di testa');
});

test('crypto: AES-GCM + PBKDF2 round-trip and wrong password rejection', async () => {
  const sample = { version: 1, days: { '2026-12-15': { flow: 'light', note: 'Prova' } } };
  const envelope = await encryptJSON(sample, '1234');
  assert.equal(isEncryptedEnvelope(envelope), true);

  const decrypted = await decryptJSON(envelope, '1234');
  assert.deepEqual(decrypted, sample);

  await assert.rejects(() => decryptJSON(envelope, '9999'), /PIN o password non corretti/);
});

test('moods: 12 moods catalog and 5-minute smart replacement rule', () => {
  assert.equal(MOOD_CATALOG.length, 12);

  const t0 = 1700000000000;
  const r1 = recordMoodWithFiveMinRule({}, 'tired', t0);
  assert.equal(r1.replaced, false);
  assert.deepEqual(r1.dayEntry.moods, ['Stanca']);
  assert.equal(r1.dayEntry.moodLogs.length, 1);

  // Within 5 minutes -> replaces previous entry
  const r2 = recordMoodWithFiveMinRule(r1.dayEntry, 'peaceful', t0 + 120000);
  assert.equal(r2.replaced, true);
  assert.deepEqual(r2.dayEntry.moods, ['Serena']);
  assert.equal(r2.dayEntry.moodLogs.length, 1);

  // After > 5 minutes from r2 (t0 + 120000) -> appends new mood preserving daily progression
  const r3 = recordMoodWithFiveMinRule(r2.dayEntry, 'stressed', t0 + 120000 + FIVE_MINUTES_MS + 60000);
  assert.equal(r3.replaced, false);
  assert.deepEqual(r3.dayEntry.moods, ['Serena', 'Stressata']);
  assert.equal(r3.dayEntry.moodLogs.length, 2);
});

test('cycle-syncing: adapts Eat/Move/Do tips to logged symptoms and moods', () => {
  const tips = getPersonalizedTips('luteal_early', ['Gonfiore', 'Stanchezza'], ['Stressata']);
  assert.ok(tips.contextNote.includes('Gonfiore'));
  assert.equal(tips.eat.extraTitle, 'Per il gonfiore di oggi');
  assert.equal(tips.move.extraTitle, 'Adattamento stanchezza');
  assert.equal(tips.do.extraTitle, 'Per lo stress di oggi');
});
