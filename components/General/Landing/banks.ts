// A bank always holds 20 pads, whether laid out 5×4 or 4×5.
const capacity = 20;

export function bankFor(index: number, count: number) {
  const number = Math.floor(index / capacity);
  const total = Math.ceil(count / capacity);
  const start = number * capacity;
  const slot = index - start;
  return {
    number,
    total,
    start,
    end: start + capacity,
    slot,
    move(delta: -1 | 1) {
      const target = (number + delta + total) % total;
      return Math.min(target * capacity + slot, count - 1);
    },
  };
}
