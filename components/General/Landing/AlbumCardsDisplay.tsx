import React from "react";
import AlbumCard from "./AlbumCard";
import { COVERS } from "../../../src/covers";

const ALBUMS = [...COVERS].sort((a, b) => a.author.localeCompare(b.author));

const AlbumCardsDisplay: React.FC = () => {
  return (
    <div
      className={`grid grid-cols-[repeat(auto-fit,minmax(175px,1fr))] gap-4 sm:m-12 justify-center`}
    >
      {ALBUMS.map((cover) => (
        <AlbumCard
          title={cover.title}
          author={cover.author}
          href={`/editors/${cover.slug}`}
          imageUrl={`/examples/${cover.example}`}
          key={cover.slug}
        />
      ))}
    </div>
  );
};

export default AlbumCardsDisplay;
