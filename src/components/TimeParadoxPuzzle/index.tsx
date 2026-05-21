"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./TimeParadoxPuzzle.module.css";

type Fragment = {
  id: string;
  text: string;
  isCounting: boolean;
  loopLabel?: string;
};

type Choice = "vissuto" | "perso";

const FRAGMENTS: Fragment[] = [
  {
    id: "colazione",
    text: "preparare qualcosa al volo: un quarto d'ora",
    isCounting: false,
  },
  {
    id: "durata-pausa",
    text: "capire quanto era durata la pausa: cinque minuti scarsi",
    isCounting: true,
    loopLabel: "capire",
  },
  {
    id: "chiavi",
    text: "ritrovare le chiavi: una mezz'oretta",
    isCounting: false,
  },
  {
    id: "memoria",
    text: "stimare a memoria dove è finita la mattina: un attimo, poi un altro",
    isCounting: true,
    loopLabel: "stimare",
  },
  {
    id: "messaggio",
    text: "rispondere a un messaggio rimandato: dieci minuti",
    isCounting: false,
  },
  {
    id: "appunto",
    text: "scrivere quanto tempo ci è voluto: due minuti per segnarne dieci",
    isCounting: true,
    loopLabel: "segnare",
  },
  {
    id: "conto",
    text: "correggere il conto fatto prima: più o meno venti minuti",
    isCounting: true,
    loopLabel: "correggere",
  },
  {
    id: "giornata",
    text: "ricontrollare la giornata per ricordare i buchi: dieci minuti",
    isCounting: true,
    loopLabel: "ricontrollare",
  },
];

const COUNTING_IDS = FRAGMENTS.filter((fragment) => fragment.isCounting).map(
  (fragment) => fragment.id
);

interface Props {
  onComplete?: () => void;
}

export default function TimeParadoxPuzzle({ onComplete }: Props) {
  const [choices, setChoices] = useState<Record<string, Choice | undefined>>({});
  const [announcedComplete, setAnnouncedComplete] = useState(false);

  const selectedSet = useMemo(() => {
    const lostIds = Object.entries(choices)
      .filter(([, choice]) => choice === "perso")
      .map(([id]) => id);
    return new Set(lostIds);
  }, [choices]);
  const selectedCounting = FRAGMENTS.filter(
    (fragment) => fragment.isCounting && selectedSet.has(fragment.id)
  );
  const completedCount = Object.values(choices).filter(Boolean).length;
  const hasWrongChoice = FRAGMENTS.some((fragment) => {
    const expected: Choice = fragment.isCounting ? "perso" : "vissuto";
    const choice = choices[fragment.id];
    return !!choice && choice !== expected;
  });
  const solved =
    !hasWrongChoice &&
    COUNTING_IDS.every((fragmentId) => selectedSet.has(fragmentId));

  useEffect(() => {
    if (!solved || announcedComplete) return;
    setAnnouncedComplete(true);
    onComplete?.();
  }, [announcedComplete, onComplete, solved]);

  function choose(fragmentId: string, choice: Choice) {
    setChoices((current) => ({
      ...current,
      [fragmentId]: current[fragmentId] === choice ? undefined : choice,
    }));
  }

  return (
    <section className={styles.panel} aria-labelledby="time-paradox-title">
      <div className={styles.header}>
        <div>
          <h2 id="time-paradox-title" className={styles.title}>
            registro vivo
          </h2>
          <p className={styles.subtitle}>
            Decidi cosa appartiene al tempo vissuto e cosa è già tempo perso.
          </p>
        </div>
        <div className={styles.meter}>
          {completedCount}/{FRAGMENTS.length}
        </div>
      </div>

      <div className={styles.body}>
        <div className={styles.fragments}>
          {FRAGMENTS.map((fragment) => {
            const choice = choices[fragment.id];
            const selected = !!choice;
            const misplaced =
              selected && choice !== (fragment.isCounting ? "perso" : "vissuto");
            return (
              <article
                className={[
                  styles.fragment,
                  selected ? styles.fragmentSelected : "",
                  misplaced ? styles.fragmentNoise : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                key={fragment.id}
              >
                <p className={styles.fragmentText}>{fragment.text}</p>
                <div className={styles.choiceGroup} aria-label={`Classifica: ${fragment.text}`}>
                  <button
                    type="button"
                    className={choice === "vissuto" ? styles.choiceActive : styles.choiceBtn}
                    onClick={() => choose(fragment.id, "vissuto")}
                    aria-pressed={choice === "vissuto"}
                  >
                    vissuto
                  </button>
                  <button
                    type="button"
                    className={choice === "perso" ? styles.choiceActive : styles.choiceBtn}
                    onClick={() => choose(fragment.id, "perso")}
                    aria-pressed={choice === "perso"}
                  >
                    perso
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div className={styles.loopArea} aria-live="polite">
          <div className={styles.loopTitle}>meccanismo rilevato</div>
          <div className={solved ? styles.loopClosed : styles.loop}>
            {selectedCounting.length === 0 ? (
              <span className={styles.emptyLoop}>nessun residuo</span>
            ) : (
              selectedCounting.map((fragment, index) => (
                <span className={styles.loopNode} key={fragment.id}>
                  {fragment.loopLabel}
                  {index < selectedCounting.length - 1 && (
                    <span className={styles.arrow}>→</span>
                  )}
                </span>
              ))
            )}
            {solved && <span className={styles.returnArrow}>↺ capire</span>}
          </div>
        </div>
      </div>

      <div className={solved ? styles.reveal : styles.pending} aria-live="polite">
        {solved ? (
          <>
            <span className={styles.revealCopy}>
              Il conteggio è rientrato nel conto.
            </span>
            <span className={styles.keywordLine}>
              parola chiave <strong>ciclo</strong>
            </span>
          </>
        ) : hasWrongChoice ? (
          "Qualcosa che hai segnato come perso appartiene ancora al tempo vissuto, o viceversa."
        ) : (
          "Il circuito non si è ancora chiuso."
        )}
      </div>
    </section>
  );
}
