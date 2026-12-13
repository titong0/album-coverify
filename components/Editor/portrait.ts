import { useEffect, useRef } from "react";
import type { PortraitData } from "../../src/cover";

export type Analysis = Omit<PortraitData, "mask"> & { mask?: Blob };

// Both slots in a two-photo cover share the same models. Run one job at
// a time so a second upload never replaces the first message handler.
export function usePortraitAnalysis(needsFace: boolean) {
  const worker = useRef<Worker>();
  const queue = useRef(Promise.resolve());
  const active = useRef<() => void>();
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      active.current?.();
      worker.current?.terminate();
      worker.current = undefined;
    };
  }, []);

  async function run(canvas: HTMLCanvasElement) {
    if (!mounted.current) throw new Error("Editor closed");
    const image = await createImageBitmap(canvas);
    try {
      if (!mounted.current) throw new Error("Editor closed");
      const instance = (worker.current ??= new Worker("/studio/portrait.js"));
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        return await new Promise<Analysis>((resolve, reject) => {
          const fail = () => reject(new Error("Portrait analysis unavailable"));
          active.current = fail;
          timer = setTimeout(fail, 90000);
          instance.onmessage = ({ data }) =>
            data.error ? reject(new Error(data.error)) : resolve(data);
          instance.onmessageerror = instance.onerror = fail;
          instance.postMessage({ image, needsFace }, [image]);
        });
      } finally {
        clearTimeout(timer);
        active.current = undefined;
        instance.onmessage = instance.onmessageerror = instance.onerror = null;
      }
    } catch (error) {
      worker.current?.terminate();
      worker.current = undefined;
      throw error;
    } finally {
      image.close();
    }
  }
  return (canvas: HTMLCanvasElement) => {
    const job = queue.current.then(() => run(canvas));
    queue.current = job.then(
      () => {},
      () => {},
    );
    return job;
  };
}

export function encode(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) =>
      blob ? resolve(blob) : reject(new Error("Encoding failed")),
    ),
  );
}

// Normalize orientation once. A camera original doesn't need to occupy a
// full-resolution GPU texture for every draw and undo step.
export async function decode(file: Blob) {
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    const c = document.createElement("canvas");
    const scale = Math.min(
      1,
      1600 / Math.max(image.naturalWidth, image.naturalHeight),
    );
    c.width = Math.max(1, Math.round(image.naturalWidth * scale));
    c.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const ctx = c.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0, c.width, c.height);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}
