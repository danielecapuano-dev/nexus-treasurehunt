"use client";

import { useEffect } from "react";
import { useRemaining } from "@/lib/useRemaining";
import { useParticleField } from "@/components/ParticleField/context";
import styles from "./DepletionBar.module.css";

export default function DepletionBar() {
  const { remaining, max, loading } = useRemaining();
  const { setSpeedBoost } = useParticleField();

  const pct = loading || max === 0 ? 100 : Math.max(0, Math.min(100, (remaining / max) * 100));
  const isLow = !loading && max > 0 && pct < 50;

  // Boost particle speed when < 20% remain
  useEffect(() => {
    if (!loading && max > 0) {
      setSpeedBoost(remaining / max < 0.2 ? 0.2 : 0);
    }
  }, [remaining, max, loading, setSpeedBoost]);

  return (
    <div className={styles.track} aria-hidden="true">
      <div
        className={[styles.fill, isLow ? styles.pulsing : ""].filter(Boolean).join(" ")}
        style={{ width: pct + "%" }}
      />
    </div>
  );
}
