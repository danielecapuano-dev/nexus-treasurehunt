import type { StepsConfig } from "@/types";

let cached: StepsConfig | null = null;

// Edge-safe: uses atob + TextDecoder (available in Node 16+, Edge Runtime, browsers)
export function parseStepsConfig(): StepsConfig {
  if (cached) return cached;

  const raw = process.env.STEPS_CONFIG;
  if (!raw) throw new Error("STEPS_CONFIG env var is not set");

  const binary = atob(raw);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  const json = new TextDecoder().decode(bytes);
  cached = JSON.parse(json) as StepsConfig;
  return cached;
}

export function getStepCount(): number {
  return parseStepsConfig().steps.length;
}
