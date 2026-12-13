import { defineCover, ImageParam, threshold } from "../cover";

export default defineCover({
  slug: "wlr",
  title: "Whole Lotta Red",
  author: "Playboi Carti",
  example: "WLR.png",
  size: 1000,
  fonts: { Slash: "Slash-Signature.ttf" },
  defaults: {
    threshold: 140,
    image: { src: "/defaults/WLR_DEFAULT.png" } as ImageParam,
    titleText: "Red",
  },
  async draw(d, p) {
    await d.imgBg("/assets/WLR_BG.png");
    await d.drawFixedImage(p.image, { x: 200, y: 70 }, { width: 600, height: 830 });
    threshold(d, { x: 180, y: 70 }, { width: 640, height: 850 }, p.threshold);
    if (p.titleText === "Red") {
      await d.drawFixedImage(
        "/assets/WLR_TEXT.png",
        { x: 502, y: 32 },
        { width: 502, height: 315 },
        { justify: "center" }
      );
      return;
    }
    if (!p.titleText.trim()) return;
    const fontSize = 240 - Math.log2(p.titleText.length) * 40;
    const text = { textAlign: "center", maxWidth: 600 } as const;
    // White offset copy behind the red one.
    d.drawText(p.titleText, { x: 502, y: 202 }, { ...text, font: `bold ${Math.round(fontSize)}px Slash`, fillStyle: "#ffffff" });
    d.drawText(p.titleText, { x: 500, y: 200 }, { ...text, font: `bold ${fontSize}px Slash`, fillStyle: "#ff2222" });
  },
  controls: [
    {
      type: "text",
      key: "titleText",
      label: "Title",
      maxLength: 24,
      className: "bg-red-500",
    },
    { type: "range", key: "threshold", label: "Contrast", min: 10, max: 255 },
    { type: "image", key: "image" },
  ],
  ui: {
    needsTransparentBg: true,
    willReadFrequently: true,
    fileName: () => "Slatt-WLR",
    downloadBg: "bg-black",
    buttonStyle: "text-white bg-gradient-to-b from-red-500 to-red-900",
  },
});
