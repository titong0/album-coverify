import type { PortraitData } from "../../src/cover";

export type Analysis = Omit<PortraitData, "mask"> & { mask?: Blob };
export function analyze(worker: Worker, image: ImageBitmap): Promise<Analysis> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Model timeout")), 45000);
    worker.onmessage = ({ data }) => {
      clearTimeout(timeout);
      if (data.error) reject(new Error(data.error));
      else resolve(data);
    };
    worker.onerror = () => {
      clearTimeout(timeout);
      reject(new Error("Worker unavailable"));
    };
    worker.postMessage({ image }, [image]);
  });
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
