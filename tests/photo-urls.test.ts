import { afterEach, describe, expect, it, vi } from "vitest";
import {
  retainFramePhotos,
  retirePhotoUrl,
} from "../src/cover/platform/photoUrls";

describe("local photo lifetime", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps an upload alive through replacement until the last frame finishes", () => {
    const revoke = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => {});
    const image = { src: "blob:photo", portrait: { mask: "blob:mask" } };
    const finish = retainFramePhotos({ image, city: { src: "blob:street" } });
    const discard = retainFramePhotos({ image });
    retirePhotoUrl(image.src);
    retirePhotoUrl(image.portrait.mask);
    discard();
    expect(revoke).not.toHaveBeenCalled();
    finish();
    expect(revoke).toHaveBeenCalledWith("blob:photo");
    expect(revoke).toHaveBeenCalledWith("blob:mask");
    expect(revoke).toHaveBeenCalledTimes(2);
    retirePhotoUrl("blob:street");
    expect(revoke).toHaveBeenCalledWith("blob:street");
  });

  it("leaves an undoable photo available and releases a shared URL only once", () => {
    const revoke = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => {});
    const image = { src: "blob:photo" };
    retainFramePhotos({ image })();
    expect(revoke).not.toHaveBeenCalled();
    const cancel = retainFramePhotos({ firstImage: image, secondImage: image });
    retirePhotoUrl(image.src);
    cancel();
    cancel();
    expect(revoke).toHaveBeenCalledExactlyOnceWith(image.src);
  });
});
