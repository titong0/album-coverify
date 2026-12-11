import type { ImageProvider } from "./index";

export const mockProvider: ImageProvider = {
  async generate({ image, mime }) {
    return { bytes: image, mime };
  },
};

/** Always fails, to exercise the refund path locally. */
export const mockFailProvider: ImageProvider = {
  async generate() {
    throw new Error("Simulated provider failure");
  },
};
