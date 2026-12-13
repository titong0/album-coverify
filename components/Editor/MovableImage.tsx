import React, { useEffect, useState } from "react";
import { scaleToFit } from "../../src/cover/geometry";
import type { ImageParam, PhotoFrame } from "../../src/cover";
import { placement } from "../../public/frame";
import { useFrameInput } from "./FramePanel";
import s from "./Studio.module.css";

type Props = {
  label: string;
  image: ImageParam;
  box: { x?: number; y?: number; width: number; height: number };
  size: number;
  disabled: boolean;
  focused: boolean;
  onMove: (patch: Partial<PhotoFrame>) => void;
};

// Wolf uses fixed windows. Pablo's handles travel with each floating print.
export default function MovableImage({
  label,
  image,
  box,
  size,
  disabled,
  focused,
  onMove,
}: Props) {
  const frame = image.frame ?? placement;

  const pct = (v: number) => (v / size) * 100 + "%";
  const floating = box.x === undefined;
  const [natural, setNatural] = useState<{ width: number; height: number }>();
  useEffect(() => {
    if (!floating) return;
    const photo = new Image();
    photo.onload = () =>
      setNatural({ width: photo.naturalWidth, height: photo.naturalHeight });
    photo.src = image.src;
    return () => {
      photo.onload = null;
    };
  }, [floating, image.src]);
  const dims =
    natural && floating
      ? scaleToFit(
          {
            width: natural.width * (image.crop?.width ?? 1),
            height: natural.height * (image.crop?.height ?? 1),
          },
          box,
        )
      : box;
  function move(patch: Partial<PhotoFrame>) {
    if (!floating || patch.dx === undefined || patch.dy === undefined)
      return onMove(patch);
    // Leave the center within reach, including after rotation or pinching.
    const x = (image.x ?? 0) + dims.width / 2;
    const y = (image.y ?? 0) + dims.height / 2;
    onMove({
      dx: Math.round(Math.max(-x, Math.min(size - x, patch.dx))),
      dy: Math.round(Math.max(-y, Math.min(size - y, patch.dy))),
    });
  }
  const gesture = useFrameInput(frame, move, { size, disabled });
  return (
    <button
      className={s.handle}
      type="button"
      disabled={disabled}
      aria-label={`Move ${label} with drag or arrow keys`}
      // With Frame open, two fingers can start anywhere on the cover.
      style={
        focused
          ? { inset: 0, width: "100%", height: "100%" }
          : {
              left: pct(box.x ?? (image.x ?? 0) + frame.dx),
              top: pct(box.y ?? (image.y ?? 0) + frame.dy),
              width: pct(dims.width),
              height: pct(dims.height),
              transform: floating
                ? `rotate(${frame.angle}deg) scale(${frame.zoom / 100})`
                : undefined,
            }
      }
      {...gesture}
    />
  );
}
