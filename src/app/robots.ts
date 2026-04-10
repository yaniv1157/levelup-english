import type { MetadataRoute } from "next";

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://levelup-english.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/auth/", "/settings/", "/profile/", "/call/"],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
