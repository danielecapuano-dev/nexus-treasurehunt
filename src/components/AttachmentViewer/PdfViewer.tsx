"use client";

import { useState } from "react";
import styles from "./PdfViewer.module.css";

interface Props {
  url: string;
  label: string;
}

function documentPageUrlFor(url: string) {
  const stepId = url.split("/").filter(Boolean).pop() ?? "1";
  const from = window.location.pathname || "/";
  return `/document/${stepId}?from=${encodeURIComponent(from)}`;
}

export default function PdfViewer({ url, label }: Props) {
  const [opened, setOpened] = useState(false);

  const handleOpen = () => {
    setOpened(true);
    window.location.assign(documentPageUrlFor(url));
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>documento allegato</div>

      <button
        className={styles.openBtn}
        onClick={handleOpen}
        aria-label={opened ? "Riapri documento allegato" : `Apri ${label.toLowerCase()}`}
      >
        ◆ {opened ? "documento aperto" : label}
      </button>
    </div>
  );
}
