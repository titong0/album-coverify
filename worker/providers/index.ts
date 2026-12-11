export interface ImageProvider {
  generate(input: {
    image: Uint8Array<ArrayBuffer>;
    mime: string;
    prompt: string;
    seed: number;
  }): Promise<{ bytes: Uint8Array<ArrayBuffer>; mime: string }>;
}
