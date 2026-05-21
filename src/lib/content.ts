import { promises as fs } from "fs";
import path from "path";
import type { StepContent } from "@/types";

export async function readStepContent(step: number): Promise<StepContent> {
  const padded = String(step).padStart(2, "0");
  const filePath = path.join(process.cwd(), "content", `step_${padded}.json`);
  const raw = await fs.readFile(filePath, "utf-8");
  return JSON.parse(raw) as StepContent;
}
