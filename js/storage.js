import { decryptJSON, encryptJSON, isEncryptedEnvelope } from './crypto.js';

const DB_NAME = 'earthy_db';
const DB_VERSION = 1;
const STORE_NAME = 'vault';
const VAULT_KEY = 'main';

export function createDefaultData() {
  return {
    version: 2,
    profile: {
      name: '',
      welcomeCompleted: false
    },
    lastMoodPromptDate: '',
    days: {},
    excludedCycles: [],
    customSymptoms: [],
    hiddenSymptoms: [],
    customMoods: [],
    hiddenMoods: [],
    settings: {
      lutealLength: 14,
      defaultCycleLength: 28,
      defaultPeriodLength: 5,
      moodCheckinEnabled: true
    },
    onboardingDismissed: false
  };
}

export function normalizeData(raw) {
  const base = createDefaultData();
  if (!raw || typeof raw !== 'object') return base;
  return {
    version: 2,
    profile: {
      name: typeof raw.profile?.name === 'string' ? raw.profile.name.trim().slice(0, 32) : '',
      welcomeCompleted: Boolean(raw.profile?.welcomeCompleted)
    },
    lastMoodPromptDate: typeof raw.lastMoodPromptDate === 'string' ? raw.lastMoodPromptDate : '',
    days: raw.days && typeof raw.days === 'object' ? raw.days : {},
    excludedCycles: Array.isArray(raw.excludedCycles) ? raw.excludedCycles.filter((s) => typeof s === 'string') : [],
    customSymptoms: Array.isArray(raw.customSymptoms) ? raw.customSymptoms.filter((s) => typeof s === 'string') : [],
    hiddenSymptoms: Array.isArray(raw.hiddenSymptoms) ? raw.hiddenSymptoms.filter((s) => typeof s === 'string') : [],
    customMoods: Array.isArray(raw.customMoods) ? raw.customMoods.filter((s) => typeof s === 'string') : [],
    hiddenMoods: Array.isArray(raw.hiddenMoods) ? raw.hiddenMoods.filter((s) => typeof s === 'string') : [],
    settings: {
      lutealLength: Number(raw.settings?.lutealLength) || 14,
      defaultCycleLength: Number(raw.settings?.defaultCycleLength) || 28,
      defaultPeriodLength: Number(raw.settings?.defaultPeriodLength) || 5,
      moodCheckinEnabled: raw.settings?.moodCheckinEnabled !== false
    },
    onboardingDismissed: Boolean(raw.onboardingDismissed)
  };
}

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Impossibile aprire IndexedDB.'));
  });
}

async function readRawRecord() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(VAULT_KEY);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error || new Error('Errore lettura archivio locale.'));
    tx.oncomplete = () => db.close();
  });
}

async function writeRawRecord(record) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error || new Error('Errore salvataggio archivio locale.'));
    tx.oncomplete = () => db.close();
  });
}

export async function loadVaultState() {
  const record = await readRawRecord();
  if (!record) {
    return { mode: 'plain', data: createDefaultData() };
  }
  if (record.mode === 'encrypted' && isEncryptedEnvelope(record.payload)) {
    return { mode: 'encrypted', envelope: record.payload };
  }
  return { mode: 'plain', data: normalizeData(record.payload) };
}

export async function unlockVault(pin) {
  const record = await readRawRecord();
  if (!record || record.mode !== 'encrypted') {
    return createDefaultData();
  }
  const decrypted = await decryptJSON(record.payload, pin);
  return normalizeData(decrypted);
}

export async function saveVault(data, activePin = null) {
  const clean = normalizeData(data);
  if (typeof activePin === 'string' && activePin.length >= 4) {
    const envelope = await encryptJSON(clean, activePin);
    await writeRawRecord({ id: VAULT_KEY, mode: 'encrypted', payload: envelope });
    return;
  }
  await writeRawRecord({ id: VAULT_KEY, mode: 'plain', payload: clean });
}

export async function setPin(data, newPin) {
  const clean = normalizeData(data);
  const envelope = await encryptJSON(clean, newPin);
  await writeRawRecord({ id: VAULT_KEY, mode: 'encrypted', payload: envelope });
}

export async function removePin(data) {
  const clean = normalizeData(data);
  await writeRawRecord({ id: VAULT_KEY, mode: 'plain', payload: clean });
}

export async function wipeVault() {
  const db = await openDB();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const req = tx.objectStore(STORE_NAME).delete(VAULT_KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error || new Error('Errore eliminazione dati.'));
    tx.oncomplete = () => db.close();
  });
  return createDefaultData();
}
