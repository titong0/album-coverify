import { useCallback, useEffect, useRef, useState } from "react";
import { CoverDefinition, renderCover } from "../src/cover";
import { retainFramePhotos } from "../src/cover/platform/photoUrls";
import { createBrowserPlatform } from "../src/cover/platform/browser";
import { createRenderWorker } from "../src/cover/platform/createRenderWorker";
import { encode } from "../components/Editor/portrait";

type Frame = {
  params: Record<string, unknown>;
  selected?: string;
  draft: boolean;
};

type Job = { frame: Frame; release: () => void };

export function useCoverRender(
  cover: CoverDefinition,
  params: Frame["params"],
  { selected, draft = false }: { selected?: string; draft?: boolean },
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const request = useRef<(frame: Frame) => void>();
  const [rendered, setRendered] = useState<Frame>();
  const [error, setError] = useState("");

  useEffect(() => {
    let closed = false;
    let worker: Worker | undefined;
    let active: Job | undefined;
    let pending: Job | undefined;
    let tick = 0;
    let watchdog: ReturnType<typeof setTimeout> | undefined;
    const fallback = createBrowserPlatform();

    function finish(source?: CanvasImageSource) {
      if (closed || !active) return;
      clearTimeout(watchdog);
      const c = canvasRef.current?.getContext("2d");
      if (source && c) {
        c.clearRect(0, 0, cover.size, cover.size);
        c.drawImage(source, 0, 0);
        setRendered(active.frame);
        setError("");
      } else if (!pending) {
        setError("Couldn't load the cover.");
      }
      active.release();
      active = undefined;
      pump();
    }

    async function drawLocally(frame: Frame) {
      clearTimeout(watchdog);
      fallback.prune(frame.params);
      try {
        const canvas = await renderCover(cover, frame.params, {
          platform: { ...fallback, draft: frame.draft },
          env: { selected: frame.selected },
        });
        finish(canvas as HTMLCanvasElement);
      } catch (cause) {
        if (!closed && !pending)
          console.warn("Cover render failed", cover.slug, cause);
        finish();
      }
    }

    function disableWorker() {
      if (!worker || closed) return;
      clearTimeout(watchdog);
      worker.onmessage = worker.onmessageerror = worker.onerror = null;
      worker.terminate();
      worker = undefined;
      if (active && !closed) void drawLocally(active.frame);
    }

    // One in flight and one replaceable request. An extended drag never builds
    // a backlog. Each finished draft is shown while the newest frame renders.
    function pump() {
      if (!pending || active || closed) return;
      active = pending;
      pending = undefined;
      if (!worker) return void drawLocally(active.frame);
      try {
        watchdog = setTimeout(disableWorker, 20000);
        worker.postMessage({ slug: cover.slug, ...active.frame });
      } catch {
        disableWorker();
      }
    }

    if (
      typeof Worker !== "undefined" &&
      typeof OffscreenCanvas !== "undefined"
    ) {
      try {
        worker = createRenderWorker();
        worker.onmessageerror = worker.onerror = disableWorker;
        worker.onmessage = ({ data }) => {
          if (data.error) {
            // A failed asset or decode affects this frame, not the worker.
            if (!active || pending || closed) return finish();
            console.warn("Retrying cover locally", cover.slug, data.error);
            return void drawLocally(active.frame);
          }
          try {
            finish(data.bitmap);
          } finally {
            data.bitmap.close();
          }
        };
      } catch {
        disableWorker();
      }
    }
    request.current = (frame) => {
      setError("");
      pending?.release();
      pending = { frame, release: retainFramePhotos(frame.params) };
      if (!active && !tick) {
        tick = requestAnimationFrame(() => {
          tick = 0;
          pump();
        });
      }
    };
    return () => {
      closed = true;
      clearTimeout(watchdog);
      cancelAnimationFrame(tick);
      pending?.release();
      active?.release();
      request.current = undefined;
      worker?.terminate();
    };
  }, [cover]);

  const retry = useCallback(() => {
    request.current?.({ params, selected, draft });
  }, [params, selected, draft]);
  useEffect(retry, [retry, cover]);

  const current =
    !selected &&
    !draft &&
    rendered?.params === params &&
    !rendered.draft &&
    rendered.selected === selected;
  async function download() {
    if (!current || !canvasRef.current) return;
    setError("");
    try {
      const blob = await encode(canvasRef.current);
      const name = cover.ui.fileName(params) + ".png";
      const file = new File([blob], name, { type: "image/png" });
      if (
        matchMedia("(pointer: coarse)").matches &&
        navigator.canShare?.({ files: [file] })
      ) {
        try {
          await navigator.share({ files: [file] });
          return;
        } catch (e) {
          if (e instanceof DOMException && e.name === "AbortError") return;
        }
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch {
      setError("PNG export failed. Please try again.");
    }
  }
  return {
    canvasRef,
    current,
    loading: !rendered,
    error,
    retry: current ? download : retry,
    download,
  };
}
