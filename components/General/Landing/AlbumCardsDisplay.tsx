import React, { useRef, useState } from "react";
import { bankFor } from "./banks";
import NavBar from "./NavBar";
import { useRouter } from "next/router";
import { enterRecord } from "./enterRecord";
import Link from "next/link";
import type { CoverDefinition } from "../../../src/cover";
import styles from "./Sampler.module.css";

import { vinyl } from "../../Editor/vinyl";
type Album = Pick<CoverDefinition, "slug" | "title" | "author" | "example">;

export default function AlbumCardsDisplay({ albums }: { albums: Album[] }) {
  const count = albums.length;
  const [index, select] = useState(
    Math.max(
      0,
      albums.findIndex((a) => a.slug === "illmatic"),
    ),
  );
  const [columns, setColumns] = useState(5);
  const pads = useRef<HTMLDivElement>(null);
  const bank = bankFor(index, count);
  const { start } = bank;
  const album = albums[index];
  const record = useRef<HTMLElement>(null);
  const router = useRouter();
  const href = `/editors/${album.slug}`;
  const open = (event: React.MouseEvent<HTMLAnchorElement>) => {
    try {
      sessionStorage.setItem("sampler-selection", album.slug);
    } catch {}
    if (
      !record.current ||
      event.button ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !record.current.animate
    )
      return;
    event.preventDefault();
    void enterRecord(record.current, () => router.push(href));
  };
  React.useEffect(() => {
    const portrait = matchMedia("(max-aspect-ratio: 13/25)");
    const sync = () => setColumns(portrait.matches ? 4 : 5);
    sync();
    portrait.addEventListener("change", sync);
    return () => portrait.removeEventListener("change", sync);
  }, []);
  React.useEffect(() => {
    try {
      const saved = sessionStorage.getItem("sampler-selection");
      const previous = albums.findIndex((a) => a.slug === saved);
      if (previous >= 0) select(previous);
    } catch {}
  }, []);
  const edit = `Edit ${album.title} by ${album.author}`;
  const step = (delta: number) =>
    select((current) => (current + delta + count) % count);

  return (
    <section className={styles.machine} aria-label="Album cover sampler">
      <div className={styles.rack}>
        <div className={styles.top}>
          <div className={styles.lights} aria-hidden="true">
            {Array.from({ length: columns }, (_, column) => (
              <i
                key={column}
                className={column === index % columns ? styles.on : undefined}
              />
            ))}
          </div>
          <NavBar />
        </div>
        <div
          ref={pads}
          className={styles.pads}
          role="group"
          aria-label="Choose a cover"
        >
          {albums
            .slice(start, bank.end)
            .map(({ slug, title, author, example }, slot) => (
              <button
                key={slug}
                type="button"
                title={`${title} — ${author}`}
                aria-label={`${title} by ${author}`}
                aria-pressed={start + slot === index}
                onClick={() => select(start + slot)}
                onKeyDown={(event) => {
                  const offsets: Record<string, number> = {
                    ArrowUp: -columns,
                    ArrowDown: columns,
                    ArrowLeft: -1,
                    ArrowRight: 1,
                  };
                  const delta = offsets[event.key];
                  if (!delta) return;
                  event.preventDefault();
                  const next = (start + slot + delta + count) % count;
                  select(next);
                  requestAnimationFrame(() =>
                    pads.current
                      ?.querySelectorAll("button")
                      [bankFor(next, count).slot]?.focus(),
                  );
                }}
              >
                <img
                  decoding="async"
                  src={`/examples/preview/${example}.webp`}
                  alt=""
                  draggable={false}
                />
              </button>
            ))}
        </div>
      </div>
      <div className={styles.panel}>
        <div className={styles.brand}>
          <b>AC–{count}</b>ALBUM COVERIFY
        </div>
        {bank.total > 1 ? (
          <div className={styles.banks}>
            <button
              aria-label="Previous bank"
              onClick={() => select(bank.move(-1))}
            >
              ‹
            </button>
            <span>
              {bank.number + 1}/{bank.total}
            </span>
            <button aria-label="Next bank" onClick={() => select(bank.move(1))}>
              ›
            </button>
          </div>
        ) : (
          <div className={styles.speaker} aria-hidden="true" />
        )}
        <Link
          prefetch={false}
          href={href}
          onClick={open}
          aria-label={edit}
          className={styles.sleeve}
        >
          <i
            ref={record}
            className={styles.record}
            style={
              {
                "--vinyl": vinyl[album.slug] || "#454545",
              } as React.CSSProperties
            }
          />
          <img
            decoding="async"
            src={`/examples/preview/${album.example}.webp`}
            alt=""
            draggable={false}
          />
        </Link>
        <div className={styles.screen} aria-live="polite" aria-atomic="true">
          <strong>{album.title}</strong>
          <span>{album.author}</span>
          <i style={{ width: ((index + 1) / count) * 100 + "%" }} />
        </div>
        <div className={styles.controls}>
          <button
            type="button"
            aria-label="Previous cover"
            onClick={() => step(-1)}
          >
            ←
          </button>
          <Link prefetch={false} href={href} onClick={open} aria-label={edit}>
            EDIT
          </Link>
          <button type="button" aria-label="Next cover" onClick={() => step(1)}>
            →
          </button>
        </div>
      </div>
    </section>
  );
}
