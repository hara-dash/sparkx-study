import { createFileRoute } from "@tanstack/react-router";

const jsonResponse = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400",
    },
  });

export const Route = createFileRoute("/api/questions/filters")({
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
      GET: async () => {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 6000);
          const res = await fetch("https://www.skore.pw/api/questions/filters", {
            signal: controller.signal,
            headers: { Accept: "application/json" },
          });
          clearTimeout(timeout);

          if (res.ok) {
            const data = await res.json();
            return jsonResponse(200, data);
          }
          return jsonResponse(res.status, { error: "Failed to fetch filters" });
        } catch (err: any) {
          return jsonResponse(502, { error: "Filters fetch error", message: err?.message });
        }
      },
    },
  },
});
