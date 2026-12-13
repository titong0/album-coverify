import React from "react";
import styles from "./GuestEditors.module.css";

const editors = [
  {
    title: "brat",
    artist: "Charli xcx",
    maker: "Charli xcx & Atlantic Records",
    href: "https://www.bratgenerator.com/",
    hint: "Tap the green circle and type. Take a screenshot to save it.",
    mark: "brat",
  },
  {
    title: "ye",
    artist: "Kanye West",
    maker: "Yenerator",
    href: "https://yenerator.com/",
    hint: "Write over the mountains or use your own photo.",
    mark: "ye",
  },
  {
    title: "Midnights",
    artist: "Taylor Swift",
    maker: "Midnights Maker by waylaidwanderer",
    href: "https://midnightsmaker.com/",
    hint: "Use your own photo and album title. You can write the tracklist for both sides.",
    mark: "midnights",
  },
  {
    title: "If You’re Reading This It’s Too Late",
    artist: "Drake",
    maker: "Rik Lomas & Simon Whybray",
    href: "https://www.ifyouretypingthisitstoolate.com/",
    hint: "Type anything in the handwriting from Drake's mixtape.",
    mark: "drake",
  },
];

export default function GuestEditors() {
  return (
    <section className={styles.guests} aria-labelledby="guest-editors">
      <h2 id="guest-editors">Cover editors by other creators</h2>
      <ul>
        {editors.map(({ title, artist, href, maker, mark, hint }) => (
          <li key={href}>
            <a href={href} target="_blank" rel="noopener noreferrer">
              <span className={styles[mark]} aria-hidden="true">
                {mark === "drake" ? "If you’re reading this" : title}
              </span>
              <div>
                <h3>{title}</h3>
                <p>{artist}</p>
              </div>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18">
                <path d="M3 15 15 3M4 3h11v11" fill="none" stroke="currentColor" strokeWidth="1.75" />
              </svg>
              <p>{hint}</p>
              <small>{maker}</small>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
