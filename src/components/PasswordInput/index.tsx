"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import styles from "./PasswordInput.module.css";

const ERROR_MESSAGES = [
  "risposta non corretta.",
  "prova un'altra risposta.",
  "troppi tentativi di seguito.",
  "riprova.",
];

interface Props {
  onSubmit: (answer: string) => Promise<void>;
  errorCount?: number;
  lockoutUntil?: number | null;
  inputDisabled?: boolean;
}

export default function PasswordInput({
  onSubmit,
  errorCount = 0,
  lockoutUntil,
  inputDisabled,
}: Props) {
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const prevErrorCount = useRef(errorCount);

  useEffect(() => {
    if (errorCount > prevErrorCount.current) {
      prevErrorCount.current = errorCount;
      setShaking(true);
      setValue("");
      setTimeout(() => {
        setShaking(false);
        inputRef.current?.focus();
      }, 350);
    }
  }, [errorCount]);

  useEffect(() => {
    if (!lockoutUntil) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((lockoutUntil - Date.now()) / 1000));
      setSecondsLeft(left);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [lockoutUntil]);

  const isLocked = !!lockoutUntil && Date.now() < lockoutUntil;
  const isDisabled = inputDisabled || loading || isLocked;
  const feedbackId = "answer-feedback";
  const hasError = errorCount > 0 || isLocked;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!value.trim() || isDisabled) return;
    setLoading(true);
    try {
      await onSubmit(value.trim());
    } finally {
      setLoading(false);
    }
  }

  const errorMsg =
    errorCount > 0 ? ERROR_MESSAGES[(errorCount - 1) % ERROR_MESSAGES.length] : "";

  return (
    <div className={styles.container}>
      <form onSubmit={handleSubmit}>
        <label className={styles.label} htmlFor="answer-input">
          risposta
        </label>
        <div className={styles.row}>
          <div
            className={[
              styles.inputWrapper,
              shaking ? styles.error : "",
              isDisabled ? styles.disabled : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <input
              id="answer-input"
              ref={inputRef}
              className={styles.input}
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              disabled={isDisabled}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="send"
              aria-label="Inserisci la risposta"
              aria-describedby={feedbackId}
              aria-invalid={hasError}
              aria-required="true"
              placeholder="inserisci la risposta"
            />
          </div>
          <button
            type="submit"
            className={styles.submitBtn}
            disabled={isDisabled || !value.trim()}
            aria-busy={loading}
          >
            {loading ? "[ verifica in corso ]" : "[ verifica ]"}
          </button>
        </div>
      </form>

      {isLocked ? (
        <div id={feedbackId} className={styles.countdown} role="alert">
          troppi tentativi. attendi:{" "}
          {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:
          {String(secondsLeft % 60).padStart(2, "0")}
        </div>
      ) : (
        <div
          id={feedbackId}
          className={styles.errorMsg}
          role={errorMsg ? "alert" : "status"}
          aria-live="polite"
        >
          {errorMsg}
        </div>
      )}
    </div>
  );
}
