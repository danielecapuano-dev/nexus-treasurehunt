#!/usr/bin/env node
// Genera STEPS_CONFIG per 4 step con password passate come argomenti.
// Uso: npx tsx scripts/generate-steps-config.ts <pw1> <pw2> <pw3> <pw4>
// Output: valore base64 da incollare in .env.local come STEPS_CONFIG=<output>
import argon2 from "argon2";
import crypto from "crypto";

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 4,
} as const;

async function main() {
  const passwords = process.argv.slice(2);
  if (passwords.length === 0) {
    console.error(
      "Uso: npx tsx scripts/generate-steps-config.ts <pw1> <pw2> <pw3> <pw4>"
    );
    process.exit(1);
  }

  console.error(`Hashing ${passwords.length} password(s) con argon2id...`);

  const steps = await Promise.all(
    passwords.map(async (pw, i) => {
      const hash = await argon2.hash(pw, ARGON2_OPTIONS);
      const id = i + 1;
      const padded = String(id).padStart(2, "0");
      console.error(`  step ${id}: OK`);
      return {
        id,
        passwordHash: hash,
        contentKey: `step_${padded}`,
      };
    })
  );

  const jwtSecret = crypto.randomBytes(32).toString("hex");

  const config = {
    steps,
    jwtSecret,
    jwtTtlSeconds: 2592000, // 30 giorni
  };

  const json = JSON.stringify(config);
  const base64 = Buffer.from(json).toString("base64");

  console.error("\nConfig generata. Copia questo valore in .env.local:\n");
  console.log(`STEPS_CONFIG=${base64}`);
  console.error(
    "\nNota: il jwtSecret è generato casualmente — conserva la config."
  );
  console.error(
    "Nota: state in-memory (rate limit, codici) si azzera al restart del dev server."
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
