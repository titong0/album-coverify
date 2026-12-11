import { defineCover, ImageParam } from "../cover";

export const IGOR_PINK = "#f7b4c6";

export default defineCover({
  slug: "igor",
  title: "IGOR",
  author: "Tyler, the Creator",
  example: "IGOR.png",
  size: 1000,
  defaults: {
    image: { src: "/defaults/IGOR_DEFAULT.png" } as ImageParam,
    author: "TYLER OKONMA",
  },
  async draw(d, p) {
    d.colorBg(IGOR_PINK);
    await d.withFilters({ grayscale: 1, contrast: "180%" }, () =>
      d.drawFixedImage(p.image.src, { x: 75, y: 75 }, { width: 850, height: 850 })
    );
    const text = { textAlign: "center", font: "18px monospace" } as const;
    d.drawText("ALL SONGS WRITTEN, PRODUCED AND ARRANGED BY", { x: 500, y: 970 }, text);
    d.drawText(p.author, { x: 500, y: 950 }, text);
  },
  controls: [
    { type: "text", key: "author", label: "Credited author", className: "bg-pink-300" },
    { type: "image", key: "image", aspect: 1 },
  ],
  ui: {
    needsTransparentBg: true,
    fileName: (p) => (p.author ? `IGOR-${p.author}` : "IGOR"),
    downloadBg: "bg-purple-500",
    buttonStyle: "text-black rounded-sm bg-gradient-to-b from-pink-300 to-fuchsia-300",
  },
});
