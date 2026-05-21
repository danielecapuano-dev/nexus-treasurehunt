"use client";

import { FormEvent, useState } from "react";
import styles from "./WaitlistForm.module.css";

export default function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || loading) return;

    setLoading(true);
    try {
      await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      setSubmitted(true);
    } catch {
      // The user has still completed the hunt, so avoid blocking the ending.
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.container}>
      <div className={styles.exhaustedMsg}>
        <div className={styles.kicker}>sequenza risolta</div>
        <div className={styles.title}>Il tempo disponibile è finito.</div>
        <div className={styles.subtitle}>
          Gli accessi disponibili sono stati distribuiti.
          <br />
          Sei arrivato dopo la soglia, ma la sequenza è completa.
          <br />
          <br />
          Lascia il tuo indirizzo. Se nuovi accessi saranno disponibili,
          sarai il primo a saperlo.
        </div>
      </div>

      {!submitted ? (
        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.formLabel} htmlFor="waitlist-email">
            INDIRIZZO EMAIL (OPZIONALE)
          </label>
          <div className={styles.inputRow}>
            <input
              id="waitlist-email"
              className={styles.emailInput}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@dominio.com"
              autoComplete="email"
              disabled={loading}
              maxLength={254}
            />
            <button
              type="submit"
              className={styles.submitBtn}
              disabled={loading || !email.trim()}
            >
              {loading ? "..." : "[ INVIA ]"}
            </button>
          </div>
        </form>
      ) : (
        <div className={styles.successMsg}>
          RICEVUTO. Ti contatteremo se nuovi accessi saranno disponibili.
        </div>
      )}
    </div>
  );
}
