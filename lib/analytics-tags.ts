// Server-side only: reads the analytics vendor ids the owner connected
// (lib/site-config.json analyticsTags). Never imported by a client component.

import { siteConfig } from "@/lib/site-config";

export function analyticsTags(): Record<string, string> {
  const tags = (siteConfig as unknown as Record<string, unknown>).analyticsTags;
  return tags && typeof tags === "object" ? (tags as Record<string, string>) : {};
}
