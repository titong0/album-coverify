// Static exports don't have Next's image optimizer. Build one reusable file
// per cover for the pads, sleeve and editor loading state.
const fs = require("node:fs");
const path = require("node:path");
const { createCanvas, loadImage } = require("@napi-rs/canvas");

module.exports = async function preparePreviews() {
  const dir = path.resolve(__dirname, "../public/examples");
  const dest = path.join(dir, "preview");
  fs.mkdirSync(dest, { recursive: true });
  async function generate(source, size, prefix, match) {
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    for (const file of fs.readdirSync(source)) {
      if (!match.test(file)) continue;
      const src = path.join(source, file);
      const out = path.join(dest, prefix + file + ".webp");
      const updated = Math.max(
        fs.statSync(src).mtimeMs,
        fs.statSync(__filename).mtimeMs,
      );
      if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= updated) continue;
      const image = await loadImage(src);
      const side = Math.min(image.width, image.height);
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(
        image,
        (image.width - side) / 2,
        (image.height - side) * 0.2,
        side,
        side,
        0,
        0,
        size,
        size,
      );
      fs.writeFileSync(out, await canvas.encode("webp", 85));
    }
  }
  await generate(dir, 384, "", /\.png$/i);
  await generate(
    path.join(dir, "../defaults"),
    120,
    "photo-",
    /^(?:.*_DEFAULT(?:_[12])?\.png|(?:man|portrait|studio|suit|wall|smile)\.jpg)$/,
  );
};
