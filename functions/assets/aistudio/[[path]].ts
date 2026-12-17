import type { PagesFunction } from "../../_lib/cors";

// Google AI Studio workspace exports are internal project material, not public website assets.
export const onRequest: PagesFunction = async () =>
  new Response("Not Found", {
    status: 404,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
