// Shared by the React editors and the standalone Chaos canvas. Offsets are
// measured on the finished cover, independent of the displayed canvas size.
export const placement = { dx: 0, dy: 0, zoom: 100, angle: 0 };

export function frameGesture() {
  const pointers = new Map();
  let start;
  const limit = (n, min, max) => Math.max(min, Math.min(max, Math.round(n)));

  return {
    end(id) {
      pointers.delete(id);
      start = undefined;
      return pointers.size;
    },
    read(
      event,
      value,
      {
        size = 1000,
        scale = 1,
        tilt = 0,
        bound = 920,
        min = 25,
        max = 290,
      } = {},
    ) {
      const { type, pointerId, currentTarget } = event;
      function move(origin, x, y) {
        const t = (-tilt * Math.PI) / 180;
        return {
          dx: limit(
            origin.dx + (x * Math.cos(t) - y * Math.sin(t)) / scale,
            -bound,
            bound,
          ),
          dy: limit(
            origin.dy + (x * Math.sin(t) + y * Math.cos(t)) / scale,
            -bound,
            bound,
          ),
        };
      }
      if (type === "keydown") {
        const step = event.shiftKey ? 25 : 4;
        const delta = {
          ArrowLeft: [-step, 0],
          ArrowRight: [step, 0],
          ArrowUp: [0, -step],
          ArrowDown: [0, step],
        }[event.key];
        if (!delta) return;
        event.preventDefault();
        return move(value, delta[0], delta[1]);
      }
      if (type === "pointerdown") {
        if (event.button !== 0 || pointers.size >= 2) return;
        currentTarget.setPointerCapture(pointerId);
      } else if (!pointers.has(pointerId)) return;

      pointers.set(pointerId, { x: event.clientX, y: event.clientY });
      const [a, b] = Array.from(pointers.values());
      const distance = b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
      if (!start || type === "pointerdown") {
        const surface = currentTarget.closest(".artwork") || currentTarget;
        start = {
          ...a,
          ...value,
          distance,
          units: size / surface.getBoundingClientRect().width,
        };
        return;
      }
      if (b) {
        if (!start.distance || !start.zoom) return;
        return {
          zoom: limit((start.zoom * distance) / start.distance, min, max),
        };
      }
      return move(
        start,
        (a.x - start.x) * start.units,
        (a.y - start.y) * start.units,
      );
    },
  };
}
