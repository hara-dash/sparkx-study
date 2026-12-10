import fs from "node:fs";
import path from "node:path";

const distDir = path.resolve("dist");
const workerWranglerPath = path.join(distDir, "_worker.js", "wrangler.json");

if (fs.existsSync(workerWranglerPath)) {
  try {
    const raw = fs.readFileSync(workerWranglerPath, "utf8");
    const config = JSON.parse(raw);
    
    // Cloudflare Pages strictly forbids 'assets', 'main', and 'no_bundle' in Pages worker configs
    delete config.assets;
    delete config.main;
    delete config.no_bundle;
    
    config.pages_build_output_dir = "..";
    config.compatibility_date = config.compatibility_date || "2026-11-16";
    config.compatibility_flags = config.compatibility_flags || ["nodejs_compat"];
    
    fs.writeFileSync(workerWranglerPath, JSON.stringify(config, null, 2), "utf8");
    console.log("Successfully sanitized dist/_worker.js/wrangler.json for Cloudflare Pages!");
  } catch (err) {
    console.error("Warning: Failed to sanitize dist/_worker.js/wrangler.json:", err);
  }
} else {
  console.log("No dist/_worker.js/wrangler.json found, skipping sanitization.");
}

// Also ensure public app icon & mascot images exist in dist
const publicIcon = path.resolve("public", "app-launcher-icon.png");
const distIcon = path.join(distDir, "app-launcher-icon.png");
if (fs.existsSync(publicIcon) && !fs.existsSync(distIcon)) {
  fs.copyFileSync(publicIcon, distIcon);
  console.log("Copied app-launcher-icon.png to dist/");
}

const publicMascotDir = path.resolve("public", "assets", "mascot");
const distMascotDir = path.join(distDir, "assets", "mascot");
if (fs.existsSync(publicMascotDir)) {
  fs.mkdirSync(distMascotDir, { recursive: true });
  for (const file of fs.readdirSync(publicMascotDir)) {
    fs.copyFileSync(path.join(publicMascotDir, file), path.join(distMascotDir, file));
  }
  console.log("Copied public/assets/mascot/ to dist/assets/mascot/");
}

const publicCirclesDir = path.resolve("public", "assets", "circles");
const distCirclesDir = path.join(distDir, "assets", "circles");
if (fs.existsSync(publicCirclesDir)) {
  fs.mkdirSync(distCirclesDir, { recursive: true });
  for (const file of fs.readdirSync(publicCirclesDir)) {
    fs.copyFileSync(path.join(publicCirclesDir, file), path.join(distCirclesDir, file));
  }
  console.log("Copied public/assets/circles/ to dist/assets/circles/");
}

// Optimize dist/_routes.json so /assets/* uses a wildcard and /sitemap.xml is served directly as static CDN
const routesPath = path.join(distDir, "_routes.json");
if (fs.existsSync(routesPath)) {
  try {
    const routes = JSON.parse(fs.readFileSync(routesPath, "utf8"));
    const nonAssetExcludes = (routes.exclude || []).filter((p) => !p.startsWith("/assets/"));
    const requiredStatic = ["/assets/*", "/sw-push.js", "/sitemap.xml", "/robots.txt", "/manifest.json", "/favicon.ico", "/favicon.png", "/llms.txt"];
    const merged = Array.from(new Set([...requiredStatic, ...nonAssetExcludes])).slice(0, 95);
    routes.exclude = merged;
    fs.writeFileSync(routesPath, JSON.stringify(routes, null, 2), "utf8");
    console.log(`Optimized dist/_routes.json (${merged.length} exclude rules, /sitemap.xml static).`);
  } catch (err) {
    console.error("Warning: Failed to optimize dist/_routes.json:", err);
  }
}
