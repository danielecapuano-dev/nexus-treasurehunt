"use client";

import { useEffect, useId, useState } from "react";
import styles from "./EnigmaText.module.css";

const CHAR_DELAY_MS = 25;
const PAUSE_EVERY = 20; // random pause every ~20 chars (simulates decryption)

interface Props {
  title?: string;
  body: string;
  onComplete?: () => void;
  skipAnimation?: boolean;
}

export default function EnigmaText({ title, body, onComplete, skipAnimation = false }: Props) {
  const titleId = useId();
  const [displayed, setDisplayed] = useState(skipAnimation ? body : "");
  const [typing, setTyping] = useState(!skipAnimation);

  useEffect(() => {
    if (skipAnimation) {
      setDisplayed(body);
      setTyping(false);
      onComplete?.();
      return;
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      setDisplayed(body);
      setTyping(false);
      onComplete?.();
      return;
    }

    setDisplayed("");
    setTyping(true);
    let idx = 0;

    const typeChar = () => {
      idx++;
      setDisplayed(body.slice(0, idx));

      if (idx >= body.length) {
        setTyping(false);
        onComplete?.();
        return;
      }

      // Simulate decryption pause every ~20 chars
      const jitter = idx % PAUSE_EVERY === 0 ? Math.random() * 120 : 0;
      timeout = setTimeout(typeChar, CHAR_DELAY_MS + jitter);
    };

    let timeout = setTimeout(typeChar, 400);
    return () => clearTimeout(timeout);
  }, [body, onComplete, skipAnimation]);

  return (
    <section className={styles.container} aria-labelledby={title ? titleId : undefined}>
      {title && (
        <h1 id={titleId} className={styles.title}>
          {title}
        </h1>
      )}
      {typing && <p className="srOnly">{body}</p>}
      <p className={styles.body} aria-hidden={typing}>
        {displayed}
        {typing && <span className={styles.cursor} aria-hidden="true" />}
      </p>
    </section>
  );
}
