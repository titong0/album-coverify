import { Ctx2d, defineCover, ImageParam } from "../cover";

const imagePosition = { min: -500, max: 1000, step: 5, pixelsPerUnit: 10 };

export default defineCover({
  slug: "tlop",
  title: "The Life Of Pablo",
  author: "Kanye West",
  example: "TLOP.png",
  size: 1000,
  defaults: {
    title: "THE LIFE OF PABLO",
    belowText: "WHICH / ONE",
    bgColor: "#F78C58",
    firstImage: { src: "/defaults/TLOP_DEFAULT_1.png", size: 1, x: 100, y: 50 } as ImageParam,
    secondImage: { src: "/defaults/TLOP_DEFAULT_2.png", size: 1, x: 450, y: 650 } as ImageParam,
  },
  async draw(d, p) {
    d.colorBg(p.bgColor);
    drawBelowText(d.ctx, p.belowText);
    drawTitleText(d.ctx, p.title);
    await d.drawScalableImage(p.firstImage, { width: 350, height: 300 });
    await d.drawScalableImage(p.secondImage, { width: 350, height: 300 });
  },
  controls: [
    { type: "color", key: "bgColor", label: "Background color" },
    { type: "text", key: "title", label: "Title", className: "bg-orange-300 focus:bg-red-500" },
    {
      type: "text",
      key: "belowText",
      label: "Secondary Text",
      maxLength: 18,
      className: "bg-orange-300 focus:bg-red-500",
    },
    {
      type: "image",
      key: "firstImage",
      label: "First image",
      aspect: 3 / 2,
      size: { min: 0.5, max: 1.5, step: 0.1 },
      position: imagePosition,
    },
    {
      type: "image",
      key: "secondImage",
      label: "Second image",
      aspect: 3 / 2,
      size: { min: 0.5, max: 1.5, step: 0.1 },
      position: imagePosition,
    },
  ],
  ui: {
    fileName: (p) => (p.title ? `PABLO-${p.title}` : "PABLO"),
    downloadBg: "bg-orange-400",
    buttonStyle: "text-white bg-gradient-to-b from-red-500 to-orange-800",
  },
});

/** Seven rows of the title; the last one is pushed down a row. */
function drawTitleText(ctx: Ctx2d, content: string) {
  for (let i = 1; i < 8; i++) {
    drawPabloText(ctx, content, 100, 70 * (i === 7 ? i + 1 : i));
  }
}

/** First three words on the left, the rest in a second column. */
function drawPabloText(ctx: Ctx2d, text: string, x: number, y: number) {
  const words = text.split(" ");
  const first = words.slice(0, 3).join(" ");
  const second = words.slice(3).join(" ");

  ctx.save();
  ctx.font = "bold 60px Helvetica";
  let secondX = first.length * 54;
  if (text.length > 17) {
    ctx.font = `bold ${1200 / text.length}px Helvetica`;
    secondX = ((first.length * 1200) / text.length) * 0.8;
  }
  ctx.fillText(first, x, y);
  if (second) ctx.fillText(second, secondX, y);
  ctx.restore();
}

/** Two columns of ten rows. */
function drawBelowText(ctx: Ctx2d, content: string) {
  ctx.save();
  ctx.font = "bold 30px Helvetica";
  ctx.textAlign = "center";
  for (const x of [250, 750]) {
    for (let i = 0; i < 10; i++) ctx.fillText(content, x, 590 + i * 40, 1000);
  }
  ctx.restore();
}
