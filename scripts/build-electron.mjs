import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';
import JavaScriptObfuscator from 'javascript-obfuscator';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT_DIR, 'dist-electron');

const shouldObfuscate = process.argv.includes('--obfuscate');

const OBFUSCATOR_OPTIONS = {
  compact: true,
  controlFlowFlattening: true,
  controlFlowFlatteningThreshold: 0.5,
  deadCodeInjection: false,
  debugProtection: false,
  disableConsoleOutput: false,
  identifierNamesGenerator: 'hexadecimal',
  log: false,
  numbersToExpressions: true,
  renameGlobals: false,
  selfDefending: false,
  simplify: true,
  splitStrings: true,
  splitStringsChunkLength: 10,
  stringArray: true,
  stringArrayCallsTransform: true,
  stringArrayEncoding: ['base64'],
  stringArrayIndexShift: true,
  stringArrayRotate: true,
  stringArrayShuffle: true,
  stringArrayWrappersCount: 1,
  stringArrayThreshold: 0.75,
  target: 'node',
  transformObjectKeys: false,
  unicodeEscapeSequence: false,
};

async function buildElectron() {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const entries = [
    {
      in: path.join(ROOT_DIR, 'electron', 'main.ts'),
      out: path.join(OUT_DIR, 'main.cjs'),
    },
    {
      in: path.join(ROOT_DIR, 'electron', 'preload.ts'),
      out: path.join(OUT_DIR, 'preload.cjs'),
    },
  ];

  for (const entry of entries) {
    await esbuild.build({
      entryPoints: [entry.in],
      outfile: entry.out,
      bundle: true,
      platform: 'node',
      target: 'node20',
      format: 'cjs',
      external: ['electron'],
      minify: shouldObfuscate,
      sourcemap: !shouldObfuscate,
    });

    if (shouldObfuscate) {
      const source = fs.readFileSync(entry.out, 'utf8');
      const obfuscated = JavaScriptObfuscator.obfuscate(source, OBFUSCATOR_OPTIONS).getObfuscatedCode();
      fs.writeFileSync(entry.out, obfuscated, 'utf8');
    }
  }

  console.log(
    `Electron compilado en dist-electron/ (${shouldObfuscate ? 'ofuscación enfocada activa' : 'modo desarrollo'}).`
  );
}

buildElectron().catch((err) => {
  console.error('Error al compilar Electron:', err);
  process.exit(1);
});
