import React, { useCallback, useState } from "react";
import { Control, CoverDefinition, ImageParam, Rect } from "../../src/cover";
import { useCoverRender } from "../../hooks/useCoverRender";
import Download from "../General/Download";
import CheckBoxInput from "../Inputs/CheckboxInput";
import ColorPicker from "../Inputs/ColorPicker";
import RangeInput from "../Inputs/RangeInput";
import TextInput from "../Inputs/TextInput";
import ImageControl from "./ImageControl";
import RectsControl from "./RectsControl";

type Params = Record<string, any>;

/** The whole editor for any cover: controls from its definition, live canvas, download. */
const CoverEditor: React.FC<{ cover: CoverDefinition }> = ({ cover }) => {
  const [params, setParams] = useState<Params>(() => structuredClone(cover.defaults));
  const [selected, setSelected] = useState("");
  const { canvasRef, imageUrl, error } = useCoverRender(cover, params, { selected });

  const set = useCallback((key: string, value: unknown) => {
    setParams((current) => ({ ...current, [key]: value }));
  }, []);

  const renderControl = (control: Control<Params>) => {
    const key = control.key as string;
    switch (control.type) {
      case "text":
        return (
          <div key={key} className={control.dimUnless && !params[control.dimUnless] ? "opacity-30" : ""}>
            <TextInput
              name={key}
              label={control.label}
              value={params[key]}
              setValue={(v) => set(key, v)}
              maxLength={control.maxLength}
              className={control.className ?? "bg-white"}
            />
          </div>
        );
      case "color":
        return <ColorPicker key={key} label={control.label} value={params[key]} setValue={(v) => set(key, v)} />;
      case "checkbox":
        return (
          <div key={key} className="p-2">
            <CheckBoxInput
              name={key}
              label={control.label}
              checked={params[key]}
              setValue={(v) => set(key, v)}
              containerClassName={control.className}
            />
          </div>
        );
      case "range": {
        const value: number = params[key];
        return (
          <RangeInput
            key={key}
            name={key}
            className={control.className ?? "p-2"}
            label={
              <>
                {control.label}: <strong>{control.format ? control.format(value) : value}</strong>
              </>
            }
            value={value}
            setValue={(v) => set(key, v)}
            min={control.min}
            max={control.max}
            step={control.step}
          />
        );
      }
      case "image":
        return (
          <ImageControl
            key={key}
            name={key}
            label={control.label}
            image={params[key] as ImageParam}
            onChange={(image) => set(key, image)}
            aspect={control.aspect}
            size={control.size}
            position={control.position}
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
            setSelected={setSelected}
            canvasRef={canvasRef}
            anchor={control.anchor}
            initial={control.initial}
          />
        );
    }
  };

  return (
    <>
      <div className="grid-cols-2 mb-32 sm:grid">
        <form className="flex flex-col gap-1" onSubmit={(e) => e.preventDefault()}>
          {cover.controls.map(renderControl)}
        </form>
        <div className="flex items-end justify-center h-full py-8 sm:py-2">
          <canvas
            ref={canvasRef}
            width={cover.size}
            height={cover.size}
            className="sticky w-3/4 border border-black aspect-square md:w-7/12 bottom-5"
          />
        </div>
      </div>
      {error && <p className="p-2 text-center text-white bg-red-700">{error}</p>}
      <Download
        imageUrl={imageUrl}
        fileName={cover.ui.fileName(params)}
        buttonStyle={cover.ui.buttonStyle}
        bg={cover.ui.downloadBg}
      />
    </>
  );
};

export default CoverEditor;
