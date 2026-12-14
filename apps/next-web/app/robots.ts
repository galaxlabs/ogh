import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { getPublicationBySubdomain, isPublicationPaused } from "@/lib/publications";
import { buildRobotsRules } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const headerStore = await headers();
  const publication = getPublicationBySubdomain(headerStore.get("x-ogh-publication"));
  return buildRobotsRules({
    publication,
    paused: isPublicationPaused(publication),
  });
}
