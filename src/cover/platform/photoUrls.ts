import type { ImageParam } from "../types";

// The editor owns the URL. Renders can still be waiting for a worker, or
// reading the mask, when the editor replaces the photo or drops an undo step.
const readers = new Map<string, { count: number; retired: boolean }>();

export function retirePhotoUrl(url: string) {
  const entry = readers.get(url);
  if (entry) entry.retired = true;
  else URL.revokeObjectURL(url);
}

export function framePhotoUrls(params: Record<string, unknown>) {
  const urls = new Set<string>();
  for (const value of Object.values(params)) {
    const image = value as ImageParam | undefined;
    for (const url of [image?.src, image?.portrait?.mask]) {
      if (typeof url === "string" && url.startsWith("blob:")) urls.add(url);
    }
  }
  return urls;
}

export function retainFramePhotos(params: Record<string, unknown>) {
  const urls = framePhotoUrls(params);
  urls.forEach((url) => {
    const entry = readers.get(url) ?? { count: 0, retired: false };
    entry.count++;
    readers.set(url, entry);
  });
  return () => {
    urls.forEach((url) => {
      const entry = readers.get(url)!;
      if (--entry.count === 0) {
        readers.delete(url);
        if (entry.retired) URL.revokeObjectURL(url);
      }
    });
    urls.clear();
  };
}
