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

// Also ensure public app icon exists in dist
const publicIcon = path.resolve("public", "app-launcher-icon.png");
const distIcon = path.join(distDir, "app-launcher-icon.png");
if (fs.existsSync(publicIcon) && !fs.existsSync(distIcon)) {
  fs.copyFileSync(publicIcon, distIcon);
  console.log("Copied app-launcher-icon.png to dist/");
}
