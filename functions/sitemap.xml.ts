import type { PagesFunction } from "../_lib/cors";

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
      const [productsResponse, categoriesResponse] = await Promise.all([
        fetch(new URL("/rest/v1/products?select=id,updated_at&is_active=eq.true", baseUrl), { headers }),
        fetch(new URL("/rest/v1/categories?select=slug,updated_at&is_active=eq.true", baseUrl), { headers }),
      ]);
      if (productsResponse.ok) {
        const products = await productsResponse.json() as Array<{ id: string; updated_at?: string }>;
        for (const product of products) add(`/product/${encodeURIComponent(product.id)}`, "0.8", "weekly", product.updated_at);
      }
      if (categoriesResponse.ok) {
        const categories = await categoriesResponse.json() as Array<{ slug: string; updated_at?: string }>;
        for (const category of categories) add(`/category/${encodeURIComponent(category.slug)}`, "0.7", "weekly", category.updated_at);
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
