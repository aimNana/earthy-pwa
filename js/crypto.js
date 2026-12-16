/**
 * Client-side AES-GCM encryption with PBKDF2-SHA256 key derivation via Web Crypto API.
 * Used for optional local PIN vault encryption and encrypted JSON backup export/import.
 */

const PBKDF2_ITERATIONS = 250000;
const ENVELOPE_FORMAT = 'earthy-encrypted-v1';

function getSubtle() {
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.subtle) {
    throw new Error('Web Crypto API non disponibile in questo contesto.');
  }
  return cryptoObj;
}

function bytesToBase64(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(secret, salt, iterations) {
  const cryptoObj = getSubtle();
  const encoded = new TextEncoder().encode(secret);
  const baseKey = await cryptoObj.subtle.importKey('raw', encoded, 'PBKDF2', false, ['deriveKey']);
  return cryptoObj.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256'
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export function isEncryptedEnvelope(obj) {
  return Boolean(
    obj &&
      typeof obj === 'object' &&
      obj.format === ENVELOPE_FORMAT &&
      typeof obj.salt === 'string' &&
      typeof obj.iv === 'string' &&
      typeof obj.ciphertext === 'string'
  );
}

export async function encryptJSON(data, secret) {
  if (typeof secret !== 'string' || secret.length < 4) {
    throw new Error('Inserisci un PIN o una password di almeno 4 caratteri.');
  }
  const cryptoObj = getSubtle();
  const salt = cryptoObj.getRandomValues(new Uint8Array(16));
  const iv = cryptoObj.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(secret, salt, PBKDF2_ITERATIONS);

  const plaintext = new TextEncoder().encode(JSON.stringify(data));
  const encryptedBuf = await cryptoObj.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);

  return {
    format: ENVELOPE_FORMAT,
    kdf: 'PBKDF2-SHA256',
    iterations: PBKDF2_ITERATIONS,
    cipher: 'AES-GCM',
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(encryptedBuf))
  };
}

export async function decryptJSON(envelope, secret) {
  if (!isEncryptedEnvelope(envelope)) {
    throw new Error('Formato dei dati cifrati non riconosciuto.');
  }
  if (typeof secret !== 'string' || secret.length === 0) {
    throw new Error('Inserisci il PIN o la password per sbloccare.');
  }

  const salt = base64ToBytes(envelope.salt);
  const iv = base64ToBytes(envelope.iv);
  const ciphertext = base64ToBytes(envelope.ciphertext);
  const iterations = Number(envelope.iterations) || PBKDF2_ITERATIONS;

  try {
    const key = await deriveAesKey(secret, salt, iterations);
    const decryptedBuf = await getSubtle().subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
    const jsonText = new TextDecoder().decode(decryptedBuf);
    return JSON.parse(jsonText);
  } catch {
    throw new Error('PIN o password non corretti, oppure file danneggiato.');
  }
}
