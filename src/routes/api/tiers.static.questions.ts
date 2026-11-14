import { createFileRoute } from "@tanstack/react-router";

const jsonResponse = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200",
    },
  });

export const Route = createFileRoute("/api/tiers/static/questions")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      OPTIONS: async () => {
        return new Response(null, {
          status: 204,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "Content-Type, Authorization",
            "Access-Control-Allow-Methods": "GET, OPTIONS",
          },
        });
      },
      GET: async ({ request }) => {
        try {
          const reqUrl = new URL(request.url);
          const targetUrl = new URL("https://www.skore.pw/api/tiers/static/questions");
          reqUrl.searchParams.forEach((val, key) => {
            targetUrl.searchParams.set(key, val);
          });

          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 9000);

          const res = await fetch(targetUrl.toString(), {
            signal: controller.signal,
            headers: {
              Accept: "application/json",
              "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
            },
          });
          clearTimeout(timeout);

          if (res.ok) {
            const data = await res.json();
            return jsonResponse(200, data);
          }
          return jsonResponse(res.status, { error: "Failed to fetch topic questions" });
        } catch (err: any) {
          return jsonResponse(502, {
            error: "Topic questions fetch error",
            message: err?.message,
          });
        }
      },
    },
  },
});
