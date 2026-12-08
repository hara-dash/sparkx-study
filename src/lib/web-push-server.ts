/**
 * Pure Web Crypto RFC 8291 (aes128gcm) + RFC 8292 (VAPID ES256) Web Push sender.
 * Zero Node-only dependencies — runs natively on Cloudflare Workers / Pages Functions.
 */

export interface StoredPushSub {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export const VAPID_PUBLIC_KEY =
  "BBTKGaShSz5B_mu03e3_bqgvelmZ8aX186lGC8hN98V-HJr1dux_hPOMXxweYoKbZThQYhzOpzz5mqQ6iK_ghvk";

const DEFAULT_VAPID_PRIVATE_JWK: JsonWebKey = {
  kty: "EC",
  x: "FMoZpKFLPkH-a7Td7f9uqC96WZnxpfXzqUYLyE33xX4",
  y: "HJr1dux_hPOMXxweYoKbZThQYhzOpzz5mqQ6iK_ghvk",
  crv: "P-256",
  d: "5ANsBqK7uq3HRKieEND9sl2gr9LK41rRigNgDtsSmcU",
};

function b64uToBytes(str: string): Uint8Array {
  const pad = "=".repeat((4 - (str.length % 4)) % 4);
  const b64 = (str + pad).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToB64u(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function concat(...arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((acc, a) => acc + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

async function hmacSha256(keyBytes: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    keyBytes as BufferSource,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, data as BufferSource);
  return new Uint8Array(sig);
}

async function hkdfExpand(
  prk: Uint8Array,
  info: Uint8Array,
  length: number,
): Promise<Uint8Array> {
  const t1 = await hmacSha256(prk, concat(info, new Uint8Array([1])));
  return t1.slice(0, length);
}

async function createVapidAuthHeader(endpoint: string, subject = "mailto:studysparkx@yahoo.com") {
  const url = new URL(endpoint);
  const audience = `${url.protocol}//${url.host}`;
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600;

  const te = new TextEncoder();
  const headerB64 = bytesToB64u(te.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const payloadB64 = bytesToB64u(te.encode(JSON.stringify({ aud: audience, exp, sub: subject })));
  const signingInput = `${headerB64}.${payloadB64}`;

  const key = await crypto.subtle.importKey(
    "jwk",
    DEFAULT_VAPID_PRIVATE_JWK,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    te.encode(signingInput) as BufferSource,
  );
  const jwt = `${signingInput}.${bytesToB64u(new Uint8Array(sig))}`;
  return `vapid t=${jwt}, k=${VAPID_PUBLIC_KEY}`;
}

async function encryptPayload(
  sub: StoredPushSub,
  payloadText: string,
): Promise<Uint8Array> {
  const te = new TextEncoder();
  const uaPublicBytes = b64uToBytes(sub.keys.p256dh);
  const authSecret = b64uToBytes(sub.keys.auth);

  const localKeyPair = (await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"],
  )) as CryptoKeyPair;

  const asPublicRaw = new Uint8Array(
    await crypto.subtle.exportKey("raw", localKeyPair.publicKey),
  );

  const uaPublicKey = await crypto.subtle.importKey(
    "raw",
    uaPublicBytes as BufferSource,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    [],
  );

  const sharedSecret = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: "ECDH", public: uaPublicKey },
      localKeyPair.privateKey,
      256,
    ),
  );

  const salt = crypto.getRandomValues(new Uint8Array(16));

  // RFC 8291 key derivation
  const prkKey = await hmacSha256(authSecret, sharedSecret);
  const keyInfo = concat(te.encode("WebPush: info\0"), uaPublicBytes, asPublicRaw);
  const ikm = await hkdfExpand(prkKey, keyInfo, 32);

  const prk = await hmacSha256(salt, ikm);
  const cek = await hkdfExpand(prk, te.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdfExpand(prk, te.encode("Content-Encoding: nonce\0"), 12);

  const aesKey = await crypto.subtle.importKey(
    "raw",
    cek as BufferSource,
    { name: "AES-GCM" },
    false,
    ["encrypt"],
  );

  const plainPadded = concat(te.encode(payloadText), new Uint8Array([2]));
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: nonce as BufferSource },
      aesKey,
      plainPadded as BufferSource,
    ),
  );

  // aes128gcm header: salt (16) || rs (4, 4096) || idlen (1, 65) || keyid (65)
  const rs = new Uint8Array(4);
  new DataView(rs.buffer).setUint32(0, 4096, false);
  const idLen = new Uint8Array([asPublicRaw.length]);

  return concat(salt, rs, idLen, asPublicRaw, ciphertext);
}

export async function sendWebPush(
  sub: StoredPushSub,
  payload: { title: string; body: string; url?: string; tag?: string },
): Promise<{ ok: boolean; status: number; expired?: boolean }> {
  const encrypted = await encryptPayload(sub, JSON.stringify(payload));
  const authHeader = await createVapidAuthHeader(sub.endpoint);

  const res = await fetch(sub.endpoint, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: "86400",
      Urgency: "high",
    },
    body: encrypted as BodyInit,
  });

  return {
    ok: res.ok,
    status: res.status,
    expired: res.status === 404 || res.status === 410,
  };
}
