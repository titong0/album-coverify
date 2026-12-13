import { defineCover } from "../cover";
import {
  layout,
  photo,
  upload,
  placement,
  portrait,
  layer,
  rad,
} from "./photo";

export default defineCover({
  ...layout("cmiygl", "Call Me If You Get Lost", "Tyler, the Creator", {
    accent: "#b5dfbf",
    hint: "Drag the stamp anywhere on your license.",
    layer: { label: "Stamp", x: "stampX", y: "stampY" },
    looks: [
      {
        label: "Passport",
        values: { ink: "#b53c56", paper: "#b3dab0", tilt: 0, large: true },
      },
      {
        label: "Air mail",
        values: { ink: "#265d84", paper: "#e6bb8e", tilt: -5, large: true },
      },
      {
        label: "Transit",
        values: { ink: "#70234d", paper: "#88b6de", tilt: 4, large: true },
      },
    ],
  }),
  example: "CMIYGL.png",
  fonts: {
    Typewriter: "CourierPrime/CourierPrime-Regular.ttf",
    TypeBold: "CourierPrime/CourierPrime-Bold.ttf",
    Hand: "Mistral.ttf",
    Sign: "Slash-Signature.ttf",
  },
  defaults: {
    ...placement,
    stampX: 0,
    stampY: 0,
    stampAngle: -11,
    image: photo("CMIYGL_DEFAULT"),
    name: "Tyler Baudelaire",
    signature: "Tyler",
    place: "Hawthorne, CA",
    birth: "03/06/91",
    date: "06/25/2021",
    serial: "TTC6252021",
    stamp: "CALL ME IF / YOU GET LOST",
    ink: "#b53c56",
    paper: "#b3dab0",
    tilt: 0,
    large: true,
  },
  controls: [
    upload,
    { type: "text", key: "name", label: "Issued to", maxLength: 26 },
    { type: "text", key: "place", label: "Place of issue", maxLength: 26 },
    { type: "text", key: "birth", label: "Birth date", maxLength: 14 },
    {
      type: "text",
      key: "stamp",
      label: "Stamp · use / for a new line",
      maxLength: 38,
    },
  ],
  async draw(d, p) {
    const card = layer(d);
    await card.imgBg("/assets/CMIYGL_BG.png");
    const c = card.ctx;
    // Rebuild the complete printed field on sampled stock, including dotted lines.
    // The original outer card, stars, irregular corners and paper grain stay intact.
    const stock = c.getImageData(220, 329, 400, 16),
      patch = c.createImageData(292, 342);
    for (let y = 0; y < 342; y++)
      for (let x = 0; x < 292; x++) {
        const from = 4 * (((x + y * 43) % 400) + (y % 16) * 400);
        const i = 4 * (x + y * 292);
        for (let k = 0; k < 3; k++)
          patch.data[i + k] = Math.max(166, stock.data[from + k]);
        patch.data[i + 3] = 255;
      }
    c.putImageData(patch, 492, 339);
    c.save();
    c.beginPath();
    c.roundRect(171, 298, 660, 411, 36);
    c.clip();
    c.globalCompositeOperation = "color";
    c.globalAlpha = 0.75;
    card.colorBg(p.paper);
    c.restore();
    c.save();
    c.beginPath();
    c.rect(215, 374, 270, 264);
    c.clip();
    const { cut } = await portrait(d, p, {
      x: 350,
      y: 470,
      span: 46,
      bottom: 639,
      level: true,
    });
    const snap = cut.ctx.getImageData(215, 374, 270, 264);
    for (let i = 0; i < snap.data.length; i += 4) {
      const v =
        1 -
        ((((i / 4) % 270) - 135) ** 2 + (Math.floor(i / 1080) - 132) ** 2) *
          0.000004;
      for (let k = 0; k < 3; k++)
        snap.data[i + k] = snap.data[i + k] * v * 0.84 + 29 - k * 5;
    }
    cut.ctx.putImageData(snap, 215, 374);
    c.globalCompositeOperation = "multiply";
    c.globalAlpha = 0.96;
    c.drawImage(cut.ctx.canvas, 0, 0);
    c.restore();
    c.fillStyle = "#20261c";
    c.textAlign = "center";
    c.font = "14px TypeBold";
    c.fillText("PERMANENT LICENSE OF TRAVEL", 638, 354);
    c.font = "18px TypeBold";
    c.fillText("NO. " + p.serial.toUpperCase(), 638, 377, 245);
    const fields = [
      ["Issued to", p.name],
      ["Date of birth", p.birth],
      ["Place of issue", p.place],
      ["Date of issue", p.date],
    ];
    fields.forEach(([label, value], i) => {
      const y = 402 + i * 26;
      c.textAlign = "left";
      c.font = "12px Typewriter";
      c.fillText(label, 501, y, 88);
      c.font = "12px Typewriter";
      c.fillText("........................", 595, y, 172);
      c.textAlign = "center";
      c.font = "25px Hand";
      c.fillText(value, 678, y - 3, 173);
    });
    c.font = "12px TypeBold";
    c.fillText("LICENSE OF TRAVEL", 638, 506);
    c.font = "12px Typewriter";
    [
      "This is to certify that the person named and",
      "described above is permitted to travel and",
      "explore freely unless detained by law.",
    ].forEach((s, i) => c.fillText(s, 638, 523 + i * 13, 269));
    c.font = "12px TypeBold";
    c.fillText("IMPORTANT", 638, 575);
    c.font = "12px Typewriter";
    [
      "The holder of this license wrote, composed",
      "and arranged all songs within the attached",
      "record, unless stated otherwise.",
    ].forEach((s, i) => c.fillText(s, 638, 593 + i * 13, 268));
    c.fillText(".........................................", 638, 661, 267);
    c.font = "10px Typewriter";
    c.fillText("Signature of authorized traveler", 663, 672);
    c.save();
    c.translate(641, 651);
    c.rotate(-0.055);
    c.font = "48px Sign";
    c.fillText(p.signature, 0, 0, 205);
    c.restore();
    if (p.stamp.trim()) {
      c.save();
      c.beginPath();
      c.roundRect(168, 298, 666, 411, 36);
      c.clip();
      c.translate(636 + p.stampX, 564 + p.stampY);
      c.rotate(rad(p.stampAngle));
      c.globalCompositeOperation = "multiply";
      c.globalAlpha = 0.52;
      c.fillStyle = c.strokeStyle = p.ink;
      c.lineWidth = 4;
      c.beginPath();
      c.ellipse(0, 0, 133, 40, 0, 0, Math.PI * 2);
      c.stroke();
      const lines = p.stamp.toUpperCase().split(/[/\n]/, 2);
      c.font = "900 30px Helvetica, sans-serif";
      lines.forEach((s, i) =>
        c.fillText(s.trim(), 0, lines.length === 1 ? 10 : -2 + i * 27, 224),
      );
      c.restore();
    }
    d.colorBg("#fdfcf9");
    const out = d.ctx;
    out.translate(500, 500);
    out.rotate(rad(p.tilt));
    const k = p.large ? 1.22 : 1;
    out.scale(k, k);
    out.shadowBlur = 12;
    out.shadowColor = "#38271228";
    out.shadowOffsetY = 6;
    out.beginPath();
    out.roundRect(-367, -236, 734, 472, 26);
    out.fillStyle = "#faf5e6";
    out.fill();
    out.clip();
    out.shadowColor = "transparent";
    out.drawImage(c.canvas, 126, 263, 747, 486, -374, -243, 747, 486);
  },
});
