#!/usr/bin/env node
// Aggiorna una singola password dentro STEPS_CONFIG preservando jwtSecret e gli altri step.
// Uso: npx tsx scripts/update-step-password.ts <stepId> <password>
import argon2 from "argon2";
import { promises as fs } from "fs";
import path from "path";

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 4,
} as const;

async function main() {
  const [rawStepId, password] = process.argv.slice(2);
  const stepId = Number(rawStepId);

  if (!Number.isInteger(stepId) || stepId < 1 || !password) {
    console.error("Uso: npx tsx scripts/update-step-password.ts <stepId> <password>");
    process.exit(1);
  }

  const envPath = path.join(process.cwd(), ".env.local");
  const rawEnv = await fs.readFile(envPath, "utf-8");
  const match = rawEnv.match(/^STEPS_CONFIG=(.+)$/m);
  if (!match) {
    throw new Error("STEPS_CONFIG non trovato in .env.local");
  }

  const config = JSON.parse(Buffer.from(match[1], "base64").toString("utf-8")) as {
    steps: { id: number; passwordHash: string; contentKey: string }[];
    jwtSecret: string;
    jwtTtlSeconds: number;
  };

  const step = config.steps.find((item) => item.id === stepId);
  if (!step) {
    throw new Error(`Step ${stepId} non trovato in STEPS_CONFIG`);
  }

  step.passwordHash = await argon2.hash(password.trim().toLowerCase(), ARGON2_OPTIONS);
  const nextConfig = Buffer.from(JSON.stringify(config)).toString("base64");
  const nextEnv = rawEnv.replace(/^STEPS_CONFIG=.+$/m, `STEPS_CONFIG=${nextConfig}`);

  await fs.writeFile(envPath, nextEnv, "utf-8");
  console.log(`Password aggiornata per step ${stepId}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
