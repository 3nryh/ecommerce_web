import { encryptedSecrets } from './secrets.blob';

export type Secrets = {
  phone: string;
  email: string;
};

export type EncryptedSecrets = {
  version: 1;
  algorithm: 'aes-256-gcm';
  iv: string;
  tag: string;
  data: string;
};

function bytesToBase64(bytes: Uint8Array) {
  let value = '';
  bytes.forEach((byte) => {
    value += String.fromCharCode(byte);
  });
  return btoa(value);
}

function base64ToBytes(value: string) {
  return Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
}

export async function getKey(): Promise<CryptoKey> {
  const key = base64ToBytes(process.env.SECRETS_KEY ?? '');
  if (key.length !== 32) throw new Error('SECRETS_KEY must decode to 32 bytes');
  return crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

export async function encryptSecrets(secret: Secrets, key: CryptoKey): Promise<EncryptedSecrets> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(JSON.stringify(secret));
  const encrypted = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded));
  const tag = encrypted.slice(-16);
  const data = encrypted.slice(0, -16);
  return {
    version: 1,
    algorithm: 'aes-256-gcm',
    iv: bytesToBase64(iv),
    tag: bytesToBase64(tag),
    data: bytesToBase64(data),
  };
}

export async function decryptSecrets(blob: EncryptedSecrets, key: CryptoKey): Promise<Secrets> {
  if (blob.version !== 1 || blob.algorithm !== 'aes-256-gcm') {
    throw new Error('Unsupported encrypted secrets format');
  }
  const combined = new Uint8Array(base64ToBytes(blob.data).length + base64ToBytes(blob.tag).length);
  combined.set(base64ToBytes(blob.data));
  combined.set(base64ToBytes(blob.tag), base64ToBytes(blob.data).length);
  const json = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: base64ToBytes(blob.iv) },
    key,
    combined,
  );
  const secret = JSON.parse(new TextDecoder().decode(json)) as Secrets;
  if (!secret.phone || !secret.email) throw new Error('Encrypted secrets are incomplete');
  return secret;
}

export async function loadSecrets(): Promise<Secrets> {
  return decryptSecrets(encryptedSecrets, await getKey());
}