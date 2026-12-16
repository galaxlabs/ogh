/** Minutes to read: from the body when we have it, else the CMS's own count (list cards have no body). */
export function readingMinutes(body: string | undefined, cmsMinutes: number | undefined): number {
  if (body) return Math.max(1, Math.ceil(body.split(/\s+/).filter(Boolean).length / 220));
  return Math.max(1, Math.round(Number(cmsMinutes) || 1));
}
