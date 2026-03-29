import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Real app root (this file lives at project root). Fixes wrong inference when a parent folder has another lockfile. */
const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // Align Turbopack with this app so `.next` manifests match (avoids ENOENT on _buildManifest / app-build-manifest).
  turbopack: {
    root: projectRoot,
  },
  outputFileTracingRoot: projectRoot,
  // pdf.js loads its worker via dynamic import(); bundling breaks relative worker resolution → PDF text extraction fails.
  serverExternalPackages: ["pdf-parse", "pdfjs-dist", "@napi-rs/canvas"],
  // Dev access from LAN IPs (e.g. http://192.168.56.1:3000) — adjust if you use another host.
  allowedDevOrigins: ["192.168.56.1"],
};

export default nextConfig;
