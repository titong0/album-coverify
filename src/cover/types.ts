/**
 * Core types of the cover renderer. Nothing here depends on React or on the DOM
 * at runtime: the same code renders in the browser and in Node (tests, CLI).
 */

/** The 2D context API we rely on. Browser and @napi-rs/canvas both satisfy it. */
export type Ctx2d = CanvasRenderingContext2D;
export type CanvColor = string | CanvasGradient | CanvasPattern;

/** Anything `ctx.drawImage` accepts and that knows its natural size. */
export type LoadedImage = CanvasImageSource & { width: number; height: number };

export interface CanvasLike {
  width: number;
  height: number;
  getContext(type: "2d", options?: { willReadFrequently?: boolean }): Ctx2d | null;
}

/**
 * Environment-specific services. `src` strings are site paths ("/assets/X.png"),
 * blob:/data: URLs in the browser, or file paths / data URLs in Node.
 */
export interface Platform {
  /** Low-cost preview while adjusting a control. Never used for export. */
  draft?: boolean;
  loadImage(src: string): Promise<LoadedImage>;
  /** Make `family` usable in `ctx.font`. `file` lives in public/fonts. */
  loadFont(family: string, file: string): Promise<void>;
  createCanvas(width: number, height: number): CanvasLike;
  /** Optional rewrite of `ctx.font` strings (e.g. generic families Node can't resolve). */
  mapFont?(font: string): string;
}

export type Point = { x: number; y: number };
export type Dimensions = { width: number; height: number };

export type ImageOptions = {
  /** Vertical anchor of the given point. Default: top. */
  align?: "top" | "center" | "bottom";
  /** Horizontal anchor of the given point. Default: left. */
  justify?: "left" | "center" | "right";
};

export type TextOptions = {
  fillStyle?: CanvColor;
  font?: string;
  maxWidth?: number;
  textAlign?: CanvasTextAlign;
  /** Wrap into lines of at most this many characters (breaks on spaces). */
  maxCharsPerLine?: number;
  /** Line height for wrapped text, in px. Default: 1.2 × the font size. */
  lineHeight?: number;
};

export type CanvasFilter =
  | "blur"
  | "contrast"
  | "brightness"
  | "grayscale"
  | "invert"
  | "opacity"
  | "saturate"
  | "sepia";

/** Optional measurements in the source photo, before framing. */
export type PortraitData = {
  /** Source pixels. Red holds clothing likelihood, alpha holds the silhouette. */
  mask?: string;
  face?: { x: number; y: number; span: number; roll: number; yaw: number };
  box?: { x: number; y: number; w: number; h: number };
};

export type PhotoFrame = { dx: number; dy: number; zoom: number; angle: number };

/** Fractions of the original photo, independent of framing and segmentation. */
export type Crop = Point & Dimensions;

export type ImageParam = {
  crop?: Crop;
  frame?: PhotoFrame;
  /** Preserve an upload's proportions inside a fixed photo window. */
  fit?: "cover";
  portrait?: PortraitData;
  src: string;
  /** Scale factor relative to the cover's base size for this slot. */
  size?: number;
  x?: number;
  y?: number;
  opacity?: number;
};
