module.exports = {
  reactStrictMode: true,
  // Static export: `next build` writes the site to out/ (replaces `next export`).
  output: "export",
  images: { unoptimized: true },
  // Dev only: lets the tailnet preview (Tailscale Serve :8448) load HMR/dev resources.
  // Stop `next dev` from writing AGENTS.md into the repo.
  agentRules: false,
  experimental: { agentUpgrade: false },
  allowedDevOrigins: ["oracle-dev.tail69e4c0.ts.net"],
};
