import { photo } from "../../src/covers/photo";
import type { ImageParam } from "../../src/cover";

const portraits = (["portrait", "man", "studio", "wall", "suit"] as const).map(
  photo,
);

type Props = {
  initial: ImageParam;
  current: string;
  choose: (image: ImageParam) => void;
  disabled?: boolean;
  label?: string;
};

export default function SamplePhotos({
  initial,
  current,
  choose,
  disabled,
  label,
}: Props) {
  const samples = [
    initial,
    ...portraits.filter((p) => p.src !== initial.src),
  ].slice(0, 5);
  return (
    <div
      className="sample-photos"
      role="group"
      aria-label={label ? label + " sample photos" : "Sample photos"}
    >
      {samples.map((image, i) => {
        const name = i === 0 ? "Original sample" : "Sample photo " + (i + 1);
        return (
          <button
            type="button"
            key={image.src}
            aria-label={name}
            title={name}
            disabled={disabled}
            aria-pressed={image.src === current}
            onClick={() => {
              if (current !== image.src) choose(image);
            }}
          >
            <img
              src={
                "/examples/preview/photo-" +
                image.src.split("/").pop() +
                ".webp"
              }
              alt=""
              draggable={false}
            />
          </button>
        );
      })}
    </div>
  );
}
