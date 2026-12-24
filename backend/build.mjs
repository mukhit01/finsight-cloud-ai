/*
 * Bundles each Lambda function into its own folder, ready to be zipped.
 * Run it from the project root: npm run build:api
 */
import { rm } from "node:fs/promises";
import { build } from "esbuild";

const OUT = "backend/dist/lambda";

await rm(OUT, { recursive: true, force: true });
await build({
  entryPoints: {
    "transactions/index": "backend/src/lambda/transactions.ts",
    "analyze/index": "backend/src/lambda/analyze.ts",
    "summary/index": "backend/src/lambda/summary.ts",
  },
  outdir: OUT,
  outExtension: { ".js": ".mjs" },
  bundle: true,
  minify: true,
  // Keeps error names readable in the logs.
  keepNames: true,
  platform: "node",
  target: "node22",
  format: "esm",
  mainFields: ["module", "main"],
  // Some dependencies still call require(), which ES modules don't have.
  banner: {
    js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);',
  },
  logLevel: "info",
});
