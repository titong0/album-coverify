// Static exports don't have Next's image optimizer. Build one reusable file
// per cover for the pads, sleeve and editor loading state.
const fs = require("node:fs");
const path = require("node:path");
const { createCanvas, loadImage } = require("@napi-rs/canvas");

module.exports = async function preparePreviews() {
  const dir = path.resolve(__dirname, "../public/examples");
  const dest = path.join(dir, "preview");
  fs.mkdirSync(dest, { recursive: true });
  const canvas = createCanvas(384, 384);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  for (const file of fs.readdirSync(dir)) {
    if (!/\.png$/i.test(file)) continue;
    const src = path.join(dir, file);
    const out = path.join(dest, file + ".webp");
    const updated = Math.max(
      fs.statSync(src).mtimeMs,
      fs.statSync(__filename).mtimeMs,
    );
    if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= updated) continue;
    const image = await loadImage(src);
    ctx.clearRect(0, 0, 384, 384);
    ctx.drawImage(image, 0, 0, 384, 384);
    fs.writeFileSync(out, await canvas.encode("webp", 85));
  }
};
