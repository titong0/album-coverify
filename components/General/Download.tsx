import React from "react";

type DownloadProps = {
  imageUrl: string | null;
  /** File name without extension. */
  fileName: string;
  buttonStyle: string;
  bg: string;
};

const Download: React.FC<DownloadProps> = ({ imageUrl, fileName, buttonStyle, bg }) => (
  <div className={`sm:flex justify-center w-full gap-2 sm:gap-2 p-2 py-6 mt-4 ${bg}`}>
    <div className="flex flex-col w-full max-w-md border-4 rounded-sm">
      {imageUrl && <img className="w-full bg-red-300 border-b-2" alt="Your custom cover" src={imageUrl} />}
      <a
        className={`p-6 font-bold text-lg rounded-sm ${buttonStyle} filter transition hover:brightness-75 text-center`}
        href={imageUrl ?? undefined}
        download={`${fileName}.png`}
        aria-disabled={!imageUrl}
      >
        Download Image
      </a>
    </div>
  </div>
);

export default Download;
