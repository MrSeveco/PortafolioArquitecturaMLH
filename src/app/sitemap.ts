import type { MetadataRoute } from "next";
import { listAllPaths } from "@/features/content/queries";
import { getSiteUrl } from "@/lib/env";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const paths = await listAllPaths();

  return [
    { url: `${siteUrl}/` },
    ...paths.map((segments) => ({
      url: `${siteUrl}/${segments.join("/")}`,
    })),
  ];
}
