import React, { useId, useRef, useState } from "react";
import { FiCrop, FiRotateCcw } from "react-icons/fi";
import { frameGesture } from "../../public/frame";
import type { PhotoFrame } from "../../src/cover";

type Input = React.PointerEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>;

export function useFrameInput(
  value: Omit<PhotoFrame, "angle">,
  update: (patch: Partial<PhotoFrame>, group: string) => void,
  {
    disabled,
    onDraft,
    ...options
  }: {
    disabled?: boolean;
    onDraft?: (draft: boolean) => void;
    size?: number;
    scale?: number;
    tilt?: number;
    bound?: number;
    min?: number;
    max?: number;
  } = {},
) {
  const [gesture] = useState(frameGesture);
  const group = useRef("");
  function read(e: Input) {
    if (disabled) return;
    if (e.type === "pointerdown") group.current = "drag" + Date.now();
    const patch = gesture.read(e, value, options);
    if (!patch) return;
    if (e.type === "pointermove") onDraft?.(true);
    update(patch, e.type === "keydown" ? "keys" : group.current);
  }
  return {
    onPointerDown: read,
    onPointerMove: read,
    onKeyDown: read,
    onLostPointerCapture(e: React.PointerEvent<HTMLElement>) {
      if (!gesture.end(e.pointerId)) onDraft?.(false);
    },
  };
}

type Props = {
  children: React.ReactNode;
  open: boolean;
  toggle: (open: boolean) => void;
  value: Pick<PhotoFrame, "angle" | "zoom">;
  change: (patch: Partial<PhotoFrame>, key: string) => void;
  recenter: () => void;
  draft?: (active: boolean) => void;
  disabled?: boolean;
  label?: string;
};

export default function FramePanel({
  children,
  open,
  toggle,
  value,
  change,
  recenter,
  draft,
  disabled,
  label,
}: Props) {
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  function slider(
    key: "zoom" | "angle",
    name: string,
    min: number,
    max: number,
    unit: string,
  ) {
    return (
      <label className="frame-slider">
        <span>
          {name}
          <output>
            {value[key]}
            {unit}
          </output>
        </span>
        <input
          type="range"
          aria-label={name}
          min={min}
          max={max}
          value={value[key]}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            draft?.(true);
          }}
          onLostPointerCapture={() => draft?.(false)}
          onChange={(e) => change({ [key]: +e.target.value }, key)}
        />
      </label>
    );
  }
  return (
    <div
      className="photo-controls"
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          toggle(false);
          button.current?.focus();
        }
      }}
    >
      <div className="photo-row">
        {children}
        <button
          type="button"
          ref={button}
          disabled={disabled}
          className="frame-key"
          aria-label={label ? "Frame " + label : undefined}
          aria-expanded={open}
          aria-controls={id}
          onClick={() => toggle(!open)}
        >
          <FiCrop /> Frame <span className="frame-switch" aria-hidden="true" />
        </button>
      </div>
      <div id={id} className="frame-tray" aria-hidden={!open}>
        <div>
          <fieldset disabled={!open || disabled} aria-label="Frame photo">
            {slider("zoom", "Zoom", 25, 290, "%")}
            {slider("angle", "Rotation", -180, 180, "°")}
            <button type="button" onClick={recenter}>
              <FiRotateCcw /> Recenter photo
            </button>
          </fieldset>
        </div>
      </div>
    </div>
  );
}
