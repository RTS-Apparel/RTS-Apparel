import type { PagesFunction } from "./_lib/cors";

interface Env {
  SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  SUPABASE_KEY?: string;
}

const escapeXml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export const onRequest: PagesFunction<Env> = async ({ env }) => {
  const origin = "https://artsapparelsdk.com";
  const urls = new Map<string, { lastmod?: string; priority: string; frequency: string }>();
  const add = (path: string, priority: string, frequency: string, lastmod?: string) => {
    urls.set(path, { priority, frequency, lastmod });
  };

  add("/", "1.0", "daily");
  add("/products/all", "0.9", "daily");
  add("/about", "0.5", "monthly");
  add("/contact", "0.6", "monthly");
  add("/privacy", "0.2", "yearly");
  add("/terms", "0.2", "yearly");
  add("/returns", "0.5", "monthly");

  const baseUrl = env.SUPABASE_URL;
  const apiKey = env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_KEY;
  if (baseUrl && apiKey) {
    const headers = { apikey: apiKey, Authorization: `Bearer ${apiKey}` };
    try {
      const productsResponse = await fetch(new URL("/rest/v1/products?select=name_en,updated_at,categories(slug)&is_active=eq.true", baseUrl), { headers });
      if (productsResponse.ok) {
        const products = await productsResponse.json() as Array<{ name_en: string; updated_at?: string; categories?: { slug?: string } | null }>;
        const categorySlugs = new Set<string>();
        for (const product of products) {
          const productSlug = (product.name_en || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
          if (productSlug) add("/product/" + encodeURIComponent(productSlug), "0.8", "weekly", product.updated_at);
          if (product.categories?.slug) categorySlugs.add(product.categories.slug);
        }
        for (const slug of categorySlugs) add("/category/" + encodeURIComponent(slug), "0.7", "weekly");
      }
    } catch (error) {
      console.error("Dynamic sitemap catalogue lookup failed:", error);
    }
  }

  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Array.from(urls.entries()).map(([path, data]) => `  <url><loc>${escapeXml(origin + path)}</loc>${data.lastmod ? `<lastmod>${escapeXml(data.lastmod.slice(0, 10))}</lastmod>` : ""}<changefreq>${data.frequency}</changefreq><priority>${data.priority}</priority></url>`).join("\n")}\n</urlset>`;
  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
};
