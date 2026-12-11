import { defineCover, ImageParam } from "../cover";

export default defineCover({
  slug: "soc",
  title: "Straight Outta Compton",
  author: "N.W.A.",
  example: "SOC.png",
  size: 1000,
  fonts: { Mistral: "Mistral.ttf" },
  defaults: {
    groupName: "N.W.A",
    albumName: "STRAIGHT OUTTA COMPTON",
    image: { src: "/defaults/SOC_DEFAULT.png" } as ImageParam,
  },
  async draw(d, p) {
    // The background is a frame with a transparent window: photo goes first.
    await d.drawFixedImage(p.image.src, { x: 0, y: 150 }, { width: 1000, height: 700 });
    await d.imgBg("/assets/SOC_BG.png");

    const albumSize = p.albumName.length > 12 ? 1300 / p.albumName.length : 95;
    d.drawText(p.albumName, { x: 500, y: 930 }, {
      font: `${albumSize}px Mistral`,
      fillStyle: "white",
      textAlign: "center",
    });

    const groupSize = p.groupName.length > 12 ? 2000 / p.groupName.length : 190;
    const group = { font: `${groupSize}px Mistral`, textAlign: "center", maxWidth: 800 } as const;
    d.drawText(p.groupName, { x: 505, y: 205 }, { ...group, fillStyle: "black" });
    d.drawText(p.groupName, { x: 500, y: 200 }, { ...group, fillStyle: "#f1373d" });
  },
  controls: [
    { type: "text", key: "groupName", label: "Group name", className: "bg-white" },
    { type: "text", key: "albumName", label: "Album name (bottom text)", className: "bg-white" },
    { type: "image", key: "image", aspect: 1000 / 700 },
  ],
  ui: {
    fileName: (p) => (p.albumName ? `SOC-${p.albumName}` : "SOC"),
    downloadBg: "bg-black",
    buttonStyle: "text-white bg-gradient-to-b from-red-500 to-red-900",
  },
});
