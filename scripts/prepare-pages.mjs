import fs from "node:fs";
import path from "node:path";

const publicDir = path.resolve(".output", "public");

if (!fs.existsSync(publicDir)) {
  console.error("Error: .output/public directory does not exist. Run bun run build first.");
  process.exit(1);
}

const workerPath = path.join(publicDir, "_worker.js");

if (fs.existsSync(workerPath)) {
  const stat = fs.statSync(workerPath);
  if (stat.isDirectory()) {
    fs.rmSync(workerPath, { recursive: true, force: true });
  } else {
    fs.unlinkSync(workerPath);
  }
}

// Cloudflare Pages Advanced Mode Worker
const workerScript = `export default {
  async fetch(request, env, ctx) {
    try {
      if (env.ASSETS) {
        const asset = await env.ASSETS.fetch(request);
        if (asset && asset.status < 400) {
          return asset;
        }
      }
    } catch (err) {
      // Fallback to SSR service
    }

    if (env.SSR) {
      return env.SSR.fetch(request);
    }

    return new Response("Study Spark SSR Service is initializing...", {
      status: 503,
      headers: { "Content-Type": "text/plain" }
    });
  }
};
`;

fs.writeFileSync(workerPath, workerScript, "utf8");
console.log("Successfully generated Cloudflare Pages _worker.js at:", workerPath);
