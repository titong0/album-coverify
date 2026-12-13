import { cropSource } from "./crop";
import { anchorToTopLeft, scaleToFit } from "./geometry";
import { fontSizeOf, wrapText } from "./text";
import {
  CanvasFilter,
  CanvColor,
  Ctx2d,
  Dimensions,
  ImageOptions,
  ImageParam,
  LoadedImage,
  Platform,
  Point,
  TextOptions,
} from "./types";

/**
 * Thin, stateless-ish helper over a 2D context. Every method leaves the context
 * as it found it (save/restore), except the explicit filter helpers.
 */
export class Drawer {
  constructor(
    readonly ctx: Ctx2d,
    readonly platform: Platform,
  ) {}

  get width() {
    return this.ctx.canvas.width;
  }
  get height() {
    return this.ctx.canvas.height;
  }

  colorBg(color: CanvColor) {
    this.drawRect(
      { x: 0, y: 0 },
      { width: this.width, height: this.height },
      color,
    );
  }

  async imgBg(src: string) {
    const img = await this.platform.loadImage(src);
    this.ctx.drawImage(img, 0, 0, this.width, this.height);
  }

  drawRect({ x, y }: Point, { width, height }: Dimensions, color: CanvColor) {
    this.ctx.save();
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y, width, height);
    this.ctx.restore();
  }

  drawText(text: string, at: Point, options: TextOptions = {}) {
    const { maxCharsPerLine, lineHeight, maxWidth, ...ctxOptions } = options;
    this.ctx.save();
    Object.assign(this.ctx, ctxOptions);
    if (this.platform.mapFont)
      this.ctx.font = this.platform.mapFont(this.ctx.font);
    const lines = maxCharsPerLine ? wrapText(text, maxCharsPerLine) : [text];
    const step = lineHeight ?? fontSizeOf(this.ctx.font) * 1.2;
    lines.forEach((line, i) => {
      if (maxWidth === undefined)
        this.ctx.fillText(line, at.x, at.y + i * step);
      else this.ctx.fillText(line, at.x, at.y + i * step, maxWidth);
    });
    this.ctx.restore();
  }

  /** Position an image inside its printed window. Uploads fill the window
   * without distortion. Built-in artwork keeps its original template fit. */
  async drawFixedImage(
    source: string | ImageParam,
    at: Point,
    box: Dimensions,
    options?: ImageOptions,
  ) {
    const image = typeof source === "string" ? { src: source } : source;
    const img = cropSource(
      this.platform,
      await this.platform.loadImage(image.src),
      image.crop,
    );
    const pos = anchorToTopLeft(at, box, options);
    const scale = Math.max(box.width / img.width, box.height / img.height);
    const dims =
      image.fit === "cover" || image.crop
        ? { width: img.width * scale, height: img.height * scale }
        : box;
    this.drawFramed(img, image.frame, pos, box, dims, true);
  }

  private drawFramed(
    img: LoadedImage,
    frame: ImageParam["frame"],
    pos: Point,
    box: Dimensions,
    dims: Dimensions,
    clip: boolean,
  ) {
    const c = this.ctx;
    const neutral =
      !frame ||
      (frame.dx === 0 &&
        frame.dy === 0 &&
        frame.angle === 0 &&
        frame.zoom === 100);
    if (neutral && dims === box) {
      c.drawImage(img, pos.x, pos.y, box.width, box.height);
      return;
    }
    c.save();
    if (clip) {
      c.beginPath();
      c.rect(pos.x, pos.y, box.width, box.height);
      c.clip();
    }
    c.translate(
      pos.x + box.width / 2 + (frame?.dx ?? 0),
      pos.y + box.height / 2 + (frame?.dy ?? 0),
    );
    if (frame) {
      c.rotate((frame.angle * Math.PI) / 180);
      c.scale(frame.zoom / 100, frame.zoom / 100);
    }
    c.drawImage(
      img,
      -dims.width / 2,
      -dims.height / 2,
      dims.width,
      dims.height,
    );
    c.restore();
  }

  /**
   * Draw a user image that keeps its aspect ratio, scaled by `image.size`
   * relative to `baseBox`, positioned at (image.x, image.y).
   */
  async drawScalableImage(
    image: ImageParam,
    baseBox: Dimensions,
    options?: ImageOptions,
  ) {
    const img = cropSource(
      this.platform,
      await this.platform.loadImage(image.src),
      image.crop,
    );
    const size = image.size ?? 1;
    const dims = scaleToFit(
      { width: img.width, height: img.height },
      { width: baseBox.width * size, height: baseBox.height * size },
    );
    const { x, y } = anchorToTopLeft(
      { x: image.x ?? 0, y: image.y ?? 0 },
      dims,
      options,
    );
    this.drawFramed(img, image.frame, { x, y }, dims, dims, false);
  }

  /** Escape hatch for effects the helpers don't cover. */
  async customDraw(
    fn: (ctx: Ctx2d, drawer: Drawer) => Promise<unknown> | unknown,
  ) {
    await fn(this.ctx, this);
  }

  /** Run `fn` with CSS filters applied, then restore the previous filter. */
  async withFilters(
    filters: Partial<Record<CanvasFilter, number | string>>,
    fn: () => Promise<unknown> | unknown,
  ) {
    const previous = this.ctx.filter;
    this.ctx.filter = Object.entries(filters)
      .map(([name, value]) => `${name}(${value})`)
      .join(" ");
    try {
      await fn();
    } finally {
      this.ctx.filter = previous;
    }
  }

  loadFont(family: string, file: string) {
    return this.platform.loadFont(family, file);
  }

  clear() {
    this.ctx.clearRect(0, 0, this.width, this.height);
  }
}
