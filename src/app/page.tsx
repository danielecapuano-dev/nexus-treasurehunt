"use client";

import { useEffect, useState } from "react";
import BootSequence from "@/components/BootSequence";
import StepForm from "@/components/StepForm";
import { useParticleField } from "@/components/ParticleField/context";

export default function HomePage() {
  const [hydrated, setHydrated] = useState(false);
  const [bootDone, setBootDone] = useState(false);
  const { setIntensity } = useParticleField();

  const completeBoot = () => {
    window.sessionStorage.setItem("nexus_boot_done", "1");
    setBootDone(true);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shouldSkipBoot =
      params.get("skipIntro") === "1" ||
      window.sessionStorage.getItem("nexus_boot_done") === "1";

    setBootDone(shouldSkipBoot);
    setHydrated(true);
  }, []);

  useEffect(() => {
    setIntensity(bootDone ? 1 : 0);
  }, [bootDone, setIntensity]);

  if (!hydrated) {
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

  if (!bootDone) {
    return <BootSequence onComplete={completeBoot} />;
  }

  return <StepForm />;
}
