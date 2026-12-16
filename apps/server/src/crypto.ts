const PBKDF2_ITERATIONS = 100_000;
const SALT_BYTES = 16;
const DERIVED_KEY_BITS = 256;
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

/** JWT payload issued for authenticated MathQuest learner sessions. */
export interface TokenPayload {
  sub: string;
  username: string;
  tokenVersion: number;
  iat?: number;
  exp?: number;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array | null {
  if (hex.length === 0 || hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) {
    return null;
  }
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(str)) {
    return null;
  }
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (str.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

/** Constant-time string comparison using an ephemeral WebCrypto HMAC key. */
export async function constantTimeEqual(a: string, b: string): Promise<boolean> {
  const keyBytes = crypto.getRandomValues(new Uint8Array(32));
  const key = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(keyBytes),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const [sigA, sigB] = await Promise.all([
    crypto.subtle.sign('HMAC', key, toArrayBuffer(textEncoder.encode(a))),
    crypto.subtle.sign('HMAC', key, toArrayBuffer(textEncoder.encode(b))),
  ]);
  return timingSafeEqualBytes(new Uint8Array(sigA), new Uint8Array(sigB));
}

async function derivePbkdf2Bits(
  password: string,
  salt: Uint8Array,
  iterations: number,
): Promise<Uint8Array> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(textEncoder.encode(password)),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(salt),
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    DERIVED_KEY_BITS,
  );
  return new Uint8Array(derived);
}

/** Hash a password or recovery secret using WebCrypto PBKDF2-SHA256 (100,000 iterations). */
export async function hashPasswordPBKDF2(password: string, saltHex?: string): Promise<string> {
  const salt = saltHex
    ? hexToBytes(saltHex)
    : crypto.getRandomValues(new Uint8Array(SALT_BYTES));

  if (!salt) {
    throw new Error('Invalid saltHex provided to hashPasswordPBKDF2');
  }

  const normalizedSaltHex = bytesToHex(salt);
  const derived = await derivePbkdf2Bits(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${normalizedSaltHex}$${bytesToHex(derived)}`;
}

/** Verify a plaintext secret against a stored PBKDF2 hash in constant time. */
export async function verifyPasswordPBKDF2(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') {
    return false;
  }

  const iterations = Number.parseInt(parts[1], 10);
  if (!Number.isFinite(iterations) || iterations <= 0 || iterations > PBKDF2_ITERATIONS) {
    return false;
  }

  const salt = hexToBytes(parts[2]);
  const expected = hexToBytes(parts[3]);
  if (!salt || !expected) {
    return false;
  }

  const derived = await derivePbkdf2Bits(password, salt, iterations);
  return timingSafeEqualBytes(derived, expected);
}

async function importHmacVerifyKey(secret: string, usages: KeyUsage[]): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    toArrayBuffer(textEncoder.encode(secret)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    usages,
  );
}

/** Sign a compact HS256 JWT token with the given TTL in seconds. */
export async function signAuthToken(
  payload: TokenPayload,
  secret: string,
  ttlSeconds: number,
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: TokenPayload = {
    sub: payload.sub,
    username: payload.username,
    tokenVersion: payload.tokenVersion,
    iat: now,
    exp: now + ttlSeconds,
  };

  const headerEncoded = bytesToBase64Url(textEncoder.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const payloadEncoded = bytesToBase64Url(textEncoder.encode(JSON.stringify(fullPayload)));
  const signingInput = `${headerEncoded}.${payloadEncoded}`;

  const key = await importHmacVerifyKey(secret, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, toArrayBuffer(textEncoder.encode(signingInput)));
  return `${signingInput}.${bytesToBase64Url(new Uint8Array(signature))}`;
}

/** Verify an HS256 JWT signature and expiration; returns null if invalid or expired. */
export async function verifyAuthToken(token: string, secret: string): Promise<TokenPayload | null> {
  const parts = token.split('.');
  if (parts.length !== 3 || parts.some((part) => part.length === 0)) {
    return null;
  }

  const [headerEncoded, payloadEncoded, signatureEncoded] = parts;
  const headerBytes = base64UrlToBytes(headerEncoded);
  const payloadBytes = base64UrlToBytes(payloadEncoded);
  const signatureBytes = base64UrlToBytes(signatureEncoded);
  if (!headerBytes || !payloadBytes || !signatureBytes) {
    return null;
  }

  const key = await importHmacVerifyKey(secret, ['verify']);
  const signingInput = `${headerEncoded}.${payloadEncoded}`;
  const signatureValid = await crypto.subtle.verify(
    'HMAC',
    key,
    toArrayBuffer(signatureBytes),
    toArrayBuffer(textEncoder.encode(signingInput)),
  );
  if (!signatureValid) {
    return null;
  }

  try {
    const header = JSON.parse(textDecoder.decode(headerBytes)) as { alg?: unknown };
    if (header.alg !== 'HS256') {
      return null;
    }

    const parsed = JSON.parse(textDecoder.decode(payloadBytes)) as Partial<TokenPayload>;
    if (
      typeof parsed.sub !== 'string' ||
      typeof parsed.username !== 'string' ||
      typeof parsed.tokenVersion !== 'number' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }

    const now = Math.floor(Date.now() / 1000);
    if (parsed.exp <= now) {
      return null;
    }

    return {
      sub: parsed.sub,
      username: parsed.username,
      tokenVersion: parsed.tokenVersion,
      iat: parsed.iat,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

/** Generate a readable one-time recovery code (XXXX-XXXX-XXXX) using CSPRNG. */
export function generateRecoveryCode(): string {
  const randomBytes = crypto.getRandomValues(new Uint8Array(12));
  const chars = Array.from(randomBytes, (b) => RECOVERY_ALPHABET[b % RECOVERY_ALPHABET.length]);
  return `${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}`;
}

/** Normalize user-entered recovery code before hashing or verification. */
export function normalizeRecoveryCode(code: string): string {
  return code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}
