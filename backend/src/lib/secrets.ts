import { readFile } from 'node:fs/promises';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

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

const blobPath = new URL('./secrets.enc.json', import.meta.url);

function assertKey(key: Buffer) {
  if (key.length !== 32) throw new Error('SECRETS_KEY must decode to 32 bytes');
}

export function getKey(): Buffer {
  const key = Buffer.from(process.env.SECRETS_KEY ?? '', 'base64');
  assertKey(key);
  return key;
}

export function encryptSecrets(secret: Secrets, key: Buffer): EncryptedSecrets {
  assertKey(key);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(secret), 'utf8'), cipher.final()]);
  return {
    version: 1,
    algorithm: 'aes-256-gcm',
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    data: data.toString('base64'),
  };
}

export function decryptSecrets(blob: EncryptedSecrets, key: Buffer): Secrets {
  assertKey(key);
  if (blob.version !== 1 || blob.algorithm !== 'aes-256-gcm') {
    throw new Error('Unsupported encrypted secrets format');
  }
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(blob.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(blob.tag, 'base64'));
  const json = Buffer.concat([decipher.update(Buffer.from(blob.data, 'base64')), decipher.final()]).toString(
    'utf8',
  );
  const secret = JSON.parse(json) as Secrets;
  if (!secret.phone || !secret.email) throw new Error('Encrypted secrets are incomplete');
  return secret;
}

export async function loadSecrets(): Promise<Secrets> {
  const blob = JSON.parse(await readFile(blobPath, 'utf8')) as EncryptedSecrets;
  return decryptSecrets(blob, getKey());
}