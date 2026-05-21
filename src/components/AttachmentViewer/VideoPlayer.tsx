import styles from "./VideoPlayer.module.css";

interface Props {
  platform: "youtube" | "vimeo";
  videoId: string;
  startTime?: number;
  label?: string;
}

function buildEmbedUrl(platform: string, videoId: string, startTime?: number): string {
  if (platform === "youtube") {
    const params = new URLSearchParams({
      rel: "0",
      modestbranding: "1",
      controls: "1",
      autoplay: "0",
    });
    if (startTime) params.set("start", String(startTime));
    return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
  }
  if (platform === "vimeo") {
    const params = new URLSearchParams({ autoplay: "0", dnt: "1" });
    if (startTime) params.set("t", String(startTime));
    return `https://player.vimeo.com/video/${videoId}?${params.toString()}`;
  }
  return "";
}

export default function VideoPlayer({ platform, videoId, startTime, label }: Props) {
  const embedUrl = buildEmbedUrl(platform, videoId, startTime);

  return (
    <div className={styles.container}>
      {label && <div className={styles.label}>{label}</div>}
      <div className={styles.videoWrapper}>
        <iframe
          className={styles.iframe}
          src={embedUrl}
          allow="encrypted-media; picture-in-picture"
          allowFullScreen
          title={label ? `Trasmissione allegata: ${label.toLowerCase()}` : "Trasmissione allegata"}
          loading="lazy"
        />
      </div>
    </div>
  );
}
