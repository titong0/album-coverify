// Keep the static URL visible to Next's worker bundler.
export function createRenderWorker() {
  return new Worker(new URL("./render.worker.ts", import.meta.url));
}
