import { expect, it } from "vitest";
import { bankFor } from "../components/General/Landing/banks";

it("needs no bank switch until the 21st cover", () => {
  expect(bankFor(19, 20).total).toBe(1);
  expect(bankFor(19, 21).move(1)).toBe(20);
  expect(bankFor(20, 21).move(1)).toBe(0);
});

it("keeps the pad position when possible and wraps both ways", () => {
  const third = bankFor(42, 43);
  expect(third).toMatchObject({ number: 2, total: 3, start: 40, slot: 2 });
  expect(third.move(1)).toBe(2);
  expect(third.move(-1)).toBe(22);
  expect(bankFor(2, 43).move(-1)).toBe(42);
  expect(bankFor(38, 43).move(1)).toBe(42);
});
