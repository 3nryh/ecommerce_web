import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { fileURLToPath } from 'node:url';
import { decryptSecrets, encryptSecrets, getKey, type Secrets } from '../src/lib/secrets';

const blobPath = new URL('../src/lib/secrets.enc.json', import.meta.url);
const blobTsPath = new URL('../src/lib/secrets.blob.ts', import.meta.url);
const defaultInputPath = new URL('../secrets.json', import.meta.url);

function parseInputPath(): string | null {
  const arg = process.argv.find((entry) => entry.startsWith('--input='));
  if (arg) return arg.slice('--input='.length);
  return existsSync(defaultInputPath) ? fileURLToPath(defaultInputPath) : null;
}

async function readSecret(input: string | null): Promise<Secrets> {
  if (input) {
    const secret = JSON.parse(await readFile(input, 'utf8')) as Partial<Secrets>;
    if (!secret.phone || !secret.email) throw new Error('Phone and email are required');
    return { phone: secret.phone, email: secret.email };
  }

  const rl = createInterface({ input: stdin, output: stdout });
  const phone = await rl.question('Phone: ');
  const email = await rl.question('Email: ');
  rl.close();
  if (!phone || !email) throw new Error('Phone and email are required');
  return { phone, email };
}

async function encrypt() {
  const input = parseInputPath();
  const secret = await readSecret(input);
  const blob = await encryptSecrets(secret, await getKey());
  await writeFile(blobPath, `${JSON.stringify(blob, null, 2)}\n`, 'utf8');
  await writeFile(
    blobTsPath,
    `import type { EncryptedSecrets } from './secrets';\n\nexport const encryptedSecrets: EncryptedSecrets = ${JSON.stringify(blob, null, 2)};\n`,
    'utf8',
  );
  console.log('Encrypted secrets written.');
}

async function verify() {
  const blob = JSON.parse(await readFile(blobPath, 'utf8')) as Parameters<typeof decryptSecrets>[0];
  await decryptSecrets(blob, await getKey());
  console.log('Secrets verified.');
}

const command = process.argv[2];

if (command === 'encrypt') {
  await encrypt();
} else if (command === 'verify') {
  await verify();
} else {
  console.error('Usage: secrets.ts encrypt [--input=path] | verify');
  process.exit(1);
}