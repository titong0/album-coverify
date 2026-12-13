import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import InfoPanel, { InfoPage } from "./InfoPanel";

export default function NavBar() {
  const home = useRouter().pathname === "/";
  const dialog = useRef<HTMLDialogElement>(null);
  const [page, setPage] = useState<InfoPage>("contact");
  return (
    <>
      <nav className="deck-nav" aria-label="Main">
        {home ? (
          <a href="#guest-editors">More covers ↓</a>
        ) : (
          <>
            <Link href="/">← All covers</Link>
            <span className="deck-vents" aria-hidden="true" />
          </>
        )}
        {(["contact", "credits"] as const).map((key) => (
          <a
            key={key}
            href={`/${key}`}
            aria-haspopup="dialog"
            onClick={(event) => {
              if (
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              )
                return;
              event.preventDefault();
              setPage(key);
              dialog.current?.showModal();
            }}
          >
            {key === "contact" ? "Contact" : "Credits"}
          </a>
        ))}
      </nav>
      <dialog
        ref={dialog}
        aria-label={page}
        className="deck-editor deck-dialog"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
      >
        <InfoPanel page={page} />
        <button
          className="deck-close"
          aria-label="Close"
          onClick={() => dialog.current?.close()}
        >
          ×
        </button>
      </dialog>
    </>
  );
}
