"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./TimeBoundaryPuzzle.module.css";

type Choice = "allow" | "block" | "ceded";

type Request = {
  id: string;
  text: string;
  detail: string;
  expected: Exclude<Choice, "ceded">;
};

const REQUESTS: Request[] = [
  {
    id: "caffe",
    text: "finire il caffè senza riempire il vuoto",
    detail: "tempo scelto",
    expected: "allow",
  },
  {
    id: "controllo",
    text: "guardare un attimo se è arrivato qualcosa",
    detail: "un attimo che ne chiama un altro",
    expected: "block",
  },
  {
    id: "disponibile",
    text: "restare disponibile, nel caso serva",
    detail: "presenza concessa senza richiesta precisa",
    expected: "block",
  },
  {
    id: "chiamata",
    text: "chiamare qualcuno che stai rimandando",
    detail: "tempo dedicato",
    expected: "allow",
  },
  {
    id: "attesa",
    text: "aspettare che qualcun altro decida per te",
    detail: "confine lasciato aperto",
    expected: "block",
  },
  {
    id: "strada",
    text: "fare dieci minuti di strada senza inseguire niente",
    detail: "tempo abitato",
    expected: "allow",
  },
  {
    id: "ritorno",
    text: "aprire solo per controllare, poi tornare più tardi",
    detail: "permesso preso in silenzio",
    expected: "block",
  },
];

const WINDOW_MS = 7200;

interface Props {
  onComplete?: () => void;
}

export default function TimeBoundaryPuzzle({ onComplete }: Props) {
  const [cursor, setCursor] = useState(0);
  const [choices, setChoices] = useState<Record<string, Choice | undefined>>({});
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [remainingMs, setRemainingMs] = useState(WINDOW_MS);
  const [announcedComplete, setAnnouncedComplete] = useState(false);

  const current = REQUESTS[cursor];
  const completedCount = Object.values(choices).filter(Boolean).length;
  const cededCount = Object.values(choices).filter((choice) => choice === "ceded").length;

  const hasWrongChoice = REQUESTS.some((request) => {
    const choice = choices[request.id];
    return !!choice && choice !== "ceded" && choice !== request.expected;
  });

  const solved =
    completedCount === REQUESTS.length &&
    cededCount === 0 &&
    !hasWrongChoice;

  const progress = useMemo(() => {
    const elapsed = WINDOW_MS - remainingMs;
    return Math.min(1, Math.max(0, elapsed / WINDOW_MS));
  }, [remainingMs]);

  useEffect(() => {
    if (!current || choices[current.id]) return;

    const tick = window.setInterval(() => {
      const nextRemaining = Math.max(0, WINDOW_MS - (Date.now() - startedAt));
      setRemainingMs(nextRemaining);

      if (nextRemaining === 0) {
        setChoices((activeChoices) => ({
          ...activeChoices,
          [current.id]: "ceded",
        }));
        setCursor((activeCursor) => Math.min(activeCursor + 1, REQUESTS.length));
        setStartedAt(Date.now());
        setRemainingMs(WINDOW_MS);
      }
    }, 80);

    return () => window.clearInterval(tick);
  }, [choices, current, startedAt]);

  useEffect(() => {
    if (!solved || announcedComplete) return;
    setAnnouncedComplete(true);
    onComplete?.();
  }, [announcedComplete, onComplete, solved]);

  function choose(choice: Exclude<Choice, "ceded">) {
    if (!current) return;

    setChoices((activeChoices) => ({
      ...activeChoices,
      [current.id]: choice,
    }));
    setCursor((activeCursor) => Math.min(activeCursor + 1, REQUESTS.length));
    setStartedAt(Date.now());
    setRemainingMs(WINDOW_MS);
  }

  function resetBoundary() {
    setChoices({});
    setCursor(0);
    setStartedAt(Date.now());
    setRemainingMs(WINDOW_MS);
    setAnnouncedComplete(false);
  }

  return (
    <section className={styles.panel} aria-labelledby="time-boundary-title">
      <div className={styles.header}>
        <div>
          <h2 id="time-boundary-title" className={styles.title}>
            soglia attiva
          </h2>
          <p className={styles.subtitle}>
            Dai permesso solo a ciò che scegli. Il resto, se resta senza risposta,
            attraversa comunque.
          </p>
        </div>
        <div className={styles.meter}>
          {completedCount}/{REQUESTS.length}
        </div>
      </div>

      <div className={styles.stage}>
        <div className={styles.sideLabel}>tempo tuo</div>
        <div className={styles.boundary} aria-hidden="true">
          <span />
        </div>
        <div className={styles.sideLabel}>tempo ceduto</div>

        {current ? (
          <div
            className={styles.request}
            style={{ "--drift": progress } as React.CSSProperties}
          >
            <span className={styles.requestMeta}>richiesta in ingresso</span>
            <p>{current.text}</p>
            <span className={styles.requestDetail}>{current.detail}</span>
            <div className={styles.expiryTrack} aria-hidden="true">
              <span style={{ transform: `scaleX(${1 - progress})` }} />
            </div>
          </div>
        ) : (
          <div className={styles.closedState}>
            <span>tutte le richieste sono passate dalla soglia</span>
          </div>
        )}
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          onClick={() => choose("allow")}
          disabled={!current}
          className={styles.actionBtn}
        >
          dedico tempo
        </button>
        <button
          type="button"
          onClick={() => choose("block")}
          disabled={!current}
          className={styles.actionBtn}
        >
          nego ingresso
        </button>
      </div>

      <div className={styles.ledger} aria-live="polite">
        {REQUESTS.map((request) => {
          const choice = choices[request.id];
          const isWrong =
            !!choice && choice !== "ceded" && choice !== request.expected;
          return (
            <div
              className={[
                styles.trace,
                choice ? styles.traceActive : "",
                choice === "ceded" ? styles.traceCeded : "",
                isWrong ? styles.traceWrong : "",
              ]
                .filter(Boolean)
                .join(" ")}
              key={request.id}
            >
              <span>{request.text}</span>
              <strong>
                {choice === "allow"
                  ? "scelto"
                  : choice === "block"
                    ? "respinto"
                    : choice === "ceded"
                      ? "ceduto"
                      : "in attesa"}
              </strong>
            </div>
          );
        })}
      </div>

      <div className={solved ? styles.reveal : styles.pending} aria-live="polite">
        {solved ? (
          <>
            <span className={styles.revealCopy}>
              Il tempo non scelto non è rimasto tuo. Ha solo ricevuto un
              permesso più silenzioso.
            </span>
            <span className={styles.keywordLine}>
              parola chiave <strong>permesso</strong>
            </span>
          </>
        ) : completedCount === REQUESTS.length ? (
          <>
            <span>
              Qualcosa è passato senza scelta, o è entrato senza appartenerti.
            </span>
            <button type="button" onClick={resetBoundary} className={styles.resetBtn}>
              riprendi la soglia
            </button>
          </>
        ) : (
          "La soglia è ancora aperta."
        )}
      </div>
    </section>
  );
}
