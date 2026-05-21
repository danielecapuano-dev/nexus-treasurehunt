"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import StepForm from "@/components/StepForm";
import { useParticleField } from "@/components/ParticleField/context";

export default function StepPage() {
  const params = useParams<{ stepId: string }>();
  const { setIntensity } = useParticleField();

  useEffect(() => {
    const level = Math.min(parseInt(params.stepId ?? "1", 10), 4);
    setIntensity(level);
  }, [params.stepId, setIntensity]);

  return <StepForm />;
}
