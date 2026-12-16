import { decryptJSON, encryptJSON, isEncryptedEnvelope } from './crypto.js';
import {
  BLEEDING_FLOWS,
  computeStats,
  computeSymptomPatterns,
  DEFAULT_MOODS,
  DEFAULT_SYMPTOMS,
  ENERGY_LEVELS,
  extractCycles,
  FLOW_LEVELS,
  getDayStatus,
  getTodayPatternHints,
  PHASE_LABELS
} from './cycle-engine.js';
import { CYCLE_DISCLAIMER, CYCLE_SYNCING, getPersonalizedTips } from './cycle-syncing.js';
import { addDays, compareISO, diffDays, formatDateIT, getYearMonth, isValidISO, todayISO } from './dates.js';
import { createMoodSvg, getLatestDayMood, getMoodMeta, MOOD_CATALOG, recordMoodWithFiveMinRule } from './moods.js';
import {
  createDefaultData,
  loadVaultState,
  normalizeData,
  removePin,
  saveVault,
  setPin,
  unlockVault,
  wipeVault
} from './storage.js';
import { renderAnalytics, renderMedicalReportContent } from './ui-analytics.js';
import { renderCalendar } from './ui-calendar.js';
import { renderHormoneChart } from './ui-hormones.js';
import { renderCycleRing } from './ui-ring.js';

const HAS_POPOVER = Object.hasOwn(HTMLElement.prototype, 'popover');

const appState = {
  tab: 'today',
  data: createDefaultData(),
  pinEnabled: false,
  activePin: null,
  previewPhase: null,
  tipsSubPhase: null,
  hormoneInspectDay: null,
  analyticsYear: getYearMonth(todayISO()).year,
  calendarYM: getYearMonth(todayISO()),
  selectedCalDayISO: todayISO(),
  editingDayISO: null,
  pendingBackupEnvelope: null,
  pendingBackupPlainData: null,
  deferredInstallPrompt: null,
  isAppInstalled: false,
  installBannerDismissed: false
};

try {
  appState.installBannerDismissed = sessionStorage.getItem('earthy_install_dismissed') === '1';
} catch {
  // Ignore sessionStorage restrictions
}

function $(id) {
  return document.getElementById(id);
}

function getDerived() {
  const cycles = extractCycles(appState.data.days, appState.data.excludedCycles);
  const stats = computeStats(cycles, appState.data.settings);
  const patterns = computeSymptomPatterns(appState.data.days, cycles, stats);
  const today = todayISO();
  const todayStatus = getDayStatus(today, cycles, stats, appState.data.days, today);
  return { cycles, stats, patterns, today, todayStatus };
}

async function persist() {
  await saveVault(appState.data, appState.pinEnabled ? appState.activePin : null);
}

function showToast(message) {
  const el = $('toast');
  if (!el) return;
  el.textContent = message;
  el.dataset.open = 'true';
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    el.dataset.open = 'false';
  }, 2800);
}

function getVisibleTags(defaults, custom, hidden) {
  const hiddenSet = new Set(hidden);
  const merged = [...defaults];
  for (const tag of custom) {
    if (!merged.includes(tag)) merged.push(tag);
  }
  return merged.filter((tag) => !hiddenSet.has(tag));
}

function getUserInitial() {
  const name = (appState.data.profile?.name || '').trim();
  return name ? name.charAt(0).toUpperCase() : 'E';
}

function closeProfileMenu() {
  const menu = $('profile-menu');
  if (!menu) return;
  if (HAS_POPOVER) {
    try {
      if (menu.matches(':popover-open')) menu.hidePopover();
    } catch {
      // Ignore if not open
    }
  } else {
    menu.classList.remove('is-open');
  }
}

function setupDialogFallbacks() {
  const dialogs = document.querySelectorAll('dialog');
  for (const dialog of dialogs) {
    dialog.addEventListener('close', () => {
      queueMicrotask(() => {
        dialog.returnValue = '';
      });
    });
  }

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e, dialog)) {
          dialog.close();
        }
        pressedOutside = false;
      });
    }
  }

  if (!HAS_POPOVER) {
    const btn = $('profile-menu-btn');
    const menu = $('profile-menu');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      menu.classList.toggle('is-open');
    });
    document.addEventListener('click', (e) => {
      if (menu.classList.contains('is-open') && !menu.contains(e.target) && e.target !== btn) {
        menu.classList.remove('is-open');
      }
    });
  }
}

function switchTab(nextTab) {
  appState.tab = nextTab;
  for (const section of document.querySelectorAll('.tab-view')) {
    section.hidden = section.dataset.view !== nextTab;
  }
  for (const btn of document.querySelectorAll('.nav-tab-btn')) {
    const active = btn.dataset.tab === nextTab;
    btn.setAttribute('aria-current', active ? 'page' : 'false');
    btn.dataset.active = String(active);
  }
  renderActiveView();
}

function renderActiveView() {
  const derived = getDerived();
  renderHeaderStatus(derived);
  if (appState.tab === 'today') renderTodayView(derived);
  if (appState.tab === 'tips') renderTipsView(derived);
  if (appState.tab === 'analytics') renderAnalyticsView(derived);
  if ($('calendar-dialog').open) renderCalendarView(derived);
}

/* ---------- PWA Install Prompt & Standalone Detection ---------- */

function isRunningStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    window.navigator.standalone === true
  );
}

function detectInstallPlatform() {
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
    return 'ios';
  }
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

function updateInstallUi() {
  const standalone = isRunningStandalone() || appState.isAppInstalled;
  $('menu-install-app').hidden = standalone;
  $('install-pwa-banner').hidden = standalone || appState.installBannerDismissed;
}

function openInstallGuideDialog() {
  const platform = detectInstallPlatform();
  const intro = $('install-dialog-intro');
  const stepsList = $('install-dialog-steps');
  stepsList.replaceChildren();

  let steps;
  if (platform === 'ios') {
    intro.textContent = 'Su iPhone e iPad puoi aggiungere Earthy alla schermata Home in 3 tocchi:';
    steps = [
      'Apri questa pagina in Safari (se stai usando un altro browser, copiala in Safari).',
      'Tocca il pulsante Condividi (il quadrato con la freccia verso l’alto).',
      'Scorri e tocca “Aggiungi alla schermata Home”, poi conferma con “Aggiungi”.'
    ];
  } else if (platform === 'android') {
    intro.textContent = 'Su Android puoi installare Earthy come app a schermo intero dal menu del browser:';
    steps = [
      'Apri il menu del browser (⋮ in alto a destra su Chrome).',
      'Tocca “Installa app” oppure “Aggiungi a schermata Home”.',
      'Conferma su “Installa”: troverai l’icona di Earthy tra le tue app.'
    ];
  } else {
    intro.textContent = 'Puoi installare Earthy sul computer (o riaprirla dall’icona dedicata se l’hai già installata):';
    steps = [
      'Su Chrome o Edge clicca sull’icona “Installa” a destra nella barra degli indirizzi.',
      'Su Safari su Mac scegli File → Aggiungi al Dock.',
      'Dopo l’installazione Earthy si apre in una finestra dedicata e funziona anche offline.'
    ];
  }

  for (const text of steps) {
    const li = document.createElement('li');
    li.textContent = text;
    stepsList.appendChild(li);
  }
  $('install-pwa-dialog').showModal();
}

async function triggerPwaInstall() {
  closeProfileMenu();
  if (isRunningStandalone()) {
    updateInstallUi();
    return;
  }
  if (appState.deferredInstallPrompt) {
    const promptEvent = appState.deferredInstallPrompt;
    appState.deferredInstallPrompt = null;
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice?.outcome === 'accepted') {
        appState.isAppInstalled = true;
        updateInstallUi();
        showToast('Earthy installata sul dispositivo');
      }
    } catch {
      openInstallGuideDialog();
    }
    return;
  }
  openInstallGuideDialog();
}

function renderHeaderStatus({ today }) {
  const todayEntry = appState.data.days[today];
  const latestMood = getLatestDayMood(todayEntry);
  const moodBtn = $('header-mood-btn');
  const moodIcon = $('header-mood-icon');
  const moodLabel = $('header-mood-label');

  moodIcon.replaceChildren();
  if (latestMood) {
    moodBtn.dataset.empty = 'false';
    moodIcon.appendChild(createMoodSvg(latestMood.id, 18));
    moodLabel.textContent = latestMood.label;
  } else {
    moodBtn.dataset.empty = 'true';
    moodLabel.textContent = '+ Mood';
  }

  const initial = getUserInitial();
  const displayName = (appState.data.profile?.name || '').trim() || 'Earthy';
  $('header-avatar-initial').textContent = initial;
  $('menu-avatar-initial').textContent = initial;
  $('menu-user-name').textContent = displayName;
  $('menu-pin-badge').textContent = appState.pinEnabled ? 'On' : 'Off';
  $('menu-lock-now').hidden = !appState.pinEnabled;
  updateInstallUi();
}

function renderTodayView(derived) {
  const { cycles, stats, patterns, today, todayStatus } = derived;

  const onboardingCard = $('onboarding-card');
  onboardingCard.hidden = cycles.length > 0 || appState.data.onboardingDismissed;

  const heroPill = $('hero-phase-pill');
  const activePhaseForPill = appState.previewPhase || todayStatus.phase;
  if (activePhaseForPill) {
    heroPill.hidden = false;
    heroPill.dataset.phase = activePhaseForPill;
    if (appState.previewPhase) {
      heroPill.textContent = `Anteprima · ${PHASE_LABELS[appState.previewPhase]}`;
    } else if (todayStatus.isOverdue) {
      heroPill.textContent = `Ritardo · G${todayStatus.cycleDay}`;
    } else if (todayStatus.subPhase === 'luteal_early') {
      heroPill.textContent = 'Luteale · Iniziale';
    } else if (todayStatus.subPhase === 'luteal_late') {
      heroPill.textContent = 'Luteale · Tardiva';
    } else {
      heroPill.textContent = todayStatus.phaseLabel;
    }
  } else {
    heroPill.hidden = true;
  }

  renderCycleRing($('ring-host'), {
    todayStatus,
    stats,
    previewPhase: appState.previewPhase,
    onSelectPhase: (phaseId) => {
      appState.previewPhase = phaseId;
      appState.hormoneInspectDay = null;
      renderTodayView(getDerived());
    },
    onResetPreview: () => {
      appState.previewPhase = null;
      appState.hormoneInspectDay = null;
      renderTodayView(getDerived());
    }
  });

  const headlineEl = $('today-headline');
  const subtitleEl = $('today-subtitle');
  const statusCard = $('today-status-card');

  if (appState.previewPhase) {
    statusCard.dataset.phase = appState.previewPhase;
    const syncKey = appState.previewPhase === 'luteal' ? 'luteal_early' : appState.previewPhase;
    headlineEl.textContent = `Anteprima: ${CYCLE_SYNCING[syncKey].title}`;
    subtitleEl.textContent = 'Stai esplorando questa fase sull’anello';
  } else if (todayStatus.hasHistory) {
    statusCard.dataset.phase = todayStatus.phase || 'none';
    headlineEl.textContent = todayStatus.headline;
    subtitleEl.textContent = todayStatus.subtitle;
  } else {
    statusCard.dataset.phase = 'none';
    const name = (appState.data.profile?.name || '').trim();
    headlineEl.textContent = name ? `Ciao ${name}` : 'Benvenuta in Earthy';
    subtitleEl.textContent = 'Segna il tuo primo giorno di mestruazione o importa gli ultimi cicli';
  }

  // Single primary action under ring
  const quickBtn = $('quick-period-btn');
  const todayEntry = appState.data.days[today];
  quickBtn.textContent = BLEEDING_FLOWS.has(todayEntry?.flow)
    ? 'Aggiorna flusso'
    : 'Registra mestruazione';

  const logSummary = $('today-logged-summary');
  const parts = [];
  if (todayEntry?.flow && todayEntry.flow !== 'none') {
    const fObj = FLOW_LEVELS.find((f) => f.id === todayEntry.flow);
    if (fObj) parts.push(`Flusso: ${fObj.label}`);
  }
  if (todayEntry?.energy) {
    const eObj = ENERGY_LEVELS.find((e) => e.id === todayEntry.energy);
    if (eObj) parts.push(`Energia: ${eObj.label}`);
  }
  if (todayEntry?.note && todayEntry.note.trim()) parts.push('Nota salvata');
  if (parts.length > 0) {
    logSummary.hidden = false;
    logSummary.textContent = parts.join(' · ');
  } else {
    logSummary.hidden = true;
  }

  // Inline Today Symptoms Card
  const symptomsChips = $('today-symptoms-chips');
  const visibleSymptoms = getVisibleTags(
    DEFAULT_SYMPTOMS,
    appState.data.customSymptoms,
    appState.data.hiddenSymptoms
  );
  const todaySymptomsSet = new Set(todayEntry?.symptoms || []);
  symptomsChips.replaceChildren();
  for (const symptom of visibleSymptoms) {
    const isSelected = todaySymptomsSet.has(symptom);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.dataset.selected = String(isSelected);
    btn.setAttribute('aria-pressed', String(isSelected));
    btn.textContent = symptom;
    btn.addEventListener('click', () => toggleDaySymptom(today, symptom));
    symptomsChips.appendChild(btn);
  }
  const selectedSymCount = todaySymptomsSet.size;
  $('today-symptoms-count').textContent =
    selectedSymCount > 0
      ? `${selectedSymCount} ${selectedSymCount === 1 ? 'sintomo registrato' : 'sintomi registrati'} oggi`
      : 'Tocca per salvare subito i sintomi di oggi';

  // Compact Home Cycle Syncing Cards
  const syncingKey = appState.previewPhase
    ? appState.previewPhase === 'luteal'
      ? 'luteal_early'
      : appState.previewPhase
    : todayStatus.subPhase || 'follicular';
  const syncData = CYCLE_SYNCING[syncingKey];
  $('syncing-card').dataset.phase = syncData.phase;
  $('sync-title').textContent = syncData.homeSummary.title;
  $('home-eat-desc').textContent = syncData.homeSummary.eat;
  $('home-move-desc').textContent = syncData.homeSummary.move;
  $('home-do-desc').textContent = syncData.homeSummary.do;

  // Hormone Curve Graph
  renderHormoneChart($('hormones-host'), {
    todayStatus,
    stats,
    previewPhase: appState.previewPhase,
    inspectDay: appState.hormoneInspectDay,
    onInspectDay: (day) => {
      appState.hormoneInspectDay = day;
      renderTodayView(getDerived());
    }
  });

  // Personal Pattern Hints
  const hintsCard = $('today-patterns-card');
  const hintsList = $('today-patterns-list');
  const hints = appState.previewPhase ? [] : getTodayPatternHints(todayStatus, patterns);
  if (hints.length > 0) {
    hintsCard.hidden = false;
    hintsList.replaceChildren();
    for (const h of hints) {
      const li = document.createElement('li');
      li.textContent = `${h.tag}: ${h.summary}`;
      hintsList.appendChild(li);
    }
  } else {
    hintsCard.hidden = true;
  }
}

function renderTipsView({ today, todayStatus }) {
  const defaultSub = todayStatus.subPhase || 'follicular';
  const activeSub = appState.tipsSubPhase || defaultSub;
  const activePhase = CYCLE_SYNCING[activeSub].phase;

  const badge = $('tips-day-badge');
  badge.dataset.phase = activePhase;
  badge.textContent =
    todayStatus.hasHistory && todayStatus.cycleDay && activeSub === defaultSub
      ? `Giorno ${todayStatus.cycleDay} · ${PHASE_LABELS[activePhase]}`
      : CYCLE_SYNCING[activeSub].title;

  for (const btn of $('tips-phase-switcher').querySelectorAll('.phase-switch-btn')) {
    const targetSub = btn.dataset.phaseBtn;
    const matches =
      btn.dataset.phaseBtn === activeSub ||
      (targetSub === 'luteal_early' && activeSub === 'luteal_late');
    btn.dataset.active = String(matches);
  }

  const todayEntry = appState.data.days[today] || {};
  const todaySymptoms = Array.isArray(todayEntry.symptoms) ? todayEntry.symptoms : [];
  const todayMoods = Array.isArray(todayEntry.moods) ? todayEntry.moods : [];
  const isTodayContext = activeSub === defaultSub;
  const personalized = getPersonalizedTips(
    activeSub,
    isTodayContext ? todaySymptoms : [],
    isTodayContext ? todayMoods : []
  );

  // Context Card
  const eyebrow = $('tips-context-eyebrow');
  const resetPhaseBtn = $('tips-reset-phase-btn');
  if (isTodayContext) {
    eyebrow.textContent = 'Personalizzato su oggi';
    resetPhaseBtn.hidden = true;
  } else {
    eyebrow.textContent = 'Stai esplorando un’altra fase';
    const currentPhaseLabel = PHASE_LABELS[CYCLE_SYNCING[defaultSub].phase];
    resetPhaseBtn.textContent = todayStatus.hasHistory
      ? `↩ Torna a ${currentPhaseLabel}`
      : '↩ Torna alla fase attuale';
    resetPhaseBtn.hidden = false;
  }

  const signalsWrap = $('tips-active-signals');
  signalsWrap.replaceChildren();
  if (isTodayContext && (todaySymptoms.length > 0 || todayMoods.length > 0)) {
    signalsWrap.hidden = false;
    for (const moodLabel of todayMoods) {
      const meta = getMoodMeta(moodLabel);
      const mPill = document.createElement('span');
      mPill.className = 'mood-inline-pill';
      if (meta) {
        mPill.appendChild(createMoodSvg(meta.id, 16));
      }
      const mLbl = document.createElement('span');
      mLbl.textContent = meta ? meta.label : moodLabel;
      mPill.appendChild(mLbl);
      signalsWrap.appendChild(mPill);
    }
    for (const s of todaySymptoms) {
      const chip = document.createElement('span');
      chip.className = 'chip-readonly';
      chip.textContent = s;
      signalsWrap.appendChild(chip);
    }
  } else {
    signalsWrap.hidden = true;
  }
  $('tips-context-note').textContent = personalized.contextNote;

  // 3 Rich Editorial Guide Cards
  const host = $('tips-guides-host');
  host.replaceChildren();

  const guides = [
    { kind: 'eat', title: 'Alimentazione', data: personalized.eat },
    { kind: 'move', title: 'Movimento', data: personalized.move },
    { kind: 'do', title: 'Focus & Cura', data: personalized.do }
  ];

  for (const g of guides) {
    const card = document.createElement('section');
    card.className = 'card';

    const band = document.createElement('div');
    band.className = 'guide-band';
    band.dataset.kind = g.kind;
    const h2 = document.createElement('h2');
    h2.className = 'guide-band-title';
    h2.textContent = g.title;
    const bSpan = document.createElement('span');
    bSpan.className = 'guide-band-badge';
    bSpan.textContent = g.data.badge;
    band.append(h2, bSpan);
    card.appendChild(band);

    const b1 = document.createElement('div');
    b1.className = 'guide-block';
    const b1Title = document.createElement('h3');
    b1Title.textContent = g.data.primaryTitle;
    const b1Body = document.createElement('p');
    b1Body.textContent = g.data.primaryBody;
    b1.append(b1Title, b1Body);
    card.appendChild(b1);

    const b2 = document.createElement('div');
    b2.className = 'guide-block';
    const b2Title = document.createElement('h3');
    b2Title.textContent = g.data.extraTitle;
    const b2Body = document.createElement('p');
    b2Body.textContent = g.data.extraBody;
    b2.append(b2Title, b2Body);
    card.appendChild(b2);

    host.appendChild(card);
  }

  $('tips-disclaimer').textContent = CYCLE_DISCLAIMER;
}

function renderCalendarView({ cycles, stats, today }) {
  renderCalendar($('calendar-host'), {
    year: appState.calendarYM.year,
    month: appState.calendarYM.month,
    todayISO: today,
    selectedISO: appState.selectedCalDayISO,
    cycles,
    stats,
    days: appState.data.days,
    onPrevMonth: () => {
      let { year, month } = appState.calendarYM;
      month -= 1;
      if (month < 1) {
        month = 12;
        year -= 1;
      }
      appState.calendarYM = { year, month };
      renderCalendarView(getDerived());
    },
    onNextMonth: () => {
      let { year, month } = appState.calendarYM;
      month += 1;
      if (month > 12) {
        month = 1;
        year += 1;
      }
      appState.calendarYM = { year, month };
      renderCalendarView(getDerived());
    },
    onGoToday: () => {
      const t = todayISO();
      appState.calendarYM = getYearMonth(t);
      appState.selectedCalDayISO = t;
      renderCalendarView(getDerived());
    },
    onSelectDay: (iso) => {
      appState.selectedCalDayISO = iso;
      appState.calendarYM = getYearMonth(iso);
      renderCalendarView(getDerived());
    },
    onEditDay: (iso) => openDayDialog(iso)
  });
}

function openCalendarDialog() {
  const t = todayISO();
  appState.selectedCalDayISO = t;
  appState.calendarYM = getYearMonth(t);
  renderCalendarView(getDerived());
  $('calendar-dialog').showModal();
}

function renderAnalyticsView({ cycles, stats, patterns }) {
  renderAnalytics($('analytics-host'), {
    cycles,
    stats,
    patterns,
    selectedYear: appState.analyticsYear,
    onChangeYear: (yr) => {
      appState.analyticsYear = yr;
      renderAnalyticsView(getDerived());
    },
    onToggleExclude: async (startISO) => {
      const list = new Set(appState.data.excludedCycles);
      if (list.has(startISO)) list.delete(startISO);
      else list.add(startISO);
      appState.data.excludedCycles = [...list];
      await persist();
      renderActiveView();
    },
    onOpenReport: () => openReportDialog(),
    onOpenPastCycles: () => openPastCyclesDialog(),
    onOpenTodaySymptoms: () => {
      switchTab('today');
      $('today-symptoms-card').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });
}

/* ---------- Full-Screen 12-Mood Check-in ---------- */

function shouldShowDailyMoodPrompt() {
  if (appState.data.settings?.moodCheckinEnabled === false) return false;
  const today = todayISO();
  if (appState.data.lastMoodPromptDate === today) return false;
  if (getLatestDayMood(appState.data.days[today])) return false;
  return true;
}

function openMoodDialog() {
  const today = todayISO();
  const name = (appState.data.profile?.name || '').trim();
  const latestMood = getLatestDayMood(appState.data.days[today]);

  $('mood-dialog-date').textContent = formatDateIT(today, 'long');
  $('mood-dialog-title').textContent = name
    ? `Ciao ${name}, in questo momento come ti senti?`
    : 'In questo momento, come ti senti?';

  const grid = $('mood-grid');
  grid.replaceChildren();
  for (const mood of MOOD_CATALOG) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mood-tile-btn';
    btn.dataset.active = String(latestMood?.id === mood.id);
    btn.appendChild(createMoodSvg(mood.id, 66));

    const lbl = document.createElement('span');
    lbl.textContent = mood.label;
    btn.appendChild(lbl);

    btn.addEventListener('click', async () => {
      const { dayEntry, replaced, meta } = recordMoodWithFiveMinRule(appState.data.days[today], mood.id);
      appState.data.days[today] = dayEntry;
      appState.data.lastMoodPromptDate = today;
      await persist();
      $('mood-dialog').close();
      renderActiveView();
      showToast(replaced ? `Mood aggiornato a ${meta.label}` : `Mood salvato: ${meta.label}`);
    });

    grid.appendChild(btn);
  }

  $('mood-dialog').showModal();
}

/* ---------- Options / Settings Modals ---------- */

function openProfileDialog() {
  closeProfileMenu();
  const name = appState.data.profile?.name || '';
  $('profile-name-input').value = name;
  $('profile-preview-avatar').textContent = getUserInitial();
  $('profile-mood-toggle').checked = appState.data.settings?.moodCheckinEnabled !== false;
  $('profile-dialog').showModal();
}

function openCycleSettingsDialog() {
  closeProfileMenu();
  const { cycles } = getDerived();
  $('setting-cycles-count').textContent = `${cycles.length} cicli nello storico`;
  $('setting-luteal').value = String(appState.data.settings.lutealLength || 14);
  $('setting-default-cycle').value = String(appState.data.settings.defaultCycleLength || 28);
  $('setting-default-period').value = String(appState.data.settings.defaultPeriodLength || 5);
  $('cycle-settings-dialog').showModal();
}

function openPinSettingsDialog() {
  closeProfileMenu();
  const titleEl = $('pin-status-title');
  const textEl = $('pin-status-text');
  const enableBtn = $('pin-enable-btn');
  const changeBtn = $('pin-change-btn');
  const lockBtn = $('pin-lock-now-btn');
  const removeBtn = $('pin-remove-btn');

  if (appState.pinEnabled) {
    titleEl.textContent = 'PIN attivo · Dati cifrati (AES-GCM)';
    textEl.textContent = 'L’app richiede il tuo PIN all’apertura e cifra l’archivio IndexedDB.';
    enableBtn.hidden = true;
    changeBtn.hidden = false;
    lockBtn.hidden = false;
    removeBtn.hidden = false;
  } else {
    titleEl.textContent = 'PIN disattivato';
    textEl.textContent = 'Accesso diretto all’apertura. Puoi attivare un PIN facoltativo per cifrare tutti i dati in locale con AES-GCM.';
    enableBtn.hidden = false;
    changeBtn.hidden = true;
    lockBtn.hidden = true;
    removeBtn.hidden = true;
  }

  $('pin-settings-dialog').showModal();
}

function openBackupMenuDialog() {
  closeProfileMenu();
  $('backup-menu-dialog').showModal();
}

/* ---------- Day Logger Modal ---------- */

function openDayDialog(iso) {
  appState.editingDayISO = iso;
  const { cycles, stats, today } = getDerived();
  const status = getDayStatus(iso, cycles, stats, appState.data.days, today);
  const existing = appState.data.days[iso] || {};

  $('day-dialog-title').textContent = formatDateIT(iso, 'long');
  $('day-date-picker').value = iso;
  const badge = $('day-dialog-phase');
  if (status.hasHistory && status.phase) {
    badge.hidden = false;
    badge.dataset.phase = status.phase;
    badge.textContent = `${status.phaseLabel} · G${status.cycleDay}`;
  } else {
    badge.hidden = true;
  }

  const flowGroup = $('day-flow-group');
  flowGroup.replaceChildren();
  const flowChoices = [{ id: 'none', label: 'Nessuno' }, ...FLOW_LEVELS];
  const currentFlow = existing.flow || 'none';
  for (const f of flowChoices) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.dataset.value = f.id;
    btn.dataset.selected = String(currentFlow === f.id);
    btn.textContent = f.label;
    btn.addEventListener('click', () => {
      for (const sibling of flowGroup.querySelectorAll('.chip-btn')) {
        sibling.dataset.selected = String(sibling === btn);
      }
    });
    flowGroup.appendChild(btn);
  }

  const energyGroup = $('day-energy-group');
  energyGroup.replaceChildren();
  const currentEnergy = existing.energy || '';
  for (const e of ENERGY_LEVELS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.dataset.value = e.id;
    btn.dataset.selected = String(currentEnergy === e.id);
    btn.textContent = e.label;
    btn.addEventListener('click', () => {
      const wasSelected = btn.dataset.selected === 'true';
      for (const sibling of energyGroup.querySelectorAll('.chip-btn')) {
        sibling.dataset.selected = 'false';
      }
      if (!wasSelected) btn.dataset.selected = 'true';
    });
    energyGroup.appendChild(btn);
  }

  const symGroup = $('day-symptoms-group');
  symGroup.replaceChildren();
  const visibleSymptoms = getVisibleTags(
    DEFAULT_SYMPTOMS,
    appState.data.customSymptoms,
    appState.data.hiddenSymptoms
  );
  const selectedSym = new Set(existing.symptoms || []);
  for (const s of visibleSymptoms) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.dataset.value = s;
    btn.dataset.selected = String(selectedSym.has(s));
    btn.textContent = s;
    btn.addEventListener('click', () => {
      btn.dataset.selected = String(btn.dataset.selected !== 'true');
    });
    symGroup.appendChild(btn);
  }

  const moodGroup = $('day-moods-group');
  moodGroup.replaceChildren();
  const catalogMoodLabels = MOOD_CATALOG.map((m) => m.label);
  const allMoodBase = [...new Set([...catalogMoodLabels, ...DEFAULT_MOODS])];
  const visibleMoods = getVisibleTags(allMoodBase, appState.data.customMoods, appState.data.hiddenMoods);
  const selectedMood = new Set(existing.moods || []);
  for (const m of visibleMoods) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.dataset.value = m;
    btn.dataset.selected = String(selectedMood.has(m));
    btn.textContent = m;
    btn.addEventListener('click', () => {
      btn.dataset.selected = String(btn.dataset.selected !== 'true');
    });
    moodGroup.appendChild(btn);
  }

  $('day-note-input').value = existing.note || '';
  $('day-clear-btn').hidden = !appState.data.days[iso];

  const dialog = $('day-dialog');
  if (!dialog.open) dialog.showModal();
}

async function saveDayDialog() {
  const iso = appState.editingDayISO;
  if (!iso) return;
  const existing = appState.data.days[iso] || {};

  const flowBtn = $('day-flow-group').querySelector('.chip-btn[data-selected="true"]');
  const flow = flowBtn ? flowBtn.dataset.value : 'none';

  const energyBtn = $('day-energy-group').querySelector('.chip-btn[data-selected="true"]');
  const energy = energyBtn ? energyBtn.dataset.value : '';

  const symptoms = [...$('day-symptoms-group').querySelectorAll('.chip-btn[data-selected="true"]')].map(
    (b) => b.dataset.value
  );
  const moods = [...$('day-moods-group').querySelectorAll('.chip-btn[data-selected="true"]')].map(
    (b) => b.dataset.value
  );
  const note = $('day-note-input').value.trim();

  const existingLogs = Array.isArray(existing.moodLogs)
    ? existing.moodLogs.filter((l) => moods.includes(l.label))
    : [];

  if (flow === 'none' && !energy && symptoms.length === 0 && moods.length === 0 && !note) {
    delete appState.data.days[iso];
  } else {
    appState.data.days[iso] = { flow, energy, symptoms, moods, moodLogs: existingLogs, note };
  }

  appState.selectedCalDayISO = iso;
  await persist();
  $('day-dialog').close();
  renderActiveView();
  showToast('Giornata salvata');
}

async function clearDayDialog() {
  const iso = appState.editingDayISO;
  if (!iso) return;
  delete appState.data.days[iso];
  await persist();
  $('day-dialog').close();
  renderActiveView();
  showToast('Dati della giornata rimossi');
}

/* ---------- Forgotten Period / Period Start Modal ---------- */

function applyPeriodStartSelection(startISO) {
  const today = todayISO();
  const { stats } = getDerived();
  $('period-start-date').value = startISO;

  for (const btn of $('period-quick-dates').querySelectorAll('.chip-btn')) {
    const offset = Number(btn.dataset.offset);
    btn.dataset.selected = String(addDays(today, offset) === startISO);
  }

  const daysAgo = diffDays(startISO, today);
  if (daysAgo <= 0 || daysAgo <= 6) {
    $('period-end-date').value = today;
  } else {
    const estEnd = addDays(startISO, Math.max(0, Math.round(stats.avgPeriodLength) - 1));
    $('period-end-date').value = compareISO(estEnd, today) > 0 ? today : estEnd;
  }
}

function openPeriodStartDialog() {
  const today = todayISO();
  $('period-start-date').max = today;
  $('period-end-date').max = today;
  $('period-start-error').textContent = '';

  const flowGroup = $('period-flow-group');
  flowGroup.replaceChildren();
  for (const f of FLOW_LEVELS.filter((x) => x.isPeriod)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.dataset.value = f.id;
    btn.dataset.selected = String(f.id === 'medium');
    btn.textContent = f.label;
    btn.addEventListener('click', () => {
      for (const sibling of flowGroup.querySelectorAll('.chip-btn')) {
        sibling.dataset.selected = String(sibling === btn);
      }
    });
    flowGroup.appendChild(btn);
  }

  applyPeriodStartSelection(today);
  $('period-start-dialog').showModal();
}

async function savePeriodStartDialog(e) {
  e.preventDefault();
  const today = todayISO();
  const startISO = $('period-start-date').value;
  const endISO = $('period-end-date').value;

  if (!isValidISO(startISO) || !isValidISO(endISO)) {
    $('period-start-error').textContent = 'Seleziona date valide.';
    return;
  }
  if (compareISO(startISO, today) > 0 || compareISO(endISO, today) > 0) {
    $('period-start-error').textContent = 'Non puoi registrare giorni futuri.';
    return;
  }
  if (compareISO(startISO, endISO) > 0) {
    $('period-start-error').textContent = 'La data di fine deve essere uguale o successiva a quella di inizio.';
    return;
  }

  const spanDays = diffDays(startISO, endISO) + 1;
  if (spanDays > 12) {
    $('period-start-error').textContent = 'Puoi registrare al massimo 12 giorni consecutivi per un singolo flusso.';
    return;
  }

  const flowBtn = $('period-flow-group').querySelector('.chip-btn[data-selected="true"]');
  const chosenFlow = flowBtn ? flowBtn.dataset.value : 'medium';

  for (let i = 0; i < spanDays; i++) {
    const iso = addDays(startISO, i);
    const existing = appState.data.days[iso] || {};
    appState.data.days[iso] = {
      flow: chosenFlow,
      energy: existing.energy || '',
      symptoms: Array.isArray(existing.symptoms) ? existing.symptoms : [],
      moods: Array.isArray(existing.moods) ? existing.moods : [],
      moodLogs: Array.isArray(existing.moodLogs) ? existing.moodLogs : [],
      note: existing.note || ''
    };
  }

  appState.data.onboardingDismissed = true;
  await persist();
  $('period-start-dialog').close();
  renderActiveView();
  showToast(
    startISO === endISO
      ? `Mestruazione salvata per il ${formatDateIT(startISO, 'short')}`
      : `Mestruazione salvata dal ${formatDateIT(startISO, 'short')} al ${formatDateIT(endISO, 'short')}`
  );
}

/* ---------- Past Cycles Bulk Entry Modal ---------- */

function appendPastCycleRow(startVal = '', durationVal = '5') {
  const list = $('past-cycles-rows');
  const row = document.createElement('div');
  row.className = 'past-cycle-row';

  const dateInput = document.createElement('input');
  dateInput.type = 'date';
  dateInput.className = 'input-field past-start-input';
  dateInput.value = startVal;
  dateInput.max = todayISO();
  dateInput.setAttribute('aria-label', 'Data inizio mestruazione');

  const lenInput = document.createElement('input');
  lenInput.type = 'number';
  lenInput.className = 'input-field past-len-input';
  lenInput.min = '1';
  lenInput.max = '10';
  lenInput.value = durationVal;
  lenInput.setAttribute('aria-label', 'Durata flusso in giorni');

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'btn btn-ghost btn-xs';
  delBtn.textContent = 'Rimuovi';
  delBtn.addEventListener('click', () => {
    if (list.children.length > 1) row.remove();
  });

  row.append(dateInput, lenInput, delBtn);
  list.appendChild(row);
}

function openPastCyclesDialog() {
  const list = $('past-cycles-rows');
  list.replaceChildren();
  const defLen = String(appState.data.settings.defaultPeriodLength || 5);
  appendPastCycleRow('', defLen);
  appendPastCycleRow('', defLen);
  appendPastCycleRow('', defLen);
  $('past-cycles-error').textContent = '';
  $('past-cycles-dialog').showModal();
}

async function savePastCyclesDialog(e) {
  e.preventDefault();
  const rows = [...$('past-cycles-rows').querySelectorAll('.past-cycle-row')];
  const entries = [];

  for (const row of rows) {
    const start = row.querySelector('.past-start-input').value;
    const len = Number(row.querySelector('.past-len-input').value) || 5;
    if (!start) continue;
    if (!isValidISO(start)) {
      $('past-cycles-error').textContent = 'Controlla che tutte le date siano valide.';
      return;
    }
    entries.push({ start, len: Math.min(10, Math.max(1, Math.round(len))) });
  }

  if (entries.length === 0) {
    $('past-cycles-error').textContent = 'Inserisci almeno una data di inizio.';
    return;
  }

  for (const item of entries) {
    for (let offset = 0; offset < item.len; offset++) {
      const iso = addDays(item.start, offset);
      const existing = appState.data.days[iso] || {};
      if (!BLEEDING_FLOWS.has(existing.flow)) {
        appState.data.days[iso] = {
          flow: offset < 2 ? 'medium' : 'light',
          energy: existing.energy || '',
          symptoms: existing.symptoms || [],
          moods: existing.moods || [],
          moodLogs: existing.moodLogs || [],
          note: existing.note || ''
        };
      }
    }
  }

  appState.data.onboardingDismissed = true;
  await persist();
  $('past-cycles-dialog').close();
  if ($('cycle-settings-dialog').open) {
    $('setting-cycles-count').textContent = `${getDerived().cycles.length} cicli nello storico`;
  }
  renderActiveView();
  showToast(`Aggiunti ${entries.length} cicli allo storico`);
}

/* ---------- Custom Tags Modal ---------- */

function renderTagsDialogList() {
  const symList = $('tags-symptoms-list');
  const moodList = $('tags-moods-list');
  symList.replaceChildren();
  moodList.replaceChildren();

  const renderGroup = (container, defaults, customKey, hiddenKey) => {
    const custom = appState.data[customKey];
    const hiddenSet = new Set(appState.data[hiddenKey]);
    const all = [...defaults, ...custom.filter((t) => !defaults.includes(t))];

    for (const tag of all) {
      const row = document.createElement('div');
      row.className = 'tag-manage-row';

      const name = document.createElement('span');
      name.textContent = tag;
      if (hiddenSet.has(tag)) name.className = 'tag-muted';

      const actions = document.createElement('div');
      actions.className = 'tag-manage-actions';

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'btn btn-ghost btn-xs';
      toggleBtn.textContent = hiddenSet.has(tag) ? 'Mostra' : 'Nascondi';
      toggleBtn.addEventListener('click', async () => {
        if (hiddenSet.has(tag)) hiddenSet.delete(tag);
        else hiddenSet.add(tag);
        appState.data[hiddenKey] = [...hiddenSet];
        await persist();
        renderTagsDialogList();
        renderActiveView();
      });
      actions.appendChild(toggleBtn);

      if (custom.includes(tag)) {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-ghost btn-xs';
        delBtn.textContent = 'Elimina';
        delBtn.addEventListener('click', async () => {
          appState.data[customKey] = appState.data[customKey].filter((t) => t !== tag);
          appState.data[hiddenKey] = appState.data[hiddenKey].filter((t) => t !== tag);
          await persist();
          renderTagsDialogList();
          renderActiveView();
        });
        actions.appendChild(delBtn);
      }

      row.append(name, actions);
      container.appendChild(row);
    }
  };

  renderGroup(symList, DEFAULT_SYMPTOMS, 'customSymptoms', 'hiddenSymptoms');
  renderGroup(moodList, DEFAULT_MOODS, 'customMoods', 'hiddenMoods');
}

function openTagsDialog() {
  renderTagsDialogList();
  $('new-tag-input').value = '';
  $('tags-dialog').showModal();
}

async function addCustomTag(e) {
  e.preventDefault();
  const val = $('new-tag-input').value.trim();
  const type = $('new-tag-type').value;
  if (!val) return;
  const key = type === 'mood' ? 'customMoods' : 'customSymptoms';
  const hiddenKey = type === 'mood' ? 'hiddenMoods' : 'hiddenSymptoms';

  if (!appState.data[key].includes(val)) {
    appState.data[key].push(val);
  }
  appState.data[hiddenKey] = appState.data[hiddenKey].filter((t) => t !== val);
  $('new-tag-input').value = '';
  await persist();
  renderTagsDialogList();
  renderActiveView();
  showToast('Tag aggiunto');
}

/* ---------- Inline Home Symptoms Helpers ---------- */

async function toggleDaySymptom(iso, symptomLabel) {
  const existing = appState.data.days[iso] || {};
  const nextSymptoms = new Set(existing.symptoms || []);
  if (nextSymptoms.has(symptomLabel)) nextSymptoms.delete(symptomLabel);
  else nextSymptoms.add(symptomLabel);

  const flow = existing.flow || 'none';
  const energy = existing.energy || '';
  const moods = Array.isArray(existing.moods) ? existing.moods : [];
  const moodLogs = Array.isArray(existing.moodLogs) ? existing.moodLogs : [];
  const note = existing.note || '';
  const symptoms = [...nextSymptoms];

  if (flow === 'none' && !energy && symptoms.length === 0 && moods.length === 0 && !note) {
    delete appState.data.days[iso];
  } else {
    appState.data.days[iso] = { flow, energy, symptoms, moods, moodLogs, note };
  }

  await persist();
  renderActiveView();
}

async function addReusableSymptom(rawLabel, selectForISO) {
  const trimmed = rawLabel.trim();
  if (!trimmed) return;

  const allExisting = [...DEFAULT_SYMPTOMS, ...appState.data.customSymptoms];
  const matchedExisting = allExisting.find((t) => t.toLowerCase() === trimmed.toLowerCase());
  const canonicalLabel = matchedExisting || trimmed;
  const isBrandNew = !matchedExisting;

  if (isBrandNew) {
    appState.data.customSymptoms.push(canonicalLabel);
  }
  appState.data.hiddenSymptoms = appState.data.hiddenSymptoms.filter(
    (t) => t.toLowerCase() !== canonicalLabel.toLowerCase()
  );

  const existingDay = appState.data.days[selectForISO] || {};
  const nextSymptoms = new Set(existingDay.symptoms || []);
  nextSymptoms.add(canonicalLabel);

  appState.data.days[selectForISO] = {
    flow: existingDay.flow || 'none',
    energy: existingDay.energy || '',
    symptoms: [...nextSymptoms],
    moods: Array.isArray(existingDay.moods) ? existingDay.moods : [],
    moodLogs: Array.isArray(existingDay.moodLogs) ? existingDay.moodLogs : [],
    note: existingDay.note || ''
  };

  await persist();
  renderActiveView();
  showToast(
    isBrandNew
      ? `"${canonicalLabel}" salvato e riutilizzabile nei prossimi giorni`
      : `"${canonicalLabel}" aggiunto a oggi`
  );
}

/* ---------- Medical Report Modal ---------- */

function openReportDialog() {
  const { cycles, stats, patterns } = getDerived();
  renderMedicalReportContent($('report-body'), { cycles, stats, patterns });
  renderMedicalReportContent($('print-report-root'), { cycles, stats, patterns });
  $('report-dialog').showModal();
}

/* ---------- Optional PIN Security ---------- */

let pinDialogMode = 'enable';

function openPinDialog(mode) {
  pinDialogMode = mode;
  $('pin-new-input').value = '';
  $('pin-confirm-input').value = '';
  $('pin-dialog-error').textContent = '';

  const confirmWrap = $('pin-confirm-wrap');
  if (mode === 'remove') {
    $('pin-dialog-title').textContent = 'Rimuovi blocco PIN';
    $('pin-dialog-desc').textContent = 'Inserisci il PIN attuale per disattivare il blocco all’avvio.';
    confirmWrap.hidden = true;
    $('pin-submit-btn').textContent = 'Disattiva PIN';
  } else {
    $('pin-dialog-title').textContent = mode === 'change' ? 'Cambia PIN' : 'Attiva blocco PIN';
    $('pin-dialog-desc').textContent = 'Scegli un PIN (minimo 4 caratteri). Tutti i dati locali verranno cifrati con AES-GCM.';
    confirmWrap.hidden = false;
    $('pin-submit-btn').textContent = 'Salva PIN';
  }

  $('pin-dialog').showModal();
}

async function submitPinDialog(e) {
  e.preventDefault();
  const p1 = $('pin-new-input').value;
  const p2 = $('pin-confirm-input').value;

  if (pinDialogMode === 'remove') {
    if (p1 !== appState.activePin) {
      $('pin-dialog-error').textContent = 'PIN attuale non corretto.';
      return;
    }
    await removePin(appState.data);
    appState.pinEnabled = false;
    appState.activePin = null;
    $('pin-dialog').close();
    if ($('pin-settings-dialog').open) openPinSettingsDialog();
    renderActiveView();
    showToast('PIN disattivato');
    return;
  }

  if (p1.length < 4) {
    $('pin-dialog-error').textContent = 'Il PIN deve avere almeno 4 caratteri.';
    return;
  }
  if (p1 !== p2) {
    $('pin-dialog-error').textContent = 'I due PIN non coincidono.';
    return;
  }

  await setPin(appState.data, p1);
  appState.pinEnabled = true;
  appState.activePin = p1;
  $('pin-dialog').close();
  if ($('pin-settings-dialog').open) openPinSettingsDialog();
  renderActiveView();
  showToast('PIN attivo · Dati cifrati');
}

function lockAppNow() {
  closeProfileMenu();
  if (!appState.pinEnabled) return;
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  appState.data = createDefaultData();
  appState.activePin = null;
  $('app-shell').hidden = true;
  $('welcome-screen').hidden = true;
  $('lock-screen').hidden = false;
  $('unlock-pin-input').value = '';
  $('unlock-error').textContent = '';
  $('unlock-pin-input').focus();
}

/* ---------- Encrypted Backup Export / Import ---------- */

function openBackupExportDialog() {
  $('backup-export-pass').value = '';
  $('backup-export-confirm').value = '';
  $('backup-export-error').textContent = '';
  $('backup-export-dialog').showModal();
}

async function submitBackupExport(e) {
  e.preventDefault();
  const p1 = $('backup-export-pass').value;
  const p2 = $('backup-export-confirm').value;
  if (p1.length < 4) {
    $('backup-export-error').textContent = 'Inserisci una password di almeno 4 caratteri.';
    return;
  }
  if (p1 !== p2) {
    $('backup-export-error').textContent = 'Le due password non coincidono.';
    return;
  }

  const envelope = await encryptJSON(appState.data, p1);
  const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `earthy-backup-${todayISO()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  $('backup-export-dialog').close();
  showToast('Backup cifrato esportato');
}

async function handleBackupFileChange(e) {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;

  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (isEncryptedEnvelope(parsed)) {
      appState.pendingBackupEnvelope = parsed;
      appState.pendingBackupPlainData = null;
      $('backup-import-pass').value = '';
      $('backup-import-error').textContent = '';
      $('backup-import-pass-wrap').hidden = false;
      $('backup-import-desc').textContent = 'Inserisci la password del backup cifrato per ripristinare i dati.';
      $('backup-import-dialog').showModal();
    } else if (parsed && typeof parsed === 'object' && parsed.days) {
      appState.pendingBackupEnvelope = null;
      appState.pendingBackupPlainData = normalizeData(parsed);
      $('backup-import-error').textContent = '';
      $('backup-import-pass-wrap').hidden = true;
      $('backup-import-desc').textContent = 'Questo file è un backup non cifrato. Vuoi sostituire i dati attuali con questo archivio?';
      $('backup-import-dialog').showModal();
    } else {
      showToast('File di backup non valido');
    }
  } catch {
    showToast('Impossibile leggere il file selezionato');
  }
}

async function submitBackupImport(e) {
  e.preventDefault();
  try {
    let imported;
    if (appState.pendingBackupEnvelope) {
      const pass = $('backup-import-pass').value;
      imported = normalizeData(await decryptJSON(appState.pendingBackupEnvelope, pass));
    } else if (appState.pendingBackupPlainData) {
      imported = appState.pendingBackupPlainData;
    } else {
      return;
    }

    appState.data = imported;
    await persist();
    appState.pendingBackupEnvelope = null;
    appState.pendingBackupPlainData = null;
    $('backup-import-dialog').close();
    if ($('backup-menu-dialog').open) $('backup-menu-dialog').close();
    renderActiveView();
    showToast('Backup ripristinato con successo');
  } catch (err) {
    $('backup-import-error').textContent = err.message || 'Password non corretta.';
  }
}

/* ---------- Startup Flow & Events ---------- */

function enterAppShell() {
  $('lock-screen').hidden = true;
  if (!appState.data.profile?.welcomeCompleted) {
    $('app-shell').hidden = true;
    $('welcome-screen').hidden = false;
    $('welcome-name-input').value = appState.data.profile?.name || '';
    $('welcome-name-input').focus();
    return;
  }

  $('welcome-screen').hidden = true;
  $('app-shell').hidden = false;
  switchTab(appState.tab || 'today');

  if (shouldShowDailyMoodPrompt()) {
    openMoodDialog();
  }
}

function bindEvents() {
  for (const btn of document.querySelectorAll('.nav-tab-btn')) {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  }

  // Welcome Screen
  $('welcome-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    appState.data.profile = {
      name: $('welcome-name-input').value.trim().slice(0, 32),
      welcomeCompleted: true
    };
    await persist();
    enterAppShell();
  });

  $('welcome-skip-btn').addEventListener('click', async () => {
    appState.data.profile = {
      name: '',
      welcomeCompleted: true
    };
    await persist();
    enterAppShell();
  });

  // Unlock form
  $('unlock-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pin = $('unlock-pin-input').value;
    try {
      const data = await unlockVault(pin);
      appState.data = data;
      appState.pinEnabled = true;
      appState.activePin = pin;
      enterAppShell();
    } catch (err) {
      $('unlock-error').textContent = err.message || 'PIN errato.';
    }
  });

  // Header & Profile Dropdown
  $('header-mood-btn').addEventListener('click', openMoodDialog);
  $('open-calendar-btn').addEventListener('click', openCalendarDialog);
  $('calendar-close-btn').addEventListener('click', () => $('calendar-dialog').close());

  $('menu-open-profile').addEventListener('click', openProfileDialog);
  $('menu-open-cycle').addEventListener('click', openCycleSettingsDialog);
  $('menu-open-pin').addEventListener('click', openPinSettingsDialog);
  $('menu-open-backup').addEventListener('click', openBackupMenuDialog);
  $('menu-install-app').addEventListener('click', triggerPwaInstall);
  $('menu-lock-now').addEventListener('click', lockAppNow);

  // PWA Install Banner & Guide Dialog
  $('install-pwa-btn').addEventListener('click', triggerPwaInstall);
  $('install-pwa-dismiss').addEventListener('click', () => {
    appState.installBannerDismissed = true;
    try {
      sessionStorage.setItem('earthy_install_dismissed', '1');
    } catch {
      // Ignore sessionStorage restrictions
    }
    updateInstallUi();
  });
  $('install-dialog-close').addEventListener('click', () => $('install-pwa-dialog').close());
  $('install-dialog-ok').addEventListener('click', () => $('install-pwa-dialog').close());

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    appState.deferredInstallPrompt = e;
    updateInstallUi();
  });
  window.addEventListener('appinstalled', () => {
    appState.deferredInstallPrompt = null;
    appState.isAppInstalled = true;
    updateInstallUi();
    showToast('Earthy installata!');
  });
  const standaloneMq = window.matchMedia('(display-mode: standalone)');
  if (typeof standaloneMq.addEventListener === 'function') {
    standaloneMq.addEventListener('change', updateInstallUi);
  }
  $('menu-wipe-data').addEventListener('click', () => {
    closeProfileMenu();
    $('wipe-dialog').showModal();
  });

  // Mood Dialog
  $('mood-close-btn').addEventListener('click', async () => {
    appState.data.lastMoodPromptDate = todayISO();
    await persist();
    $('mood-dialog').close();
  });

  // Onboarding
  $('onboarding-past-btn').addEventListener('click', openPastCyclesDialog);
  $('onboarding-today-btn').addEventListener('click', async () => {
    appState.data.onboardingDismissed = true;
    await persist();
    openPeriodStartDialog();
  });

  // Home Quick Actions & Tips shortcuts
  $('quick-period-btn').addEventListener('click', openPeriodStartDialog);
  $('today-manage-tags-btn').addEventListener('click', openTagsDialog);
  $('today-add-symptom-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = $('today-new-symptom-input');
    const val = input.value;
    if (!val.trim()) return;
    input.value = '';
    await addReusableSymptom(val, todayISO());
    input.focus();
  });

  const openTipsFromHome = () => {
    appState.tipsSubPhase = null;
    switchTab('tips');
  };
  $('open-tips-tab-btn').addEventListener('click', openTipsFromHome);
  $('home-tip-eat').addEventListener('click', openTipsFromHome);
  $('home-tip-move').addEventListener('click', openTipsFromHome);
  $('home-tip-do').addEventListener('click', openTipsFromHome);

  // Consigli Phase Switcher
  for (const btn of $('tips-phase-switcher').querySelectorAll('.phase-switch-btn')) {
    btn.addEventListener('click', () => {
      const derived = getDerived();
      const defaultSub = derived.todayStatus.subPhase || 'follicular';
      const targetSub = btn.dataset.phaseBtn;
      const matchesDefault =
        targetSub === defaultSub ||
        CYCLE_SYNCING[targetSub].phase === CYCLE_SYNCING[defaultSub].phase;
      appState.tipsSubPhase = matchesDefault ? null : targetSub;
      renderTipsView(derived);
    });
  }
  $('tips-reset-phase-btn').addEventListener('click', () => {
    appState.tipsSubPhase = null;
    renderTipsView(getDerived());
  });

  // Options Screen 1: Profile
  $('profile-name-input').addEventListener('input', (e) => {
    const val = e.target.value.trim();
    $('profile-preview-avatar').textContent = val ? val.charAt(0).toUpperCase() : 'E';
  });
  $('profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    appState.data.profile = {
      name: $('profile-name-input').value.trim().slice(0, 32),
      welcomeCompleted: true
    };
    appState.data.settings.moodCheckinEnabled = $('profile-mood-toggle').checked;
    await persist();
    $('profile-dialog').close();
    renderActiveView();
    showToast('Profilo aggiornato');
  });
  $('profile-close-btn').addEventListener('click', () => $('profile-dialog').close());

  // Options Screen 2: Cycle Settings
  $('cycle-settings-close-btn').addEventListener('click', () => $('cycle-settings-dialog').close());
  $('open-past-cycles-btn').addEventListener('click', openPastCyclesDialog);
  $('open-tags-btn').addEventListener('click', openTagsDialog);

  $('setting-luteal').addEventListener('change', async (e) => {
    const val = Math.min(17, Math.max(10, Math.round(Number(e.target.value) || 14)));
    e.target.value = String(val);
    appState.data.settings.lutealLength = val;
    await persist();
    renderActiveView();
    showToast('Fase luteale aggiornata');
  });

  $('setting-default-cycle').addEventListener('change', async (e) => {
    const val = Math.min(45, Math.max(20, Math.round(Number(e.target.value) || 28)));
    e.target.value = String(val);
    appState.data.settings.defaultCycleLength = val;
    await persist();
    renderActiveView();
    showToast('Durata predefinita aggiornata');
  });

  $('setting-default-period').addEventListener('change', async (e) => {
    const val = Math.min(10, Math.max(2, Math.round(Number(e.target.value) || 5)));
    e.target.value = String(val);
    appState.data.settings.defaultPeriodLength = val;
    await persist();
    renderActiveView();
    showToast('Durata flusso predefinita aggiornata');
  });

  // Options Screen 3: PIN Settings
  $('pin-settings-close-btn').addEventListener('click', () => $('pin-settings-dialog').close());
  $('pin-enable-btn').addEventListener('click', () => openPinDialog('enable'));
  $('pin-change-btn').addEventListener('click', () => openPinDialog('change'));
  $('pin-lock-now-btn').addEventListener('click', lockAppNow);
  $('pin-remove-btn').addEventListener('click', () => openPinDialog('remove'));
  $('pin-form').addEventListener('submit', submitPinDialog);
  $('pin-cancel-btn').addEventListener('click', () => $('pin-dialog').close());

  // Options Screen 4: Backup & Data
  $('backup-menu-close-btn').addEventListener('click', () => $('backup-menu-dialog').close());
  $('backup-export-btn').addEventListener('click', openBackupExportDialog);
  $('backup-export-form').addEventListener('submit', submitBackupExport);
  $('backup-export-cancel').addEventListener('click', () => $('backup-export-dialog').close());

  $('backup-import-btn').addEventListener('click', () => $('backup-file-input').click());
  $('backup-file-input').addEventListener('change', handleBackupFileChange);
  $('backup-import-form').addEventListener('submit', submitBackupImport);
  $('backup-import-cancel').addEventListener('click', () => $('backup-import-dialog').close());

  $('wipe-open-btn').addEventListener('click', () => $('wipe-dialog').showModal());
  $('wipe-dialog').addEventListener('close', async () => {
    const action = $('wipe-dialog').returnValue;
    $('wipe-dialog').returnValue = '';
    if (action === 'confirm') {
      appState.data = await wipeVault();
      appState.pinEnabled = false;
      appState.activePin = null;
      appState.previewPhase = null;
      appState.hormoneInspectDay = null;
      if ($('backup-menu-dialog').open) $('backup-menu-dialog').close();
      enterAppShell();
      showToast('Tutti i dati locali sono stati eliminati');
    }
  });

  // Period Start / Recovery dialog
  for (const btn of $('period-quick-dates').querySelectorAll('.chip-btn')) {
    btn.addEventListener('click', () => {
      const offset = Number(btn.dataset.offset);
      applyPeriodStartSelection(addDays(todayISO(), offset));
    });
  }
  $('period-start-date').addEventListener('change', (e) => {
    if (isValidISO(e.target.value)) {
      applyPeriodStartSelection(e.target.value);
    }
  });
  $('period-start-form').addEventListener('submit', savePeriodStartDialog);
  $('period-start-cancel').addEventListener('click', () => $('period-start-dialog').close());

  // Day Logger dialog + date switcher
  $('day-prev-btn').addEventListener('click', () => {
    if (appState.editingDayISO) openDayDialog(addDays(appState.editingDayISO, -1));
  });
  $('day-next-btn').addEventListener('click', () => {
    if (appState.editingDayISO) openDayDialog(addDays(appState.editingDayISO, 1));
  });
  $('day-date-picker').addEventListener('change', (e) => {
    if (isValidISO(e.target.value)) openDayDialog(e.target.value);
  });
  $('day-save-btn').addEventListener('click', saveDayDialog);
  $('day-clear-btn').addEventListener('click', clearDayDialog);
  $('day-close-btn').addEventListener('click', () => $('day-dialog').close());

  // Past cycles dialog
  $('past-add-row-btn').addEventListener('click', () =>
    appendPastCycleRow('', String(appState.data.settings.defaultPeriodLength || 5))
  );
  $('past-cycles-form').addEventListener('submit', savePastCyclesDialog);
  $('past-cancel-btn').addEventListener('click', () => $('past-cycles-dialog').close());

  // Tags dialog
  $('new-tag-form').addEventListener('submit', addCustomTag);
  $('tags-close-btn').addEventListener('click', () => $('tags-dialog').close());

  // Report dialog
  $('report-print-btn').addEventListener('click', () => window.print());
  $('report-close-btn').addEventListener('click', () => $('report-dialog').close());
}

async function init() {
  setupDialogFallbacks();
  bindEvents();
  updateInstallUi();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // SW registration failure should never block app boot
    });
  }

  if (navigator.storage && typeof navigator.storage.persist === 'function') {
    navigator.storage.persist().catch(() => {});
  }

  const vaultState = await loadVaultState();
  if (vaultState.mode === 'encrypted') {
    appState.pinEnabled = true;
    $('app-shell').hidden = true;
    $('welcome-screen').hidden = true;
    $('lock-screen').hidden = false;
    $('unlock-pin-input').focus();
  } else {
    appState.pinEnabled = false;
    appState.data = vaultState.data;
    enterAppShell();
  }
}

init();
