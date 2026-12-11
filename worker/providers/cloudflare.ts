import { imageSize } from "image-size";
import type { ImageProvider } from "./index";

export function cloudflareProvider(ai: Ai): ImageProvider {
  return {
    async generate({ image, mime, prompt, seed }) {
      const form = new FormData();
      form.set("input_image_0", new Blob([image], { type: mime }), mime === "image/png" ? "input.png" : "input.jpg");
      form.set("prompt", prompt);
      form.set("width", "1024");
      form.set("height", "1024");
      form.set("seed", String(seed));
      const encoded = new Response(form);
      const result = await ai.run("@cf/black-forest-labs/flux-2-klein-4b", {
        multipart: { body: encoded.body!, contentType: encoded.headers.get("Content-Type")! },
      });
      if (!result.image) throw new Error("Missing generated image");
      const bytes = Uint8Array.from(atob(result.image), char => char.charCodeAt(0));
      const { type } = imageSize(bytes);
      if (type !== "jpg" && type !== "png" && type !== "webp") throw new Error("Unexpected model output");
      return { bytes, mime: type === "jpg" ? "image/jpeg" : `image/${type}` };
    },
  };
}
