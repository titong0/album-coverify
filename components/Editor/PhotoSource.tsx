import React, { useEffect, useRef, useState } from "react";
import { FiUpload } from "react-icons/fi";
import { type Analysis, decode, encode } from "./portrait";
import { retirePhotoUrl } from "../../src/cover/platform/photoUrls";
import SamplePhotos from "./SamplePhotos";
import MaskEditor from "./MaskEditor";
import FramePanel from "./FramePanel";
import { placement } from "../../public/frame";
import type { Crop, ImageParam, PhotoFrame } from "../../src/cover";
import s from "./Studio.module.css";

type Props = {
  analyze: (source: HTMLCanvasElement) => Promise<Analysis>;
  name: string;
  label?: string;
  initial: string;
  crop?: Crop;
  onCrop: (crop?: Crop) => void;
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
  analyze,
  name,
  label,
  initial,
  frame,
  crop,
  onCrop,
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
  const urls = useRef(new Set<string>());
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      urls.current.forEach((url) => retirePhotoUrl(url));
    };
  }, []);

  function url(blob: Blob) {
    const result = URL.createObjectURL(blob);
    urls.current.add(result);
    return result;
  }

  async function process(
    source: File | string,
    cut: boolean,
    manual?: Blob,
    sample?: ImageParam,
  ) {
    setBusy(true);
    onBusy(name, true);
    setStatus("Reading photo…");
    setRefine(false);
    try {
      const upload = typeof source !== "string";
      const canvas = await decode(
        upload ? source : await (await fetch(source)).blob(),
      );
      if (!alive.current) return;
      let src: string;
      if (upload) {
        const blob = await encode(canvas);
        if (!alive.current) return;
        src = url(blob);
      } else src = source;
      const next: Photo = {
        source: src,
        mask: sample?.portrait?.mask,
      };
      setStatus("");
      if (cut) {
        try {
          setStatus("Removing background…");
          const cached =
            sample?.portrait?.mask ??
            (!upload && source === photo.source ? photo.mask : undefined);
          let mask =
            manual ?? (cached ? await (await fetch(cached)).blob() : undefined);
          if (!mask) mask = (await analyze(canvas)).mask;
          if (!alive.current) return;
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
          if (!alive.current) return;
          setStatus(
            "Couldn't isolate the subject. Use Refine cutout to do it by hand.",
          );
        }
      }
      if (!alive.current) return;
      setPhoto(next);
      setRemove(!!next.cut);
      onChange(next.cut ?? src, upload || !!sample);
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
        source={photo.source}
        crop={crop}
        onCrop={onCrop}
        refine={() => setRefine(true)}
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
        <SamplePhotos
          initial={{ src: initial }}
          current={photo.source}
          disabled={busy}
          label={label}
          choose={(sample) => {
            if (sample.src === initial) {
              setPhoto({ source: initial });
              setStatus("");
              setRemove(automatic);
              onChange(initial, true);
              urls.current.forEach(retirePhotoUrl);
              urls.current.clear();
            } else {
              void process(sample.src, remove, undefined, sample);
            }
          }}
        />
      </FramePanel>
      {(photo.source !== initial || photo.cut) && (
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
                setStatus("");
                setRemove(checked);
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
