import { anchorToTopLeft, scaleToFit } from "./geometry";
import { fontSizeOf, wrapText } from "./text";
import {
  CanvasFilter,
  CanvColor,
  Ctx2d,
  Dimensions,
  ImageOptions,
  ImageParam,
  Platform,
  Point,
  TextOptions,
} from "./types";

/**
 * Thin, stateless-ish helper over a 2D context. Every method leaves the context
 * as it found it (save/restore), except the explicit filter helpers.
 */
export class Drawer {
  constructor(readonly ctx: Ctx2d, readonly platform: Platform) {}

  get width() {
    return this.ctx.canvas.width;
  }
  get height() {
    return this.ctx.canvas.height;
  }

  colorBg(color: CanvColor) {
    this.drawRect({ x: 0, y: 0 }, { width: this.width, height: this.height }, color);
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
    if (this.platform.mapFont) this.ctx.font = this.platform.mapFont(this.ctx.font);
    const lines = maxCharsPerLine ? wrapText(text, maxCharsPerLine) : [text];
    const step = lineHeight ?? fontSizeOf(this.ctx.font) * 1.2;
    lines.forEach((line, i) => {
      if (maxWidth === undefined) this.ctx.fillText(line, at.x, at.y + i * step);
      else this.ctx.fillText(line, at.x, at.y + i * step, maxWidth);
    });
    this.ctx.restore();
  }

  /** Draw an image stretched into a fixed box. */
  async drawFixedImage(src: string, at: Point, box: Dimensions, options?: ImageOptions) {
    const img = await this.platform.loadImage(src);
    const { x, y } = anchorToTopLeft(at, box, options);
    this.ctx.drawImage(img, x, y, box.width, box.height);
  }

  /**
   * Draw a user image that keeps its aspect ratio, scaled by `image.size`
   * relative to `baseBox`, positioned at (image.x, image.y).
   */
  async drawScalableImage(image: ImageParam, baseBox: Dimensions, options?: ImageOptions) {
    const img = await this.platform.loadImage(image.src);
    const size = image.size ?? 1;
    const dims = scaleToFit(
      { width: img.width, height: img.height },
      { width: baseBox.width * size, height: baseBox.height * size }
    );
    const { x, y } = anchorToTopLeft({ x: image.x ?? 0, y: image.y ?? 0 }, dims, options);
    this.ctx.drawImage(img, x, y, dims.width, dims.height);
  }

  /** Escape hatch for effects the helpers don't cover. */
  async customDraw(fn: (ctx: Ctx2d, drawer: Drawer) => Promise<unknown> | unknown) {
    await fn(this.ctx, this);
  }

  /** Run `fn` with CSS filters applied, then restore the previous filter. */
  async withFilters(filters: Partial<Record<CanvasFilter, number | string>>, fn: () => Promise<unknown> | unknown) {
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
