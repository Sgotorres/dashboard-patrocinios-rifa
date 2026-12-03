#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const KEYS_DIR = path.join(ROOT_DIR, '.license-keys');
const PRIVATE_KEY_PATH = path.join(KEYS_DIR, 'private.pem');
const PUBLIC_KEY_PATH = path.join(KEYS_DIR, 'public.pem');
const PUBLIC_KEY_TS_PATH = path.join(ROOT_DIR, 'electron', 'license', 'publicKey.ts');
const TOKEN_PREFIX = 'PATLIC-';

function printUsage() {
  console.log(`
Uso:
  node scripts/license-cli.mjs init [--force]
  node scripts/license-cli.mjs trial --device <DEVICE_ID> (--days <N> | --expires <YYYY-MM-DD>) [--client "<Nombre>"]
  node scripts/license-cli.mjs full --device <DEVICE_ID> [--client "<Nombre>"]
  node scripts/license-cli.mjs verify --token <PATLIC-...> --device <DEVICE_ID>
`);
}

function parseArgs(argv) {
  const [command, ...rest] = argv;
  const flags = {};
  for (let i = 0; i < rest.length; i += 1) {
    const token = rest[i];
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const next = rest[i + 1];
    if (!next || next.startsWith('--')) {
      flags[key] = true;
    } else {
      flags[key] = next;
      i += 1;
    }
  }
  return { command, flags };
}

function toLocalIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isValidIsoCalendarDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map((n) => Number.parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function signPayload(payload, privateKeyPem) {
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto.sign(null, Buffer.from(payloadB64, 'utf8'), privateKeyPem);
  return `${TOKEN_PREFIX}${payloadB64}.${signature.toString('base64url')}`;
}

function requirePrivateKey() {
  if (!fs.existsSync(PRIVATE_KEY_PATH)) {
    console.error(
      'ERROR: No se encontró la clave privada en .license-keys/private.pem. Ejecuta primero: node scripts/license-cli.mjs init'
    );
    process.exit(1);
  }
  return fs.readFileSync(PRIVATE_KEY_PATH, 'utf8');
}

function handleInit(flags) {
  const force = Boolean(flags.force);
  if (fs.existsSync(PRIVATE_KEY_PATH) && !force) {
    console.error(
      'Las llaves ya existen en .license-keys/. Usa --force solo si deseas regenerarlas (invalidaría licencias previas).'
    );
    process.exit(1);
  }

  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519', {
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

  fs.mkdirSync(KEYS_DIR, { recursive: true });
  fs.writeFileSync(PRIVATE_KEY_PATH, privateKey, { encoding: 'utf8', mode: 0o600 });
  fs.writeFileSync(PUBLIC_KEY_PATH, publicKey, { encoding: 'utf8' });

  const tsContent = [
    '// Clave pública Ed25519 generada con `node scripts/license-cli.mjs init`.',
    '// La clave privada vive exclusivamente en `.license-keys/private.pem` (ignorado por git).',
    `export const LICENSE_PUBLIC_KEY_PEM = ${JSON.stringify(publicKey)};`,
    '',
  ].join('\n');

  fs.mkdirSync(path.dirname(PUBLIC_KEY_TS_PATH), { recursive: true });
  fs.writeFileSync(PUBLIC_KEY_TS_PATH, tsContent, 'utf8');

  console.log('Par de llaves Ed25519 generado correctamente:');
  console.log(`  Privada (NO compartir ni subir a git): ${PRIVATE_KEY_PATH}`);
  console.log(`  Pública: ${PUBLIC_KEY_PATH}`);
  console.log(`  Incrustada en: ${PUBLIC_KEY_TS_PATH}`);
}

function handleIssue(type, flags) {
  const deviceRaw = typeof flags.device === 'string' ? flags.device.trim().toUpperCase() : '';
  if (!deviceRaw) {
    console.error('ERROR: Debes indicar --device <DEVICE_ID>');
    process.exit(1);
  }

  const clientName =
    typeof flags.client === 'string' && flags.client.trim() ? flags.client.trim() : undefined;
  const issuedAt = toLocalIsoDate(new Date());

  const payload = {
    v: 1,
    deviceId: deviceRaw,
    type,
    issuedAt,
    ...(clientName ? { clientName } : {}),
  };

  if (type === 'TRIAL') {
    let expiresAt = '';
    if (typeof flags.expires === 'string') {
      expiresAt = flags.expires.trim();
      if (!isValidIsoCalendarDate(expiresAt)) {
        console.error('ERROR: --expires debe tener formato YYYY-MM-DD válido.');
        process.exit(1);
      }
    } else if (typeof flags.days === 'string') {
      const days = Number.parseInt(flags.days, 10);
      if (!Number.isFinite(days) || days < 1) {
        console.error('ERROR: --days debe ser un número entero >= 1.');
        process.exit(1);
      }
      const target = new Date();
      target.setDate(target.getDate() + days);
      expiresAt = toLocalIsoDate(target);
    } else {
      console.error('ERROR: Para TRIAL debes indicar --days <N> o --expires <YYYY-MM-DD>.');
      process.exit(1);
    }
    payload.expiresAt = expiresAt;
  }

  const privateKey = requirePrivateKey();
  const token = signPayload(payload, privateKey);

  console.log(`\nLicencia ${type} generada para ${payload.deviceId}`);
  if (payload.clientName) console.log(`Cliente: ${payload.clientName}`);
  if (payload.expiresAt) console.log(`Vence: ${payload.expiresAt}`);
  console.log('\nClave de Activación (lista para copiar y enviar por WhatsApp):');
  console.log(token);
  console.log('');
}

function handleVerify(flags) {
  const token = typeof flags.token === 'string' ? flags.token.replace(/\s+/g, '').trim() : '';
  const deviceId = typeof flags.device === 'string' ? flags.device.trim().toUpperCase() : '';

  if (!token || !deviceId) {
    console.error('ERROR: Debes indicar --token <PATLIC-...> y --device <DEVICE_ID>.');
    process.exit(1);
  }

  if (!fs.existsSync(PUBLIC_KEY_PATH)) {
    console.error('ERROR: No se encontró .license-keys/public.pem.');
    process.exit(1);
  }
  const publicKey = fs.readFileSync(PUBLIC_KEY_PATH, 'utf8');

  if (!token.startsWith(TOKEN_PREFIX)) {
    console.error('INVÁLIDA: prefijo incorrecto.');
    process.exit(1);
  }
  const [payloadB64, sigB64] = token.slice(TOKEN_PREFIX.length).split('.');
  if (!payloadB64 || !sigB64) {
    console.error('INVÁLIDA: estructura incompleta.');
    process.exit(1);
  }

  const validSig = crypto.verify(
    null,
    Buffer.from(payloadB64, 'utf8'),
    publicKey,
    Buffer.from(sigB64, 'base64url')
  );
  if (!validSig) {
    console.error('INVÁLIDA: firma criptográfica no coincide.');
    process.exit(1);
  }

  const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  if (String(payload.deviceId).toUpperCase() !== deviceId) {
    console.error(`INVÁLIDA: deviceId no coincide (token=${payload.deviceId}, esperado=${deviceId}).`);
    process.exit(1);
  }

  console.log('VÁLIDA:', payload);
}

const { command, flags } = parseArgs(process.argv.slice(2));
if (command === 'init') {
  handleInit(flags);
} else if (command === 'trial') {
  handleIssue('TRIAL', flags);
} else if (command === 'full') {
  handleIssue('FULL', flags);
} else if (command === 'verify') {
  handleVerify(flags);
} else {
  printUsage();
  process.exit(command ? 1 : 0);
}
