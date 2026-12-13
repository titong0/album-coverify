import React, { useEffect } from "react";
import { Rect } from "../../src/cover";

type RectsControlProps = {
  label: string;
  rects: Rect[];
  onChange: (rects: Rect[]) => void;
  selected: string;
  setSelected: (id: string) => void;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  anchor: { x: number; y: number };
  initial: { x: number; y: number };
};

/** Canvas pixel under a mouse event, accounting for CSS scaling. */
function canvasPoint(canvas: HTMLCanvasElement, e: MouseEvent) {
  const box = canvas.getBoundingClientRect();
  return {
    x: Math.floor(((e.clientX - box.left) / box.width) * canvas.width),
    y: Math.floor(((e.clientY - box.top) / box.height) * canvas.height),
  };
}

/** A list of rectangles; the selected one moves to wherever the canvas is clicked. */
const RectsControl: React.FC<RectsControlProps> = ({
  label,
  rects,
  onChange,
  selected,
  setSelected,
  canvasRef,
  anchor,
  initial,
}) => {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !selected) return;
    const onClick = (e: MouseEvent) => {
      const { x, y } = canvasPoint(canvas, e);
      onChange(
        rects.map((r) =>
          r.id === selected ? { ...r, x: x - anchor.x, y: y - anchor.y } : r,
        ),
      );
      setSelected("");
    };
    canvas.addEventListener("click", onClick);
    canvas.style.cursor = "crosshair";
    return () => {
      canvas.removeEventListener("click", onClick);
      canvas.style.cursor = "";
    };
  }, [canvasRef, rects, selected, setSelected, onChange, anchor.x, anchor.y]);

  const add = () => {
    const id = Date.now().toString();
    onChange([...rects, { id, ...initial }]);
    setSelected(id);
  };
  const remove = (id: string) => {
    onChange(rects.filter((r) => r.id !== id));
    if (id === selected) setSelected("");
  };

  return (
    <div className="flex flex-col">
      <label className="mb-2 text-lg font-bold">{label}</label>
      {selected && <p className="mb-1">Tap the photo to place the bar.</p>}
      <div className="flex flex-col gap-2 mb-3">
        {rects.map((rect, index) => {
          const isSelected = rect.id === selected;
          return (
            <div key={rect.id}>
              <button
                type="button"
                aria-pressed={isSelected}
                className={`border border-black p-1 transition text-left w-2/3 ${
                  isSelected
                    ? "bg-green-600 text-white"
                    : "bg-gray-300 hover:bg-green-200"
                }`}
                onClick={() => setSelected(rect.id)}
              >
                Bar {index + 1}
              </button>
              <button
                type="button"
                onClick={() => remove(rect.id)}
                className="w-8 p-1 ml-1 bg-red-400 border border-black hover:bg-red-500"
                aria-label={`Delete rectangle ${index + 1}`}
              >
                ✖
              </button>
              {isSelected && (
                <button
                  type="button"
                  onClick={() => setSelected("")}
                  className="w-8 p-1 ml-1 text-red-400 bg-green-300 border border-black hover:bg-green-400"
                  aria-label="Done"
                >
                  ✔
                </button>
              )}
            </div>
          );
        })}
      </div>
      <button
        type="button"
        onClick={add}
        className="p-2 bg-green-500 border w-fit hover:bg-green-400"
      >
        + Add bar
      </button>
    </div>
  );
};

export default RectsControl;
