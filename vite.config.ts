// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";

const FALLBACK_SUPABASE_URL = "https://tbqeupaewcbfljivsugq.supabase.co";
const FALLBACK_SUPABASE_KEY = "sb_publishable_waC6qsbm_8FKJIKpyKxqxw_aoWMbVtP";
const FALLBACK_SUPABASE_PROJECT_ID = "tbqeupaewcbfljivsugq";

function cleanEnv(val: string | undefined, fallback: string): string {
  if (!val) return fallback;
  const trimmed = val.trim();
  if (
    !trimmed ||
    trimmed.includes("your_project") ||
    trimmed.includes("your_supabase") ||
    trimmed.includes("placeholder")
  ) {
    return fallback;
  }
  return trimmed;
}

const resolvedSupabaseUrl = cleanEnv(
  process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL,
  FALLBACK_SUPABASE_URL,
);
const resolvedSupabaseKey = cleanEnv(
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY,
  FALLBACK_SUPABASE_KEY,
);
const resolvedSupabaseProjectId = cleanEnv(
  process.env.VITE_SUPABASE_PROJECT_ID || process.env.SUPABASE_PROJECT_ID,
  FALLBACK_SUPABASE_PROJECT_ID,
);

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  vite: {
    define: {
      "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(resolvedSupabaseUrl),
      "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(resolvedSupabaseKey),
      "import.meta.env.VITE_SUPABASE_PROJECT_ID": JSON.stringify(resolvedSupabaseProjectId),
    },
    build: {
      sourcemap: false,
    },
    plugins: [
      VitePWA({
        strategies: "generateSW",
        registerType: "autoUpdate",
        injectRegister: null,
        manifest: false,
        filename: "sw.js",
        outDir: "dist/client",
        devOptions: { enabled: false },
        workbox: {
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          globIgnores: ["**/node_modules/**/*", "**/skore-questions-bank-*.*"],
          globDirectory: "dist/client",
          swDest: "dist/client/sw.js",
          additionalManifestEntries: ["/focus", "/circles", "/you", "/hub"].map((url) => ({
            url,
            revision: String(Date.now()),
          })),
          globPatterns: ["**/*.{js,css,png,svg,ico,woff2}"],
          navigateFallback: null,
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              urlPattern: ({ request, url }) =>
                request.mode === "navigate" && !url.pathname.startsWith("/~oauth"),
              handler: "NetworkFirst",
              options: { cacheName: "pages", networkTimeoutSeconds: 4 },
            },
            {
              urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/assets/"),
              handler: "CacheFirst",
              options: { cacheName: "assets" },
            },
          ],
        },
      }),
    ],
  },
});
