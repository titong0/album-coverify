import { defineCover, ImageParam } from "../cover";

export default defineCover({
  slug: "wolf",
  title: "Wolf",
  author: "Tyler, the Creator",
  example: "WOLF.png",
  size: 1000,
  defaults: {
    firstImage: { src: "/defaults/WOLF_DEFAULT_1.png" } as ImageParam,
    secondImage: { src: "/defaults/WOLF_DEFAULT_2.png", opacity: 0.5 } as ImageParam,
  },
  async draw(d, p) {
    await d.imgBg("/assets/WOLF_BG.png");
    await d.drawFixedImage(
      p.firstImage,
      { x: 0, y: 1000 },
      { width: 600, height: 800 },
      { align: "bottom" }
    );
    await d.withFilters({ opacity: p.secondImage.opacity ?? 1 }, () =>
      d.drawFixedImage(
        p.secondImage,
        { x: 600, y: 500 },
        { width: 320, height: 460 },
        { align: "bottom" }
      )
    );
  },
  controls: [
    { type: "image", key: "firstImage", label: "First (big) image", dragBox: { x: 0, y: 200, width: 600, height: 800 } },
    { type: "image", key: "secondImage", label: "Second (small) image", dragBox: { x: 600, y: 40, width: 320, height: 460 } },
  ],
  ui: {
    needsTransparentBg: true,
    fileName: () => "WOLF",
    downloadBg: "bg-blue-900",
    buttonStyle: "text-black rounded-sm bg-blue-300",
  },
});
