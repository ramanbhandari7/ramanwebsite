/**
 * Public page-view counter for ramanbhandari.com.np.
 * Cloudflare Worker binding required: DB (D1 database).
 */
const ALLOWED_ORIGIN = "https://ramanbhandari.com.np";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/visitor-count") {
      return json({ error: "Not found" }, 404);
    }

    if (request.method === "GET") {
      const row = await env.DB
        .prepare("SELECT page_views FROM site_stats WHERE id = 1")
        .first();
      return json({ pageViews: row?.page_views ?? 0 });
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", {
        status: 405,
        headers: { "Allow": "GET, POST", "Cache-Control": "no-store" }
      });
    }

    if (request.headers.get("Origin") !== ALLOWED_ORIGIN) {
      return json({ error: "Forbidden origin" }, 403);
    }

    await env.DB.prepare(
      "INSERT INTO site_stats (id, page_views) VALUES (1, 1) " +
      "ON CONFLICT(id) DO UPDATE SET page_views = page_views + 1"
    ).run();

    const row = await env.DB
      .prepare("SELECT page_views FROM site_stats WHERE id = 1")
      .first();

    return json({ pageViews: row.page_views });
  }
};
