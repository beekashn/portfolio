/**
 * Public URL of the site, used for absolute links in metadata, the sitemap
 * and structured data. Override with NEXT_PUBLIC_SITE_URL (e.g. a custom domain).
 */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://beekashn.vercel.app"
).replace(/\/$/, "");
