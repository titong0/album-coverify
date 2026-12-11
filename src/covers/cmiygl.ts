import { defineCover, ImageParam } from "../cover";

export default defineCover({
  slug: "cmiygl",
  title: "Call Me If You Get Lost",
  author: "Tyler, the Creator",
  example: "CMIYGL.png",
  size: 1000,
  defaults: {
    image: { src: "/defaults/CMIYGL_DEFAULT.png" } as ImageParam,
  },
  async draw(d, p) {
    await d.imgBg("/assets/CMIYGL_BG.png");
    d.ctx.save();
    d.ctx.rotate(-0.01); // the passport photo is slightly tilted
    await d.drawFixedImage(p.image.src, { x: 240, y: 423 }, { width: 223, height: 223 });
    d.ctx.restore();
  },
  controls: [{ type: "image", key: "image", aspect: 1 }],
  ui: {
    needsTransparentBg: true,
    fileName: () => "cmiygl",
    downloadBg: "bg-emerald-800",
    buttonStyle: "text-white bg-gradient-to-b from-teal-600 to-green-600",
  },
});
