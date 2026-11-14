import { createFileRoute } from "@tanstack/react-router";

const jsonResponse = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });

export const Route = createFileRoute("/api/questions")({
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
          const targetUrl = new URL("https://www.skore.pw/api/questions");
          reqUrl.searchParams.forEach((val, key) => {
            targetUrl.searchParams.set(key, val);
          });

          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 7000);

          const res = await fetch(targetUrl.toString(), {
            signal: controller.signal,
            headers: {
              Accept: "application/json",
              "User-Agent": "StudySpark-SparkEngine/1.0",
            },
          });
          clearTimeout(timeout);

          if (res.ok) {
            const data = await res.json();
            return jsonResponse(200, data);
          }
          return jsonResponse(res.status, { error: "Upstream cluster unavailable" });
        } catch (err: any) {
          return jsonResponse(502, { error: "Cluster timeout or network error", message: err?.message });
        }
      },
    },
  },
});
