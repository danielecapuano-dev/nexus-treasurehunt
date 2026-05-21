import PdfViewer from "./PdfViewer";
import VideoPlayer from "./VideoPlayer";
import type { ContentApiResponse } from "@/types";

type Attachment = NonNullable<ContentApiResponse["attachment"]>;

interface Props {
  attachment: Attachment;
}

export default function AttachmentViewer({ attachment }: Props) {
  if (attachment.type === "pdf") {
    return <PdfViewer url={attachment.url} label={attachment.label} />;
  }

  if (attachment.type === "video") {
    return (
      <VideoPlayer
        platform={attachment.platform}
        videoId={attachment.videoId}
        startTime={attachment.startTime}
        label={attachment.label}
      />
    );
  }

  return null;
}
