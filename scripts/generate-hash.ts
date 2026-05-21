#!/usr/bin/env node
// Uso: npx tsx scripts/generate-hash.ts "password-da-hashare"
import argon2 from "argon2";

async function main() {
  const password = process.argv[2];
  if (!password) {
    console.error("Uso: npx tsx scripts/generate-hash.ts <password>");
    process.exit(1);
  }

  const hash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
  });

  console.log(hash);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
