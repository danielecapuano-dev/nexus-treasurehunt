"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import EnigmaText from "@/components/EnigmaText";
import PasswordInput from "@/components/PasswordInput";
import AttachmentViewer from "@/components/AttachmentViewer";
import TimeParadoxPuzzle from "@/components/TimeParadoxPuzzle";
import TimeBoundaryPuzzle from "@/components/TimeBoundaryPuzzle";
import { useParticleField } from "@/components/ParticleField/context";
import styles from "./StepForm.module.css";
import type { ContentApiResponse } from "@/types";

export default function StepForm() {
  const [content, setContent] = useState<ContentApiResponse | null>(null);
  const [textDone, setTextDone] = useState(false);
  const [errorCount, setErrorCount] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState<number | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [advanceError, setAdvanceError] = useState("");
  const [timePuzzleSolved, setTimePuzzleSolved] = useState(false);
  const [boundaryPuzzleSolved, setBoundaryPuzzleSolved] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { triggerSandTransition } = useParticleField();
  const resumeStep = searchParams.get("resumeStep") === "1";

  const handleTextDone = useCallback(() => setTextDone(true), []);

  useEffect(() => {
    if (resumeStep) setTextDone(true);
  }, [resumeStep]);

  useEffect(() => {
    setTimePuzzleSolved(false);
    setBoundaryPuzzleSolved(false);
  }, [content?.step]);

  useEffect(() => {
    fetch("/api/content")
      .then((r) => {
        if (!r.ok) throw new Error("content fetch failed");
        return r.json() as Promise<ContentApiResponse>;
      })
      .then(setContent)
      .catch(() => setLoadError(true));
  }, []);

  async function handleSubmit(answer: string) {
    const res = await fetch("/api/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answer }),
    });

    if (res.status === 429) {
      const resetHeader = res.headers.get("X-RateLimit-Reset");
      const resetAt = resetHeader
        ? parseInt(resetHeader, 10) * 1000
        : Date.now() + 60_000;
      setLockoutUntil(resetAt);
      setErrorCount((c) => c + 1);
      return;
    }

    const data = (await res.json()) as {
      success: boolean;
      nextPath?: string;
      nextStep?: number;
    };

    if (!data.success) {
      setErrorCount((c) => c + 1);
      return;
    }

    setAdvanceError("");
    if (data.nextPath?.startsWith("/step/")) {
      try {
        const probe = await fetch("/api/content", { cache: "no-store" });
        if (!probe.ok) throw new Error("session probe failed");
        const nextContent = (await probe.json()) as { step?: number };
        if (nextContent.step !== data.nextStep) {
          throw new Error("session step mismatch");
        }
      } catch {
        setAdvanceError("risposta corretta. sto sincronizzando il prossimo nodo, riprova tra un istante.");
        return;
      }
    }

    // Correct — sand transition then navigate.
    await triggerSandTransition();
    router.push(data.nextPath!);
  }

  if (loadError) {
    return (
      <div
        role="alert"
        style={{ color: "var(--color-denied)", fontFamily: "var(--font-mono)", fontSize: 12 }}
      >
        errore di connessione. ricaricare la pagina.
      </div>
    );
  }

  if (!content) {
    return (
      <div
        role="status"
        aria-live="polite"
        style={{ color: "var(--color-muted)", fontFamily: "var(--font-mono)", fontSize: 12 }}
      >
        caricamento...
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <EnigmaText
        title={content.content.title}
        body={content.content.body}
        onComplete={handleTextDone}
        skipAnimation={resumeStep}
      />

      {textDone && (
        <div className={styles.inputArea}>
          {content.attachment && (
            <AttachmentViewer attachment={content.attachment} />
          )}
          {content.step === 3 && (
            <TimeParadoxPuzzle onComplete={() => setTimePuzzleSolved(true)} />
          )}
          {content.step === 4 && (
            <TimeBoundaryPuzzle onComplete={() => setBoundaryPuzzleSolved(true)} />
          )}
          <PasswordInput
            onSubmit={handleSubmit}
            errorCount={errorCount}
            lockoutUntil={lockoutUntil}
            inputDisabled={
              (content.step === 3 && !timePuzzleSolved) ||
              (content.step === 4 && !boundaryPuzzleSolved)
            }
          />
          {advanceError && (
            <div className={styles.advanceError} role="status" aria-live="polite">
              {advanceError}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
