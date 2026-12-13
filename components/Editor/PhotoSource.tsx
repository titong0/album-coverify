import React, { useEffect, useRef, useState } from "react";
import { FiScissors, FiUpload } from "react-icons/fi";
import { analyze, decode, encode } from "./portrait";
import { retirePhotoUrl } from "../../src/cover/platform/photoUrls";
import MaskEditor from "./MaskEditor";
import FramePanel from "./FramePanel";
import { placement } from "../../public/frame";
import type { PhotoFrame } from "../../src/cover";
import s from "./Studio.module.css";

type Props = {
  name: string;
  label?: string;
  initial: string;
  frame: PhotoFrame;
  open: boolean;
  toggle: (open: boolean) => void;
  update: (patch: Partial<PhotoFrame>) => void;
  automatic: boolean;
  onChange: (src: string, fresh?: boolean) => void;
  onBusy: (name: string, busy: boolean) => void;
};

type Photo = { source: string; mask?: string; cut?: string };

// Framing happens in the renderer, so the source and matte always stay aligned.
export default function PhotoSource({
  name,
  label,
  initial,
  frame,
  open,
  toggle,
  update,
  automatic,
  onChange,
  onBusy,
}: Props) {
  const [photo, setPhoto] = useState<Photo>({
    source: initial,
  });
  const [remove, setRemove] = useState(automatic);
  const [refine, setRefine] = useState(false);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const worker = useRef<Worker>();
  const urls = useRef(new Set<string>());
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      worker.current?.terminate();
      urls.current.forEach((url) => retirePhotoUrl(url));
    };
  }, []);

  function url(blob: Blob) {
    const result = URL.createObjectURL(blob);
    urls.current.add(result);
    return result;
  }

  async function process(source: File | string, cut: boolean, manual?: Blob) {
    setBusy(true);
    onBusy(name, true);
    setStatus("Reading photo…");
    setRefine(false);
    try {
      const fresh = typeof source !== "string";
      const canvas = await decode(
        fresh ? source : await (await fetch(source)).blob(),
      );
      if (!alive.current) return;
      const src =
        fresh || source === initial ? url(await encode(canvas)) : source;
      const next: Photo = {
        source: src,
      };
      setStatus("");
      if (cut) {
        try {
          setStatus("Removing background…");
          let mask = manual;
          if (!mask) {
            worker.current ??= new Worker("/studio/portrait.js");
            mask = (
              await analyze(worker.current, await createImageBitmap(canvas))
            ).mask;
          }
          if (!mask) throw new Error("Missing mask");
          const bitmap = await createImageBitmap(mask);
          const ctx = canvas.getContext("2d")!;
          ctx.globalCompositeOperation = "destination-in";
          ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          bitmap.close();
          const clipped = await encode(canvas);
          if (!alive.current) return;
          next.mask = url(mask);
          next.cut = url(clipped);
          setStatus("");
        } catch {
          worker.current?.terminate();
          worker.current = undefined;
          setStatus(
            "Couldn't isolate the subject. Use Refine cutout to do it by hand.",
          );
        }
      }
      if (!alive.current) return;
      setPhoto(next);
      setRemove(cut);
      onChange(next.cut ?? src, fresh);
      urls.current.forEach((old) => {
        if (!Object.values(next).includes(old)) {
          retirePhotoUrl(old);
          urls.current.delete(old);
        }
      });
    } catch {
      setStatus("Couldn't read the photo. Try a JPG or PNG.");
    } finally {
      if (alive.current) {
        setBusy(false);
        onBusy(name, false);
      }
    }
  }

  return (
    <div className={s.imageInput}>
      <FramePanel
        label={label}
        value={frame}
        open={open}
        toggle={toggle}
        change={update}
        recenter={() => update(placement)}
        disabled={busy}
      >
        <label className={`deck-key ${s.upload}`}>
          <FiUpload /> {label ?? "Choose photo"}
          <input
            name={name}
            id={name}
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void process(file, remove);
            }}
          />
        </label>
      </FramePanel>
      {photo.source !== initial && (
        <label className={s.toggle}>
          Remove background
          <input
            type="checkbox"
            checked={remove}
            disabled={busy}
            onChange={(e) => {
              const checked = e.target.checked;
              if (checked && !photo.cut) {
                void process(photo.source, true);
              } else {
                setRemove(checked);
                setStatus("");
                onChange(checked && photo.cut ? photo.cut : photo.source);
              }
            }}
          />
        </label>
      )}
      {status && (
        <p role="status" className={s.hint}>
          {status}
        </p>
      )}
      {remove && !busy && photo.source !== initial && (
        <button type="button" onClick={() => setRefine(true)}>
          <FiScissors /> Refine cutout
        </button>
      )}
      {refine && (
        <MaskEditor
          image={{ src: photo.source, portrait: { mask: photo.mask } }}
          onCancel={() => setRefine(false)}
          onApply={(mask) => void process(photo.source, true, mask)}
        />
      )}
    </div>
  );
}
