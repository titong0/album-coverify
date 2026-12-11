import { defineCover, ImageParam } from "../cover";
import { IGOR_PINK } from "./igor";

export default defineCover({
  slug: "alt-igor",
  title: "IGOR (alt cover)",
  author: "Tyler, the Creator",
  example: "ALT-IGOR.png",
  size: 1000,
  fonts: { IGOR: "IGOR-BoldItalic.ttf" },
  defaults: {
    image: { src: "/defaults/IGOR_DEFAULT.png" } as ImageParam,
    title: "IGOR",
    credits: "ALL SONGS WRITTEN, PRODUCED AND ARRANGED BY TYLER OKONMA",
  },
  async draw(d, p) {
    d.colorBg(IGOR_PINK);
    await d.withFilters({ grayscale: 1, contrast: "180%" }, () =>
      d.drawFixedImage(p.image.src, { x: 260, y: 194 }, { width: 510, height: 510 })
    );
    d.drawText(p.title, { x: 500, y: 800 }, { fillStyle: "#222", font: "80px IGOR", textAlign: "center" });
    d.drawText(p.credits, { x: 500, y: 850 }, { fillStyle: "#222", font: "23px monospace", textAlign: "center" });
  },
  controls: [
    { type: "text", key: "title", label: "Title text", maxLength: 24, className: "bg-pink-300" },
    { type: "text", key: "credits", label: "Credits text", maxLength: 80, className: "bg-pink-300" },
    { type: "image", key: "image", aspect: 1 },
  ],
  ui: {
    heading: "IGOR",
    needsTransparentBg: true,
    fileName: (p) => (p.title ? `IGOR-${p.title}` : "IGOR"),
    downloadBg: "bg-pink-300",
    buttonStyle: "text-black rounded-sm bg-gradient-to-b from-pink-300 to-fuchsia-300",
  },
});
