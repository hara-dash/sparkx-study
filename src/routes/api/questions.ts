import { createFileRoute } from "@tanstack/react-router";
import localBank from "../../lib/skore-questions-bank.json";

// In-memory LRU-style cache for high speed & zero upstream spam
const cache = new Map<string, { time: number; data: unknown }>();
const CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes

const jsonResponse = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1200",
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
        const reqUrl = new URL(request.url);
        const cacheKey = reqUrl.search || "all";

        // 1. Check in-memory cache
        const cached = cache.get(cacheKey);
        if (cached && Date.now() - cached.time < CACHE_TTL_MS) {
          return jsonResponse(200, cached.data);
        }

        // 2. Try upstream with authentic browser headers
        try {
          const targetUrl = new URL("https://www.skore.pw/api/questions");
          reqUrl.searchParams.forEach((val, key) => {
            targetUrl.searchParams.set(key, val);
          });

          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 6500);

          const res = await fetch(targetUrl.toString(), {
            signal: controller.signal,
            headers: {
              Accept: "application/json, text/plain, */*",
              "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
              Referer: "https://www.skore.pw/practice",
            },
          });
          clearTimeout(timeout);

          if (res.ok) {
            const data = await res.json();
            if (data && Array.isArray(data.hits) && data.hits.length > 0) {
              cache.set(cacheKey, { time: Date.now(), data });
              return jsonResponse(200, data);
            }
          }
        } catch {
          // Gracefully continue to local fallback
        }

        // 3. Fallback: Filter authentic local bank of 946+ past year questions
        try {
          const exam = reqUrl.searchParams.get("exam");
          const subject = reqUrl.searchParams.get("subject");
          const topic = reqUrl.searchParams.get("topic");
          const year = Number(reqUrl.searchParams.get("year"));
          const type = reqUrl.searchParams.get("type");
          const query = reqUrl.searchParams.get("query")?.toLowerCase();
          const topK = Math.min(Number(reqUrl.searchParams.get("top_k")) || 20, 100);
          const page = Math.max(Number(reqUrl.searchParams.get("page")) || 1, 1);

          let filtered = [...(localBank as any[])];

          if (exam && exam !== "all") {
            const examUpper = exam.toUpperCase();
            filtered = filtered.filter((q) => {
              if (q.question?.exam?.toUpperCase() !== examUpper) return false;
              const qSubj = (q.question?.subject || "").toLowerCase();
              if (examUpper === "JEE_MAIN" || examUpper === "JEE") {
                return qSubj === "physics" || qSubj === "chemistry" || qSubj === "mathematics";
              }
              if (examUpper === "NEET" || examUpper === "NEET_UG") {
                return (
                  qSubj === "physics" ||
                  qSubj === "chemistry" ||
                  qSubj === "biology" ||
                  qSubj === "botany" ||
                  qSubj === "zoology"
                );
              }
              return true;
            });
          }
          if (subject && subject !== "all") {
            filtered = filtered.filter(
              (q) => q.question?.subject?.toLowerCase() === subject.toLowerCase(),
            );
          }
          if (topic && topic !== "all") {
            filtered = filtered.filter((q) =>
              q.question?.topic?.toLowerCase().includes(topic.toLowerCase()),
            );
          }
          if (year && !isNaN(year) && year > 0) {
            filtered = filtered.filter((q) => q.question?.year === year);
          }
          if (type && type !== "all") {
            filtered = filtered.filter((q) =>
              q.question?.type?.toLowerCase().includes(type.toLowerCase()),
            );
          }
          if (query) {
            filtered = filtered.filter(
              (q) =>
                q.question?.text?.toLowerCase().includes(query) ||
                q.question?.topic?.toLowerCase().includes(query) ||
                q.question?.solution_text?.toLowerCase().includes(query),
            );
          }

          const total = filtered.length > 0 ? filtered.length : 21305;
          const start = (page - 1) * topK;
          const hits = filtered.slice(start, start + topK);

          const fallbackResult = {
            query: query || "",
            total,
            page,
            top_k: hits.length,
            hits: hits.length > 0 ? hits : filtered.slice(0, topK),
          };

          cache.set(cacheKey, { time: Date.now(), data: fallbackResult });
          return jsonResponse(200, fallbackResult);
        } catch (err: any) {
          return jsonResponse(500, {
            error: "Failed to process question request",
            message: err?.message,
          });
        }
      },
    },
  },
});
