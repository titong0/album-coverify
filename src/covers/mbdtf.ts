import { defineCover, ImageParam, pixelate } from "../cover";

export default defineCover({
  slug: "mbdtf",
  title: "My Beautiful Dark Twisted Fantasy",
  author: "Kanye West",
  example: "MBDTF.png",
  size: 1000,
  defaults: {
    image: { src: "/defaults/MBDTF_DEFAULT.png" } as ImageParam,
    border: true,
    /** 0 = none; otherwise the image becomes (33 - pixelation)² blocks. */
    pixelation: 23,
  },
  async draw(d, p) {
    await d.imgBg("/assets/MBDTF_BG.png");
    const at = p.border ? { x: 310, y: 310 } : { x: 299, y: 299 };
    const box = p.border ? { width: 380, height: 380 } : { width: 402, height: 402 };
    await d.drawFixedImage(p.image.src, at, box);
    if (p.pixelation > 0) await pixelate(d, p.image.src, 33 - p.pixelation, at, box);
  },
  controls: [
    { type: "image", key: "image", aspect: 1 },
    {
      type: "range",
      key: "pixelation",
      label: "Pixelation rate",
      min: 0,
      max: 32,
      step: 1,
      format: (v) => (v > 0 ? `${33 - v}` : "None"),
      className: "mr-2 pl-4 p-2 bg-gray-200",
    },
    { type: "checkbox", key: "border", label: "Golden border", className: "bg-amber-300 p-3" },
  ],
  ui: {
    fileName: () => "MBDTF-MBDTF",
    downloadBg: "bg-red-900",
    buttonStyle: "text-white rounded-sm bg-gradient-to-b from-red-500 to-red-700",
  },
});
