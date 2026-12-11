import { defineCover, ImageParam } from "../cover";

export default defineCover({
  slug: "graduation",
  title: "Graduation",
  author: "Kanye West",
  example: "GRADUATION.png",
  size: 1000,
  defaults: {
    image: { src: "/defaults/GRADUATION_DEFAULT.png", x: 175, y: 300, size: 0.8 } as ImageParam,
  },
  async draw(d, p) {
    await d.imgBg("/assets/GRADUATION_BG.png");
    await d.drawScalableImage(
      p.image,
      { width: 600, height: 500 },
      { justify: "center", align: "center" }
    );
  },
  controls: [{ type: "image", key: "image", aspect: 800 / 1100, size: { min: 0, max: 1, step: 0.1 } }],
  ui: {
    needsTransparentBg: true,
    fileName: () => "graduation",
    downloadBg: "bg-fuchsia-700",
    buttonStyle: "text-gray-200 rounded-sm bg-gradient-to-b from-purple-600 to-rose-400",
  },
});
