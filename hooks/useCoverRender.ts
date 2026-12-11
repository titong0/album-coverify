import { useEffect, useRef, useState } from "react";
import { CoverDefinition, RenderEnv, renderCover } from "../src/cover";
import { createBrowserPlatform } from "../src/cover/platform/browser";

/** One platform per tab, so decoded images and fonts are shared between editors. */
let platform: ReturnType<typeof createBrowserPlatform> | null = null;
const getPlatform = () => (platform ??= createBrowserPlatform());

/** Wait this long after the last change before redrawing (typing in text inputs). */
const DEBOUNCE_MS = 200;

/**
 * Draws `cover` with `params` into the returned canvas ref whenever the inputs
 * change, and exposes the result as an object URL for the download link.
 * Renders never overlap: a new one waits for the previous one to finish.
 */
export function useCoverRender<P extends Record<string, unknown>>(
  cover: CoverDefinition<P>,
  params: P,
  env: RenderEnv
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const latestUrl = useRef<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      queue.current = queue.current.then(async () => {
        const canvas = canvasRef.current;
        if (cancelled || !canvas) return;
        try {
          await renderCover(cover, params, { platform: getPlatform(), canvas, env });
          const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
          if (!blob) throw new Error("Could not export the image");
          const url = URL.createObjectURL(blob);
          if (cancelled) return URL.revokeObjectURL(url);
          if (latestUrl.current) URL.revokeObjectURL(latestUrl.current);
          latestUrl.current = url;
          setError(null);
          setImageUrl(url);
        } catch (e) {
          console.error(e);
          if (!cancelled) setError("Something went wrong drawing the cover.");
        }
      });
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cover, params, env.selected]);

  // Release the last download URL when leaving the editor.
  useEffect(
    () => () => {
      if (latestUrl.current) URL.revokeObjectURL(latestUrl.current);
      latestUrl.current = null;
    },
    []
  );

  return { canvasRef, imageUrl, error };
}
