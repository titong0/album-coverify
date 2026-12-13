import { Drawer } from "./Drawer";
import { ImageParam } from "./types";

/**
 * Editor-only state that may affect the preview but is not part of the cover
 * itself (e.g. which GKMC rectangle is selected).
 */
export type RenderEnv = { selected?: string };

/** Declarative description of an editor control bound to `params[key]`. */
export type Control<P> =
  | {
      type: "text";
      key: KeysOfType<P, string>;
      label: string;
      maxLength?: number;
      className?: string;
    }
  | { type: "color"; key: KeysOfType<P, string>; label: string }
  | { type: "checkbox"; key: KeysOfType<P, boolean>; label: string; className?: string }
  | {
      type: "range";
      key: KeysOfType<P, number>;
      label: string;
      min: number;
      max: number;
      step?: number;
      /** How to show the value next to the label. Default: the raw value. */
      format?: (value: number) => string;
      className?: string;
    }
  | {
      type: "image";
      key: KeysOfType<P, ImageParam>;
      label?: string;
      /** Hit area for covers with two independent photos. */
      dragBox?: { x?: number; y?: number; width: number; height: number };
    }
  | {
      type: "rects";
      key: KeysOfType<P, Rect[]>;
      label: string;
      /** Rect size in canvas px. */
      width: number;
      height: number;
      /** Point of the rect that lands where the canvas is clicked. */
      anchor: { x: number; y: number };
      /** Where a new rect appears. */
      initial: { x: number; y: number };
    };

export type Rect = { id: string; x: number; y: number };

type KeysOfType<T, V> = { [K in keyof T]-?: T[K] extends V ? K : never }[keyof T] & string;

export type Studio = {
  hint: string;
  looks: {label:string; values:Record<string,string|number|boolean>}[];
  layer?: {label:string; x:string; y:string};
  accent: string;
};

export interface CoverDefinition<P extends Record<string, unknown> = any> {
  /** URL segment: /editors/<slug>. */
  slug: string;
  title: string;
  author: string;
  /** Thumbnail in public/examples. */
  example: string;
  /** Canvas size in px (square). */
  size: number;
  /** Fonts to load before drawing: family → file in public/fonts. */
  fonts?: Record<string, string>;
  defaults: P;
  draw(drawer: Drawer, params: P, env: RenderEnv): Promise<void> | void;
  /** Editor UI. Ignored by headless rendering. */
  controls: Control<P>[];
  ui: {
    studio?: Studio;
    /** Show the "needs a transparent background" notice. */
    needsTransparentBg?: boolean;
    /** Page heading, if different from `title`. */
    heading?: string;
    /** Downloaded file name without extension. */
    fileName: (params: P) => string;
    downloadBg: string;
    buttonStyle: string;
    /** Hint to the browser that the draw reads pixels back (getImageData). */
    willReadFrequently?: boolean;
  };
}

/** Identity helper that keeps the params type inferred. */
export function defineCover<P extends Record<string, unknown>>(cover: CoverDefinition<P>) {
  return cover;
}
