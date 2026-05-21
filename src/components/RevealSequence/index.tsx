"use client";

import { useState } from "react";
import styles from "./RevealSequence.module.css";

const RESOLUTION = [
  {
    signal: "traccia",
    text: "ricompone ciò che succede senza chiederti di inseguirlo",
  },
  {
    signal: "ciclo",
    text: "toglie valore al paradosso di contare il tempo perdendo altro tempo",
  },
  {
    signal: "soglia",
    text: "fa emergere dove il tempo viene concesso senza una scelta reale",
  },
];

interface Props {
  code: string;
  platformUrl: string;
}

export default function RevealSequence({ code, platformUrl }: Props) {
  const [copied, setCopied] = useState(false);
  const [resetting, setResetting] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
    }
  };

  const handleReset = async () => {
    if (resetting) return;
    setResetting(true);

    try {
      await fetch("/api/reset-experience", { method: "POST" });
    } finally {
      window.sessionStorage.removeItem("nexus_boot_done");
      window.location.assign("/");
    }
  };

  return (
    <div className={styles.container}>
      <section className={styles.intro} aria-labelledby="reveal-title">
        <div className={styles.kicker}>sequenza risolta</div>
        <h1 id="reveal-title" className={styles.logo}>
          NexusAI
        </h1>
        <p className={styles.tagline}>
          Il tempo non torna indietro. Puoi però smettere di perderne altro per
          capire dove sia finito.
        </p>
      </section>

      <section className={styles.resolution} aria-label="Risoluzione degli enigmi">
        <div className={styles.resolutionLine} aria-hidden="true" />
        <ul className={styles.signalList}>
          {RESOLUTION.map((item) => (
            <li key={item.signal} className={styles.signalItem}>
              <span className={styles.signalName}>{item.signal}</span>
              <span className={styles.signalText}>{item.text}</span>
            </li>
          ))}
        </ul>
        <p className={styles.closure}>
          Quello che hai attraversato non era un test di memoria. Era il costo
          nascosto di una giornata lasciata senza strumenti.
        </p>
      </section>

      <section className={styles.codeBox} aria-labelledby="reserved-code">
        <div className={styles.codeHeader}>
          <div>
            <h2 id="reserved-code" className={styles.codeLabel}>
              accesso riservato
            </h2>
            <p className={styles.codeNote}>
              Questo codice appartiene alla sequenza che hai completato.
            </p>
          </div>
          <span className={styles.codeStatus}>attivo</span>
        </div>

        <div className={styles.codeRow}>
          <span className={styles.code}>{code}</span>
          <button
            className={styles.copyBtn}
            onClick={handleCopy}
            aria-label="Copia codice"
          >
            {copied ? "copiato" : "[ copia ]"}
          </button>
        </div>

        <div className={styles.actions}>
          <a
            href={platformUrl}
            className={styles.ctaBtn}
            rel="noopener noreferrer"
            target="_blank"
          >
            Apri NexusAI
          </a>
          <button
            className={styles.resetBtn}
            onClick={handleReset}
            disabled={resetting}
            type="button"
          >
            {resetting ? "[ reset in corso ]" : "[ reset esperienza ]"}
          </button>
        </div>
      </section>

      <div className={styles.afterword} aria-label="Chiusura">
        <span>tempo osservato</span>
        <span>tempo scelto</span>
        <span>tempo restituito</span>
      </div>
    </div>
  );
}
