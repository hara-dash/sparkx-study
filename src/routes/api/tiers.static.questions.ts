import { createFileRoute } from "@tanstack/react-router";

const topicQuestionsCache = new Map<string, { time: number; data: unknown }>();
const CACHE_TTL_MS = 1000 * 60 * 60 * 2; // 2 hours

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
        const reqUrl = new URL(request.url);
        const cacheKey = reqUrl.search || "topic";

        const cached = topicQuestionsCache.get(cacheKey);
        if (cached && Date.now() - cached.time < CACHE_TTL_MS) {
          return jsonResponse(200, cached.data);
        }

        try {
          const targetUrl = new URL("https://www.skore.pw/api/tiers/static/questions");
          reqUrl.searchParams.forEach((val, key) => {
            targetUrl.searchParams.set(key, val);
          });

          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 9000);

          const res = await fetch(targetUrl.toString(), {
            signal: controller.signal,
            headers: {
              Accept: "application/json, text/plain, */*",
              "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            },
          });
          clearTimeout(timeout);

          if (res.ok) {
            const data = await res.json();
            topicQuestionsCache.set(cacheKey, { time: Date.now(), data });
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
