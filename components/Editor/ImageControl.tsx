import React, { useState } from "react";
import { ImageParam } from "../../src/cover";
import Cropper from "../General/Cropper";
import RangeInput from "../Inputs/RangeInput";

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

type ImageControlProps = {
  name: string;
  label?: string;
  image: ImageParam;
  onChange: (image: ImageParam) => void;
  aspect: number;
  size?: { min: number; max: number; step: number };
  position?: { min: number; max: number; step: number; pixelsPerUnit: number };
};

/** Upload + crop, plus optional size and position sliders. */
const ImageControl: React.FC<ImageControlProps> = ({
  name,
  label,
  image,
  onChange,
  aspect,
  size,
  position,
}) => {
  // The cropper always works on the last uploaded (uncropped) image.
  const [uncropped, setUncropped] = useState(image.src);
  const update = (changes: Partial<ImageParam>) => onChange({ ...image, ...changes });

  const upload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) return alert("Image too big!");
    const url = URL.createObjectURL(file);
    setUncropped(url);
    update({ src: url });
  };

  return (
    <div className="flex flex-col p-4 my-4 mr-2 bg-gray-200 border border-l-0 border-black w-100">
      <label className="text-xl leading-10" htmlFor={name}>
        {label ?? "Your image"}
      </label>
      <input
        id={name}
        name={name}
        type="file"
        accept="image/*"
        className="w-full p-2 my-1 text-white transition bg-gray-800 border border-black cursor-pointer hover:bg-gray-500"
        onChange={upload}
      />
      <Cropper setImage={(src) => update({ src })} imageSrc={uncropped} cropOptions={{ aspect }} />
      {size && (
        <RangeInput
          name={`${name}-size`}
          label={
            <>
              Size: <strong>{image.size ?? 1}</strong>
            </>
          }
          value={image.size ?? 1}
          setValue={(value) => update({ size: value })}
          {...size}
        />
      )}
      {position &&
        (["x", "y"] as const).map((axis) => (
          <RangeInput
            key={axis}
            name={`${name}-${axis}`}
            label={
              <>
                {axis.toUpperCase()} position: <strong>{(image[axis] ?? 0) / position.pixelsPerUnit}</strong>
              </>
            }
            value={image[axis] ?? 0}
            setValue={(value) => update({ [axis]: value })}
            min={position.min}
            max={position.max}
            step={position.step}
          />
        ))}
    </div>
  );
};

export default ImageControl;
