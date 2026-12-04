# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

Comandos exactos:

Regenerar par de llaves (solo si necesitas un par nuevo; requiere recompilar el .exe):
bash
node scripts/license-cli.mjs init --force
Compilar e empaquetar los .exe de Windows (instalador NSIS + portable en release/):
bash
npm run dist:win
Emitir clave TRIAL (por días o por fecha exacta):
bash
node scripts/license-cli.mjs trial --device PAT-XXXX-XXXX-XXXX --days 7 --client "Nombre Cliente"
o con fecha exacta:
node scripts/license-cli.mjs trial --device PAT-XXXX-XXXX-XXXX --expires 2026-12-31 --client "Nombre Cliente"
Emitir clave FULL (cuando el cliente realice el pago; el cliente puede ingresarla desde el banner Trial sin reinstalar ni perder datos):
bash
node scripts/license-cli.mjs full --device PAT-XXXX-XXXX-XXXX --client "Nombre Cliente"