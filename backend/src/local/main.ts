import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { envKeyProvider } from "../analysis/apiKey";
import { createGeminiAnalyst, DEFAULT_MODEL } from "../analysis/gemini";
import { createFileRepository } from "../repositories/file";
import { createLocalServer } from "./server";

const PORT = 3001;
const file = resolve("backend/data/transactions.json");
const settings = resolve("backend/.env");
if (existsSync(settings)) process.loadEnvFile(settings);

const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
const server = createLocalServer(
  createFileRepository(file),
  createGeminiAnalyst({ getApiKey: envKeyProvider, model }),
);

// Only this computer can connect.
server.listen(PORT, "127.0.0.1", () => {
  console.log(`Local API: http://localhost:${PORT}/api`);
  console.log(`Data file: ${file}`);
  console.log(
    process.env.GEMINI_API_KEY
      ? `AI analysis: ${model}`
      : "AI analysis: off, because backend/.env has no GEMINI_API_KEY",
  );
});
