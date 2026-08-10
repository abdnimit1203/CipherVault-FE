import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // The dashboard is an authenticated, per-user app surface with no
        // public content - keep search engines from crawling/indexing it.
        disallow: ["/dashboard", "/dashboard/*"],
      },
    ],
    sitemap: "https://abd-ciphervault.netlify.app/sitemap.xml",
  };
}
