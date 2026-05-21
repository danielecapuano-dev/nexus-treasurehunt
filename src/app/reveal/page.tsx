"use client";

import { useEffect, useState } from "react";
import RevealSequence from "@/components/RevealSequence";
import WaitlistForm from "@/components/WaitlistForm";
import { useParticleField } from "@/components/ParticleField/context";
import type { RevealCodeApiResponse } from "@/types";

type State =
  | { status: "loading" }
  | { status: "code"; code: string; platformUrl: string }
  | { status: "exhausted" }
  | { status: "error" };

export default function RevealPage() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [showContent, setShowContent] = useState(false);
  const { triggerRevealFadeOut } = useParticleField();

  // Start particle deceleration immediately on mount,
  // so particles are already near-stopped when the overlay clears at 800ms.
  useEffect(() => {
    triggerRevealFadeOut();
  }, [triggerRevealFadeOut]);

  useEffect(() => {
    fetch("/api/reveal-code")
      .then((r) => {
        if (!r.ok) throw new Error("reveal-code failed");
        return r.json() as Promise<RevealCodeApiResponse>;
      })
      .then((data) => {
        if (data.exhausted) {
          setState({ status: "exhausted" });
        } else {
          setState({ status: "code", code: data.code, platformUrl: data.platformUrl });
        }
      })
      .catch(() => setState({ status: "error" }));

    const id = setTimeout(() => setShowContent(true), 800);
    return () => clearTimeout(id);
  }, []);

  if (!showContent || state.status === "loading") {
    return (
      <div
        style={{
          position: "fixed",
          inset: 0,
          background: "var(--color-void)",
          zIndex: 900,
        }}
        aria-hidden="true"
      />
    );
  }

  if (state.status === "error") {
    return (
      <div style={{ color: "var(--color-denied)", fontFamily: "var(--font-mono)", fontSize: 11 }}>
        errore sistema. riprovare tra qualche istante.
      </div>
    );
  }

  if (state.status === "exhausted") {
    return <WaitlistForm />;
  }

  return <RevealSequence code={state.code} platformUrl={state.platformUrl} />;
}
