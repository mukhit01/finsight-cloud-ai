/* Starts the local API. Run it from the project root: npm run dev:api */
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { build } from "esbuild";

const outfile = resolve("backend/dist/local/main.mjs");

await build({
  entryPoints: ["backend/src/local/main.ts"],
  outfile,
  bundle: true,
  platform: "node",
  format: "esm",
  sourcemap: "inline",
});
await import(pathToFileURL(outfile).href);
