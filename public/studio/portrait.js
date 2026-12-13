// Classic worker: the MediaPipe Wasm loader uses importScripts(). Photos are
// transferred from the tab. The only network requests are for static models.
const library = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const storage = "https://storage.googleapis.com/mediapipe-models/";
let models;
async function loadModels(needsFace) {
  let base = library;
  const mp = await import(base + "/vision_bundle.mjs").catch(() => {
    base = "https://unpkg.com/@mediapipe/tasks-vision@0.10.14";
    return import(base + "/vision_bundle.mjs");
  });
  const files = await mp.FilesetResolver.forVisionTasks(base + "/wasm");
  const options = (path) => ({
    baseOptions: { modelAssetPath: storage + path, delegate: "CPU" },
    runningMode: "IMAGE",
  });
  const seg = await mp.ImageSegmenter.createFromOptions(files, {
    ...options(
      "image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite",
    ),
    outputConfidenceMasks: true,
    outputCategoryMask: false,
  });
  const face =
    needsFace &&
    (await mp.FaceLandmarker.createFromOptions(files, {
      ...options(
        "face_landmarker/face_landmarker/float16/1/face_landmarker.task",
      ),
      numFaces: 1,
    }).catch(() => null));
  return { seg, face };
}

function eyes(face, canvas) {
  const p = face?.detect(canvas).faceLandmarks[0];
  if (!p) return;
  const { width: w, height: h } = canvas;
  const left = p[468],
    right = p[473];
  const dx = (right.x - left.x) * w,
    dy = (right.y - left.y) * h;
  return {
    x: ((left.x + right.x) * w) / 2,
    y: ((left.y + right.y) * h) / 2,
    span: Math.hypot(dx, dy),
    roll: Math.atan2(dy, dx),
    yaw: Math.max(
      -1,
      Math.min(
        1,
        (2 * ((p[1].x - (left.x + right.x) / 2) * w)) / Math.hypot(dx, dy),
      ),
    ),
  };
}

function separate(seg, canvas, alpha) {
  const result = seg.segment(canvas);
  try {
    const [background, , , , shirt] = result.confidenceMasks;
    const bg = background.getAsFloat32Array(),
      fabric = shirt.getAsFloat32Array();
    const { width: w, height: h } = canvas;
    const mask = new OffscreenCanvas(w, h);
    const c = mask.getContext("2d");
    const frame = c.createImageData(w, h);
    // Remove tiny isolated detections (e.g. stage lights) before measuring
    // the body, so the center of rotation is actually inside the subject.
    const cols = Math.ceil(w / 8),
      rows = Math.ceil(h / 8);
    const hits = new Uint8Array(cols * rows);
    let x0 = w,
      y0 = h,
      x1 = 0,
      y1 = 0,
      count = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x,
          j = i * 4;
        const k =
          background.width === w && background.height === h
            ? i
            : Math.floor((y * background.height) / h) * background.width +
              Math.floor((x * background.width) / w);
        // Respect real transparency. Store garment confidence under the matte
        // so prints can be applied to clothing without repainting the face.
        const a = alpha
          ? alpha[j + 3] / 255
          : Math.min(1, Math.max(0, (0.82 - bg[k]) / 0.65));
        frame.data[j] = 255 * fabric[k];
        frame.data[j + 3] = 255 * a;
        if (a > 0.55) {
          count++;
          hits[(y >> 3) * cols + (x >> 3)]++;
        }
      }
    if (count < w * h * 0.008) return null;
    if (!alpha) {
      const seen = new Uint8Array(hits.length);
      for (let start = 0; start < hits.length; start++) {
        if (!hits[start] || seen[start]) continue;
        const component = [start];
        seen[start] = 1;
        let weight = 0;
        for (let n = 0; n < component.length; n++) {
          const i = component[n];
          weight += hits[i];
          for (const next of [i - cols, i + cols, i - 1, i + 1]) {
            if (
              !hits[next] ||
              seen[next] ||
              Math.abs((i % cols) - (next % cols)) > 1
            )
              continue;
            seen[next] = 1;
            component.push(next);
          }
        }
        if (weight < count * 0.025) for (const j of component) hits[j] = 0;
      }
    }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x,
          j = i * 4,
          k = (y >> 3) * cols + (x >> 3);
        if (
          !alpha &&
          !hits[k] &&
          !hits[k - cols] &&
          !hits[k + cols] &&
          !hits[k - 1] &&
          !hits[k + 1]
        )
          frame.data[j + 3] = 0;
        if (frame.data[j + 3] > 140 && hits[k]) {
          x0 = Math.min(x, x0);
          y0 = Math.min(y, y0);
          x1 = Math.max(x, x1);
          y1 = Math.max(y, y1);
        }
      }
    if (x1 <= x0 || y1 <= y0) return null;
    c.putImageData(frame, 0, 0);
    return { mask, box: { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } };
  } finally {
    result.close();
  }
}

self.onmessage = async ({ data: { id, image, needsFace = true } }) => {
  try {
    const canvas = new OffscreenCanvas(image.width, image.height);
    const c = canvas.getContext("2d", { willReadFrequently: true });
    c.drawImage(image, 0, 0);
    const pixels = c.getImageData(0, 0, image.width, image.height).data;
    let clear = 0;
    for (let i = 3; i < pixels.length; i += 64) if (pixels[i] < 10) clear++;
    const { seg, face } = await (models ??= loadModels(needsFace));
    const found = separate(
      seg,
      canvas,
      clear > pixels.length / 6400 ? pixels : null,
    );
    const landmarks = face ? eyes(face, canvas) : undefined;
    self.postMessage({
      id,
      face: landmarks,
      box: found?.box,
      mask: await found?.mask.convertToBlob(),
    });
  } catch (error) {
    models = null;
    self.postMessage({ id, error: String(error) });
  } finally {
    image.close();
  }
};
