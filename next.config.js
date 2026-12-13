const {
  PHASE_DEVELOPMENT_SERVER,
  PHASE_PRODUCTION_BUILD,
} = require("next/constants");

const config = {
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

module.exports = async (phase) => {
  if (phase === PHASE_DEVELOPMENT_SERVER || phase === PHASE_PRODUCTION_BUILD) {
    await require("./scripts/prepare-previews.cjs")();
  }
  return config;
};
