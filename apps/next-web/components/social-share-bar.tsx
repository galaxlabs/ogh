"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Copy, ExternalLink, Link2, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROOT_SITE_URL, buildFacebookShareText } from "@/lib/seo";

const noopSubscribe = () => () => undefined;

function useShareUrl(path: string): string {
  const origin = useSyncExternalStore(
    noopSubscribe,
    () => (typeof window !== "undefined" ? window.location.origin : ROOT_SITE_URL),
    () => ROOT_SITE_URL
  );
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${origin.replace(/\/+$/, "")}${cleanPath}`;
}

export function SocialShareBar({
  title,
  excerpt,
  content,
  path,
  hashtags = ["OpenGuideHub", "OpenSource"],
}: {
  title: string;
  excerpt?: string | null;
  content?: string | null;
  path: string;
  hashtags?: string[];
}) {
  const [copiedFb, setCopiedFb] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const shareUrl = useShareUrl(path);
  const fbText = buildFacebookShareText({
    title,
    excerpt,
    content,
    url: shareUrl,
    hashtags,
  });

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedQuote = encodeURIComponent(fbText.slice(0, 1200));
  const encodedTitle = encodeURIComponent(title);

  const handleCopyFb = async () => {
    try {
      await navigator.clipboard.writeText(fbText);
      setCopiedFb(true);
      setTimeout(() => setCopiedFb(false), 2000);
    } catch {
      setCopiedFb(false);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      setCopiedUrl(false);
    }
  };

  return (
    <div className="my-6 flex flex-wrap items-center gap-2 rounded-xl border bg-muted/25 px-4 py-3">
      <div className="me-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <Share2 className="h-3.5 w-3.5 text-primary" />
        <span>Share:</span>
      </div>

      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedQuote}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#1877F2] px-3 text-xs font-semibold text-white transition hover:opacity-90"
      >
        <span>Facebook</span>
        <ExternalLink className="h-3 w-3" />
      </a>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleCopyFb}
        className="h-8 gap-1.5 px-2.5 text-xs"
      >
        {copiedFb ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-600" />
            <span>Copied for Facebook ✓</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" />
            <span>Copy Full Post for Facebook</span>
          </>
        )}
      </Button>

      <a
        href={`https://wa.me/?text=${encodeURIComponent(`${title}\n${excerpt ? `${excerpt}\n` : ""}${shareUrl}`)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-8 items-center rounded-md border bg-background px-2.5 text-xs font-medium transition hover:bg-muted"
      >
        WhatsApp
      </a>

      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-8 items-center rounded-md border bg-background px-2.5 text-xs font-medium transition hover:bg-muted"
      >
        LinkedIn
      </a>

      <a
        href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-8 items-center rounded-md border bg-background px-2.5 text-xs font-medium transition hover:bg-muted"
      >
        X
      </a>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={handleCopyUrl}
        className="h-8 gap-1 px-2 text-xs text-muted-foreground"
      >
        {copiedUrl ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Link2 className="h-3.5 w-3.5" />}
        <span>{copiedUrl ? "Link Copied" : "Copy Link"}</span>
      </Button>
    </div>
  );
}
