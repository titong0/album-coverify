import React, { useCallback, useState } from "react";
import {
  Control,
  CoverDefinition,
  ImageParam,
  PhotoFrame,
  Rect,
} from "../../src/cover";
import { useCoverRender } from "../../hooks/useCoverRender";
import { FiArrowDown, FiRotateCcw } from "react-icons/fi";
import { vinyl } from "./vinyl";
import s from "./Studio.module.css";
import MovableImage from "./MovableImage";
import { usePortraitAnalysis } from "./portrait";
import PhotoSource from "./PhotoSource";
import { useFrameInput } from "./FramePanel";
import { placement } from "../../public/frame";
import RectsControl from "./RectsControl";

type Params = Record<string, any>;

/** The whole editor for any cover: controls from its definition, live canvas, download. */
const CoverEditor: React.FC<{ cover: CoverDefinition }> = ({ cover }) => {
  const [params, setParams] = useState<Params>(() =>
    structuredClone(cover.defaults),
  );
  const [revision, reset] = useState(0);
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState("");
  const { canvasRef, current, download, error, retry, loading } =
    useCoverRender(cover, params, { selected });

  const analyze = usePortraitAnalysis(false);
  const busy = Object.values(pending).some(Boolean);
  const set = useCallback((key: string, value: unknown) => {
    setParams((current) => ({ ...current, [key]: value }));
  }, []);

  const [framing, setFraming] = useState("");
  const updateFrame = (key: string, patch: Partial<PhotoFrame>) => {
    setParams((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        frame: { ...placement, ...prev[key].frame, ...patch },
      },
    }));
  };
  const gesture = useFrameInput(
    params.image?.frame ?? placement,
    (patch) => updateFrame("image", patch),
    { disabled: busy || !!selected || !params.image, size: cover.size },
  );
  const movable = cover.controls
    .map((c) => {
      if (c.type !== "image" || !c.dragBox) return null;
      const key = c.key;
      if (framing && key !== framing) return null;
      return (
        <MovableImage
          key={key}
          label={c.label ?? "photo"}
          focused={framing === key}
          box={c.dragBox}
          size={cover.size}
          image={params[key] as ImageParam}
          disabled={busy}
          onMove={(patch) => updateFrame(key, patch)}
        />
      );
    })
    .filter(Boolean);

  const renderControl = (control: Control<Params>) => {
    const key = control.key as string;
    switch (control.type) {
      case "text":
        return (
          <label key={key} className={s.field}>
            {control.label}
            <input
              name={key}
              type="text"
              maxLength={control.maxLength}
              value={params[key]}
              onChange={(event) => set(key, event.target.value)}
            />
          </label>
        );
      case "color":
        return (
          <label key={key} className={s.color}>
            {control.label}
            <input
              type="color"
              value={params[key]}
              onChange={(event) => set(key, event.target.value)}
            />
          </label>
        );
      case "checkbox":
        return (
          <label key={key} className={s.toggle}>
            {control.label}
            <input
              name={key}
              type="checkbox"
              checked={params[key]}
              onChange={(event) => set(key, event.target.checked)}
            />
          </label>
        );
      case "range":
        return (
          <label key={key} className={s.slider}>
            <span>
              {control.label}
              <output>
                {control.format ? control.format(params[key]) : params[key]}
              </output>
            </span>
            <input
              type="range"
              name={key}
              value={params[key]}
              min={control.min}
              max={control.max}
              step={control.step}
              onChange={(event) => set(key, +event.target.value)}
            />
          </label>
        );
      case "image":
        return (
          <PhotoSource
            analyze={analyze}
            key={key}
            name={key}
            label={control.label}
            initial={cover.defaults[key].src}
            automatic={!!cover.ui.needsTransparentBg}
            onBusy={(name, busy) =>
              setPending((prev) => ({ ...prev, [name]: busy }))
            }
            onChange={(src, fresh) =>
              setParams((prev) => ({
                ...prev,
                [key]: {
                  ...prev[key],
                  src,
                  ...(fresh
                    ? {
                        crop: undefined,
                        frame: placement,
                        fit:
                          src === cover.defaults[key].src ? undefined : "cover",
                      }
                    : {}),
                },
              }))
            }
            crop={params[key].crop}
            onCrop={(crop) =>
              setParams((prev) => ({ ...prev, [key]: { ...prev[key], crop } }))
            }
            frame={params[key].frame ?? placement}
            open={framing === key}
            toggle={(open) => {
              setFraming(open ? key : "");
              if (open) setSelected("");
            }}
            update={(patch) => updateFrame(key, patch)}
          />
        );
      case "rects":
        return (
          <RectsControl
            key={key}
            label={control.label}
            rects={params[key] as Rect[]}
            onChange={(rects) => set(key, rects)}
            selected={selected}
            setSelected={(id) => {
              if (id) setFraming("");
              setSelected(id);
            }}
            canvasRef={canvasRef}
            anchor={control.anchor}
            initial={control.initial}
          />
        );
    }
  };

  return (
    <div
      className={`deck-editor ${s.studio}`}
      style={{ "--disc-color": vinyl[cover.slug] } as React.CSSProperties}
    >
      <div className="deck-body">
        <header className="deck-title">
          <div>
            <span>{cover.author}</span>
            <h1>{cover.title}</h1>
          </div>
          <button
            className="deck-key deck-save"
            disabled={busy || !current}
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
                ref={canvasRef}
                width={cover.size}
                height={cover.size}
                {...(movable.length ? {} : gesture)}
                tabIndex={movable.length ? undefined : 0}
                aria-label={
                  movable.length
                    ? cover.title
                    : "Move photo with drag or arrow keys"
                }
              />
              {movable.length > 0 && <div className={s.handles}>{movable}</div>}
              {error && (
                <p role="alert" className={s.status}>
                  {error}
                  <button type="button" onClick={retry}>
                    Retry
                  </button>
                </p>
              )}
            </div>
          </div>
          <p className={s.hint}>
            {selected
              ? "Tap to place the bar"
              : movable.length > 1
                ? "Drag either photo to move it."
                : movable.length === 1
                  ? "Drag to move the selected photo"
                  : "Drag photo"}
          </p>
        </section>
        <form
          key={revision}
          className="deck-panel"
          onSubmit={(event) => event.preventDefault()}
        >
          {cover.controls.filter((c) => c.type === "image").map(renderControl)}
          {cover.controls.filter((c) => c.type !== "image").map(renderControl)}
          <div className={s.foot}>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setParams(structuredClone(cover.defaults));
                setSelected("");
                setFraming("");
                reset((n) => n + 1);
              }}
            >
              <FiRotateCcw /> Reset all
            </button>
            <span>
              {cover.size} × {cover.size} · Local edit
            </span>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CoverEditor;
