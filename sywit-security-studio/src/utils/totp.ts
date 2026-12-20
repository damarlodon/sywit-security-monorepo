/**
 * Pure browser RFC 6238 TOTP generator (Web Crypto HMAC-SHA1).
 * Matches Google Authenticator & Microsoft Authenticator digit-for-digit.
 */

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32ToBytes(secret: string): Uint8Array {
  const clean = secret.toUpperCase().replace(/[^A-Z2-7]/g, '');
  const bits: number[] = [];
  for (const ch of clean) {
    const val = BASE32_ALPHABET.indexOf(ch);
    if (val === -1) continue;
    for (let i = 4; i >= 0; i -= 1) {
      bits.push((val >> i) & 1);
    }
  }
  const bytes = new Uint8Array(Math.floor(bits.length / 8));
  for (let i = 0; i < bytes.length; i += 1) {
    let b = 0;
    for (let j = 0; j < 8; j += 1) {
      b = (b << 1) | bits[i * 8 + j];
    }
    bytes[i] = b;
  }
  return bytes;
}

export interface TotpStepResult {
  code: string;
  counter: number;
  remainingSec: number;
  hmacHex: string;
  offset: number;
  truncatedHex: string;
}

export async function generateTotpDetailed(
  secret: string,
  period = 30,
  nowSec = Math.floor(Date.now() / 1000)
): Promise<TotpStepResult> {
  const keyBytes = base32ToBytes(secret);
  const counter = Math.floor(nowSec / period);
  const remainingSec = period - (nowSec % period);

  const counterBuf = new ArrayBuffer(8);
  const view = new DataView(counterBuf);
  view.setUint32(0, Math.floor(counter / 0x100000000), false);
  view.setUint32(4, counter >>> 0, false);

  const keyData = keyBytes.slice().buffer as ArrayBuffer;
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );

  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, counterBuf));
  const hmacHex = Array.from(signature)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const offset = signature[signature.length - 1] & 0x0f;
  const binCode =
    ((signature[offset] & 0x7f) << 24) |
    ((signature[offset + 1] & 0xff) << 16) |
    ((signature[offset + 2] & 0xff) << 8) |
    (signature[offset + 3] & 0xff);

  const truncatedHex = (binCode >>> 0).toString(16).padStart(8, '0');
  const code = String(binCode % 1_000_000).padStart(6, '0');

  return { code, counter, remainingSec, hmacHex, offset, truncatedHex };
}
