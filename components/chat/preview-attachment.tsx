import { FileText, Film, X } from "lucide-react";
import Image from "next/image";
import { formatForType } from "@/lib/attachments";
import type { Attachment } from "@/lib/types";
import { Spinner } from "../ui/spinner";

function isAttachmentUrl(url: string) {
  return (
    url.startsWith(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/files/`) ||
    /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i.test(url)
  );
}

function Thumbnail({ name, url, contentType }: Attachment) {
  if (url && contentType.startsWith("image/")) {
    return (
      <Image
        alt={name}
        className="size-full object-cover"
        height={80}
        src={url}
        unoptimized
        width={112}
      />
    );
  }

  if (url && contentType.startsWith("video/")) {
    return (
      <>
        <video
          aria-label={name}
          className="size-full object-cover"
          muted
          playsInline
          preload="metadata"
          src={url}
        />
        <Film
          aria-hidden="true"
          className="absolute top-1.5 left-1.5 size-6 rounded-md bg-black/60 p-1 text-white"
        />
      </>
    );
  }

  return (
    <span className="flex h-full flex-col justify-center gap-1 px-3 text-foreground">
      <FileText aria-hidden="true" className="size-5 text-primary" />
      <span className="font-medium text-[10px] tracking-wider">
        {formatForType(contentType)?.extension.toUpperCase() ?? "File"}
      </span>
    </span>
  );
}

export const PreviewAttachment = ({
  attachment,
  isUploading = false,
  onRemove,
}: {
  attachment: Attachment;
  isUploading?: boolean;
  onRemove?: () => void;
}) => {
  const { name, url } = attachment;
  const canOpen = isAttachmentUrl(url);
  const preview = (
    <>
      <span className="relative block h-14">
        {isUploading ? (
          <span
            className="flex size-full items-center justify-center"
            data-testid="input-attachment-loader"
          >
            <Spinner className="size-5" />
          </span>
        ) : (
          <Thumbnail
            {...attachment}
            url={canOpen || url.startsWith("blob:") ? url : ""}
          />
        )}
      </span>
      <span className="block truncate bg-background/60 px-2 py-1 font-medium text-[11px] text-foreground leading-4">
        {name}
      </span>
    </>
  );

  return (
    <div
      className="relative w-28 max-w-full shrink-0 overflow-hidden rounded-xl border border-border bg-muted"
      data-testid="input-attachment-preview"
      title={name}
    >
      {canOpen && !onRemove && !isUploading ? (
        <a
          aria-label={`Open ${name} in a new tab`}
          className="block rounded-[inherit] hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          href={url}
          rel="noopener noreferrer"
          target="_blank"
        >
          {preview}
        </a>
      ) : (
        preview
      )}
      {onRemove && !isUploading && (
        <button
          aria-label={`Remove ${name}`}
          className="absolute top-1 right-1 flex size-8 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-sm hover:bg-black/85 focus-visible:ring-2 focus-visible:ring-ring"
          onClick={onRemove}
          type="button"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      )}
    </div>
  );
};
