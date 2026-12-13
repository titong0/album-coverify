import React, { useEffect, useRef, useState } from "react";
import { ImageParam } from "../../src/cover";
import { encode } from "./portrait";
import s from "./Studio.module.css";

export default function MaskEditor({
  image,
  onApply,
  onCancel,
}: {
  image: ImageParam;
  onApply: (mask: Blob) => void;
  onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    overlay = useRef<HTMLCanvasElement>(null);
  const matte = useRef<HTMLCanvasElement>(),
    undo = useRef<ImageData[]>([]);
  const [restore, setRestore] = useState(false),
    [size, setSize] = useState(34),
    [count, setCount] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const last = useRef<[number, number]>();
  function refresh() {
    const c = overlay.current!.getContext("2d")!;
    c.globalCompositeOperation = "source-over";
    c.fillStyle = "#fa2749";
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    c.globalCompositeOperation = "destination-out";
    c.drawImage(matte.current!, 0, 0);
    setCount(undo.current.length);
  }
  const src = image.src;
  const mask = image.portrait?.mask;
  useEffect(() => {
    setReady(false);
    setError("");
    undo.current = [];
    setCount(0);
    last.current = undefined;
    const modal = dialog.current!;
    modal.showModal();
    let alive = true;
    async function load() {
      const img = new Image();
      img.src = src;
      await img.decode();
      const m = document.createElement("canvas");
      m.width = img.naturalWidth;
      m.height = img.naturalHeight;
      const c = m.getContext("2d")!;
      if (mask) {
        const original = new Image();
        original.src = mask;
        await original.decode();
        c.drawImage(original, 0, 0, m.width, m.height);
      } else c.fillRect(0, 0, m.width, m.height);
      if (!alive) return;
      matte.current = m;
      overlay.current!.width = m.width;
      overlay.current!.height = m.height;
      refresh();
      setReady(true);
    }
    void load().catch(() => {
      if (alive) setError("Couldn’t open the cutout. Close and try again.");
    });
    return () => {
      alive = false;
      modal.close();
    };
  }, [src, mask]);
  function paint(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!ready || saving || !e.isPrimary) return;
    const canvas = e.currentTarget,
      rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width,
      c = matte.current!.getContext("2d")!;
    const x = (e.clientX - rect.left) * scale,
      y = (e.clientY - rect.top) * scale;
    if (e.type === "pointerdown") {
      canvas.setPointerCapture(e.pointerId);
      undo.current.push(c.getImageData(0, 0, canvas.width, canvas.height));
      if (undo.current.length > 5) undo.current.shift();
    } else if (!canvas.hasPointerCapture(e.pointerId)) return;
    c.globalCompositeOperation = restore ? "source-over" : "destination-out";
    c.lineCap = "round";
    c.lineWidth = size * scale;
    c.beginPath();
    c.moveTo(...(last.current ?? ([x, y] as [number, number])));
    c.lineTo(x + 0.01, y);
    c.stroke();
    last.current = [x, y];
    refresh();
  }
  return (
    <dialog
      ref={dialog}
      onCancel={(event) => (saving ? event.preventDefault() : onCancel())}
      className={s.mask}
    >
      <h2>Refine cutout</h2>
      {error && <p role="alert">{error}</p>}
      <p>Paint to hide or bring back details. Red areas stay hidden.</p>
      <div className={s.pad}>
        <img src={image.src} alt="Your photo" />
        <canvas
          ref={overlay}
          onPointerDown={paint}
          onPointerMove={paint}
          onLostPointerCapture={() => {
            last.current = undefined;
          }}
        />
      </div>
      <div className={s.row}>
        <button aria-pressed={!restore} onClick={() => setRestore(false)}>
          Erase
        </button>
        <button aria-pressed={restore} onClick={() => setRestore(true)}>
          Restore
        </button>
        <button
          disabled={saving || !count}
          onClick={() => {
            matte
              .current!.getContext("2d")!
              .putImageData(undo.current.pop()!, 0, 0);
            refresh();
          }}
        >
          Undo
        </button>
      </div>
      <label className={s.slider}>
        Brush size
        <input
          type="range"
          min="5"
          max="120"
          value={size}
          onChange={(e) => setSize(+e.target.value)}
        />
      </label>
      <div className={s.row}>
        <button disabled={saving} onClick={onCancel}>
          Cancel
        </button>
        <button
          className={s.main}
          disabled={!ready || saving}
          onClick={async () => {
            setSaving(true);
            try {
              const blob = await encode(matte.current!);
              if (dialog.current?.open) onApply(blob);
            } catch {
              setSaving(false);
              setError("Couldn’t save the cutout. Try again.");
            }
          }}
        >
          Apply cutout
        </button>
      </div>
    </dialog>
  );
}
