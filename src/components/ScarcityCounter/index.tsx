"use client";

import { useRemaining } from "@/lib/useRemaining";
import styles from "./ScarcityCounter.module.css";

export default function ScarcityCounter() {
  const { remaining, max, loading } = useRemaining();

  if (loading) return null;

  const isUrgent = max > 0 && remaining / max < 0.2;

  return (
    <span
      className={[styles.counter, isUrgent ? styles.urgent : ""].filter(Boolean).join(" ")}
      aria-live="polite"
      aria-label={`${remaining} codici disponibili su ${max}`}
    >
      [ {remaining} / {max} codici disponibili ]
    </span>
  );
}
