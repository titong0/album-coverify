import { Dimensions, ImageOptions, Point } from "./types";

/** Translate an anchor point into the top-left corner of a box. Pure. */
export function anchorToTopLeft(
  point: Point,
  { width, height }: Dimensions,
  { justify = "left", align = "top" }: ImageOptions = {}
): Point {
  const x =
    justify === "center" ? point.x - width / 2 : justify === "right" ? point.x - width : point.x;
  const y =
    align === "center" ? point.y - height / 2 : align === "bottom" ? point.y - height : point.y;
  return { x, y };
}

/**
 * Scale (natural) dimensions so the longest side matches the intended box side,
 * keeping the aspect ratio. Landscape images match the width, others the height.
 */
export function scaleToFit(natural: Dimensions, intended: Dimensions): Dimensions {
  const multiplier =
    natural.width > natural.height
      ? intended.width / natural.width
      : intended.height / natural.height;
  return { width: natural.width * multiplier, height: natural.height * multiplier };
}
