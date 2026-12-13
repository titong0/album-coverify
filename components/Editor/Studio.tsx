import React, { useEffect, useRef, useState } from "react";
import {
  FiArrowDown,
  FiCornerUpLeft,
  FiMove,
  FiRotateCcw,
  FiUpload,
} from "react-icons/fi";
import { CoverDefinition, Control, Crop, ImageParam } from "../../src/cover";
import { useCoverRender } from "../../hooks/useCoverRender";
import { placement } from "../../src/covers/photo";
import { retirePhotoUrl } from "../../src/cover/platform/photoUrls";
import FramePanel, { useFrameInput } from "./FramePanel";
import { openCrop } from "../../public/crop";
import SamplePhotos from "./SamplePhotos";
import MaskEditor from "./MaskEditor";
import { usePortraitAnalysis, decode, encode } from "./portrait";
import s from "./Studio.module.css";
import { vinyl } from "./vinyl";

type Params = Record<string, any>;
type Layer = { label: string; x: string; y: string };
const photoLayer: Layer = { label: "Photo", x: "dx", y: "dy" };

export default function StudioEditor({ cover }: { cover: CoverDefinition }) {
  const spec = cover.ui.studio!;
  const [params, setParams] = useState<Params>(cover.defaults),
    [framing, setFraming] = useState(false);
  const [target, setTarget] = useState(photoLayer),
    [cutout, setCutout] = useState(false);
  const [busy, setBusy] = useState(""),
    [notice, setNotice] = useState("");
  const [draft, setDraft] = useState(false);
  const [comparing, setComparing] = useState(false);
  const {
    canvasRef: canvas,
    current,
    error: failed,
    retry,
    loading,
    download,
  } = useCoverRender(cover, params, { draft });
  const analyze = usePortraitAnalysis(true);
  const urls = useRef<string[]>([]),
    alive = useRef(true);
  const history = useRef<Params[]>([]),
    lastChange = useRef({ key: "", time: 0 });
  const layer = spec.layer;
  const image: ImageParam = params.image;
  const noCutout = cover.slug === "around-the-fur" && !params.pool;
  const isDive = cover.slug === "die-lit";
  function selectLayer(next: Layer) {
    setTarget(next);
    if (next !== photoLayer) setFraming(false);
  }
  const zoomKey =
    target === photoLayer
      ? "zoom"
      : cover.slug === "illmatic"
        ? "citySize"
        : cover.slug === "madvillainy"
          ? "size"
          : undefined;
  const canPaint = !noCutout && !(isDive && params.hood && !params.front);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      urls.current.forEach((url) => retirePhotoUrl(url));
    };
  }, []);
  function change(values: Params, key = "") {
    setComparing(false);
    if (!values.image) setNotice("");
    const time = Date.now();
    if (
      !key ||
      lastChange.current.key !== key ||
      time - lastChange.current.time > 650
    ) {
      history.current.push(params);
      if (history.current.length > 16) history.current.shift();
    }
    lastChange.current = { key, time };
    if (cover.slug === "cmiygl" && typeof values.name === "string") {
      values = { ...values, signature: values.name.trim().split(/\s+/)[0] };
    }
    setParams({ ...params, ...values });
  }
  // Only keep blob URLs still referenced by the live photo or undo history.
  useEffect(() => {
    const live = new Set<string>();
    for (const state of [...history.current, params])
      for (const value of Object.values(state)) {
        if (value?.src) {
          live.add(value.src);
          live.add(value.portrait?.mask);
        }
      }
    urls.current = urls.current.filter((url) => {
      if (live.has(url)) return true;
      retirePhotoUrl(url);
      return false;
    });
  }, [params]);
  const objectURL = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    urls.current.push(url);
    return url;
  };
  async function upload(file: File, key: string) {
    if (busy) return;
    setComparing(false);
    setBusy("Reading photo…");
    setNotice("");
    try {
      const source = await decode(file);
      const blob = await encode(source);
      if (!alive.current) return;
      const next: ImageParam = { src: "" };
      if (key === "image") {
        setBusy("Finding your silhouette on this device…");
        try {
          const { mask, face, box } = await analyze(source);
          if (!alive.current) return;
          next.portrait = {
            face,
            box,
            mask: mask ? objectURL(mask) : undefined,
          };
          if (!mask)
            setNotice(
              "No clear subject found. Use Refine cutout to remove the background.",
            );
          else if (!face && cover.slug === "madvillainy")
            setNotice(
              "Eyes not found. Drag Mask over the eyes and adjust Mask fit.",
            );
        } catch {
          if (!alive.current) return;
          setNotice(
            "Automatic cutout unavailable. Try a transparent photo or refine the cutout manually.",
          );
        }
      }
      if (!alive.current) return;
      next.src = objectURL(blob);
      const values: Params = { [key]: next };
      if (key === "city") {
        Object.assign(values, { bridge: false, streetX: 0, streetY: 0 });
        if (layer) selectLayer(layer);
      }
      if (key === "crowd") values.festival = false;
      if (key === "image") {
        Object.assign(values, placement, { angle: cover.defaults.angle });
        if (layer) {
          values[layer.x] = 0;
          values[layer.y] = 0;
        }
        if (cover.slug === "die-lit") {
          const { face, box } = next.portrait ?? {};
          const close = !!(face && box && face.span / box.h > 0.105);
          Object.assign(values, { front: false, hood: close, angle: 0 });
          setNotice(
            (prev) =>
              prev ||
              (close
                ? "Portrait detected. Your face is in the hood."
                : "Full-body dive. Use Frame to rotate."),
          );
        }
        setTarget(photoLayer);
      }
      change(values);
    } catch {
      setNotice("Couldn’t open that file. Try a JPG, PNG or WebP.");
    } finally {
      setBusy("");
    }
  }
  const gesture = useFrameInput(
    {
      dx: params[target.x],
      dy: params[target.y],
      zoom: zoomKey ? params[zoomKey] : 0,
    },
    (patch, key) => {
      if (patch.zoom !== undefined && zoomKey)
        change({ [zoomKey]: patch.zoom }, key);
      else if (patch.dx !== undefined)
        change({ [target.x]: patch.dx, [target.y]: patch.dy }, key);
    },
    {
      disabled: !!busy,
      onDraft: setDraft,
      bound: target === photoLayer ? 920 : 440,
      scale: cover.slug === "cmiygl" && params.large ? 1.22 : 1,
      tilt: cover.slug === "cmiygl" ? params.tilt : 0,
      ...(zoomKey === "citySize"
        ? { min: 100, max: 240 }
        : zoomKey === "size"
          ? { min: 40, max: 170 }
          : {}),
    },
  );
  function fileInput(key: string, label: string) {
    return (
      <label key={key} className={`deck-key ${s.upload}`}>
        <FiUpload />
        {label}
        <input
          type="file"
          accept="image/*"
          aria-label={label}
          disabled={!!busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void upload(file, key);
          }}
        />
      </label>
    );
  }
  function slider(
    key: string,
    label: string,
    min: number,
    max: number,
    unit = "",
  ) {
    return (
      <label className={s.slider} key={key} htmlFor={"adjust-" + key}>
        <span>
          {label}
          <output>
            {params[key]}
            {unit}
          </output>
        </span>
        <input
          type="range"
          id={"adjust-" + key}
          aria-label={label}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDraft(true);
          }}
          onLostPointerCapture={() => setDraft(false)}
          min={min}
          max={max}
          value={params[key]}
          onChange={(e) => change({ [key]: +e.target.value }, key)}
        />
      </label>
    );
  }
  function control(item: Control<Params>) {
    const key = item.key as string,
      v = params[key];
    if (isDive && params.front && key === "hood") return null;
    const backgroundCrop = (label: string) => (
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={(event) =>
          openCrop(event.currentTarget, v.src, v.crop, (crop?: Crop) =>
            change({ [key]: { ...v, crop } }),
          )
        }
      >
        {label}
      </button>
    );
    if (key === "crowd") {
      return (
        <div key={key} className={s.looks} role="group" aria-label="Crowd">
          <button
            aria-pressed={
              !params.festival && v.src === cover.defaults.crowd.src
            }
            onClick={() =>
              change({ crowd: cover.defaults.crowd, festival: false })
            }
          >
            Pit
          </button>
          <button
            aria-pressed={params.festival}
            onClick={() => change({ festival: true })}
          >
            Festival
          </button>
          {fileInput(key, "Your crowd")}
          {!params.festival &&
            v.src !== cover.defaults.crowd.src &&
            backgroundCrop("Crop crowd")}
        </div>
      );
    }
    if (key === "city") {
      const custom = v.src !== cover.defaults.city.src;
      return (
        <div key={key} role="group" aria-label="Street" className={s.looks}>
          <button
            aria-pressed={!custom && !params.bridge}
            onClick={() => {
              change({ city: cover.defaults.city, bridge: false });
              if (layer) selectLayer(layer);
            }}
          >
            Projects
          </button>
          <button
            aria-pressed={params.bridge}
            onClick={() => {
              change({ bridge: true });
              if (layer) selectLayer(layer);
            }}
          >
            Bridge
          </button>
          {fileInput(
            key,
            custom && !params.bridge ? "Replace street" : "Your street",
          )}
          {custom && !params.bridge && backgroundCrop("Crop street")}
        </div>
      );
    }
    if (item.type === "image") return fileInput(key, item.label ?? "Upload");
    if (item.type === "range")
      return slider(key, item.label, item.min, item.max);
    if (item.type === "checkbox")
      return (
        <label className={s.toggle} key={key}>
          {item.label}
          <input
            type="checkbox"
            checked={v}
            onChange={() => change({ [key]: !v })}
          />
        </label>
      );
    if (item.type === "color")
      return (
        <label className={s.color} key={key}>
          {item.label}
          <input
            type="color"
            value={v}
            onChange={(e) => change({ [key]: e.target.value }, key)}
          />
        </label>
      );
    if (item.type === "text")
      return (
        <label className={s.field} key={key}>
          {item.label}
          <input
            type="text"
            maxLength={item.maxLength}
            value={v}
            onChange={(e) => change({ [key]: e.target.value }, key)}
          />
        </label>
      );
  }
  const controls = cover.controls.filter((c) => c.key !== "image");
  return (
    <div
      className={`deck-editor ${s.studio}`}
      style={
        {
          "--disc-color": vinyl[cover.slug] ?? spec.accent,
        } as React.CSSProperties
      }
    >
      <div className="deck-body">
        <header className="deck-title">
          <div>
            <span>{cover.author}</span>
            <h1>{cover.title}</h1>
          </div>
          <button
            className="deck-key deck-save"
            disabled={!current || !!busy}
            onClick={download}
          >
            <FiArrowDown /> Save PNG
          </button>
        </header>
        <section className="deck-stage">
          <div className="platter">
            <div
              className="artwork"
              style={
                loading
                  ? {
                      background: `center / cover no-repeat url(/examples/preview/${cover.example}.webp)`,
                    }
                  : undefined
              }
            >
              <canvas
                ref={canvas}
                width={cover.size}
                height={cover.size}
                tabIndex={0}
                aria-label={"Move " + target.label + " with drag or arrow keys"}
                {...gesture}
              />
              {comparing && (
                <img
                  className={s.original}
                  src={image.src}
                  alt="Original upload"
                />
              )}
              {(busy || failed) && (
                <div role="status" className={s.status}>
                  {busy || failed}
                  {!busy && (
                    <button type="button" onClick={retry}>
                      Retry
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
          <div className={s.tools}>
            <FiMove />
            <span className={s.dragHint}>{layer ? "Drag" : "Drag photo"}</span>
            {layer
              ? [photoLayer, layer].map((l) => (
                  <button
                    key={l.label}
                    aria-pressed={target === l}
                    onClick={() => selectLayer(l)}
                  >
                    {l.label}
                  </button>
                ))
              : null}
            <button
              className={s.before}
              aria-pressed={comparing}
              onClick={() => setComparing(!comparing)}
            >
              {comparing ? "Show cover" : "Original"}
            </button>
            <button
              disabled={!history.current.length || !!busy}
              title="Undo"
              aria-label="Undo"
              onClick={() => {
                setParams(history.current.pop()!);
                setComparing(false);
                lastChange.current.key = "";
                setNotice("");
              }}
            >
              <FiCornerUpLeft />
            </button>
          </div>
        </section>
        <fieldset className="deck-panel" disabled={!!busy}>
          <FramePanel
            source={image.src}
            crop={image.crop}
            onCrop={(crop) => change({ image: { ...image, crop } })}
            refine={canPaint ? () => setCutout(true) : undefined}
            open={framing}
            toggle={(open) => {
              if (open) {
                setTarget(photoLayer);
                setComparing(false);
              }
              setFraming(open);
            }}
            value={{ zoom: params.zoom, angle: params.angle }}
            change={change}
            draft={setDraft}
            recenter={() =>
              change({ ...placement, angle: cover.defaults.angle })
            }
          >
            {fileInput("image", "Choose photo")}
            <SamplePhotos
              initial={cover.defaults.image}
              current={image.src}
              choose={(sample) => {
                setTarget(photoLayer);
                setNotice("");
                change({ image: sample, ...(isDive ? { hood: true } : {}) });
              }}
            />
          </FramePanel>
          <p role="status" className={s.hint}>
            {notice || spec.hint}
          </p>
          <div className={s.looks}>
            {spec.looks.map(({ label, values }) => (
              <button
                key={label}
                aria-pressed={Object.entries(values).every(
                  ([k, v]) => params[k] === v,
                )}
                onClick={() => change(values)}
              >
                {label}
              </button>
            ))}
          </div>
          {controls.map(control)}
          <div className={s.foot}>
            <button
              onClick={() => {
                change({
                  ...cover.defaults,
                  image: { ...image, crop: undefined },
                  ...(isDive ? { hood: !!params.hood } : {}),
                });
                setTarget(photoLayer);
                setNotice("");
                setComparing(false);
              }}
            >
              <FiRotateCcw /> Reset edits
            </button>
            <span>1000 × 1000 · Local edit</span>
          </div>
        </fieldset>
      </div>
      {cutout && (
        <MaskEditor
          image={image}
          onCancel={() => setCutout(false)}
          onApply={(mask) => {
            change({
              image: {
                ...image,
                portrait: { ...image.portrait, mask: objectURL(mask) },
              },
            });
            setNotice("");
            setCutout(false);
          }}
        />
      )}
    </div>
  );
}
