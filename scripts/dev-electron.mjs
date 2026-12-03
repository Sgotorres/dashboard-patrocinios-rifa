import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function runCommand(cmd, args, env = process.env) {
  return spawn(cmd, args, {
    cwd: ROOT_DIR,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env,
  });
}

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Esperar a que Vite esté listo
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Tiempo agotado esperando a ${url}`);
}

async function main() {
  const buildProc = runCommand('node', ['scripts/build-electron.mjs']);
  const buildCode = await new Promise((resolve) => buildProc.on('exit', resolve));
  if (buildCode !== 0) {
    process.exit(buildCode ?? 1);
  }

  const devUrl = 'http://localhost:5173';
  const viteProc = runCommand('npx', ['vite', '--port', '5173', '--strictPort']);

  try {
    await waitForServer(devUrl);
  } catch (err) {
    console.error(err);
    viteProc.kill();
    process.exit(1);
  }

  const electronProc = runCommand('npx', ['electron', '.'], {
    ...process.env,
    VITE_DEV_SERVER_URL: devUrl,
  });

  const cleanup = () => {
    if (!viteProc.killed) viteProc.kill();
    if (!electronProc.killed) electronProc.kill();
  };

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);

  electronProc.on('exit', (code) => {
    cleanup();
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
