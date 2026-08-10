import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://rollentz.example.com";

// Static marketing routes for now — Phase 5 adds the actual pages behind
// these paths (pricing, docs, etc). Update as public pages are added.
export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["", "/pricing", "/docs", "/login", "/signup"];

  return routes.map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: route === "" ? 1 : 0.7,
  }));
}
