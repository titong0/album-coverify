export type InfoPage = "contact" | "credits";

export default function InfoPanel({ page }: { page: InfoPage }) {
  return (
    <article className="deck-info">
      <header className="deck-title">
        <div>
          <span>Album Coverify</span>
          <h1>{page === "contact" ? "Contact" : "Credits"}</h1>
        </div>
      </header>
      {page === "contact" ? (
        <>
          <p>
            Want another album on the sampler? Send me the artist and album
            title. I’ll see if I can turn the cover into an editor.
          </p>
          <a className="readout" href="mailto:augustoerrecarte@gmail.com">
            augustoerrecarte@gmail.com
          </a>
        </>
      ) : (
        <ul>
          <li>
            <a href="https://www.youtube.com/c/GameHAX">GameHAX</a>Blonde
            typeface
          </li>
          <li>
            <a href="https://www.reddit.com/r/FrankOcean/comments/v5j81c/comment/iba9ze8/">
              r/FrankOcean
            </a>
            Blonde cover template
          </li>
          <li>
            <a href="https://ai.google.dev/edge/mediapipe/solutions/vision/image_segmenter">
              MediaPipe
            </a>
            Portrait cutouts
          </li>
        </ul>
      )}
    </article>
  );
}
