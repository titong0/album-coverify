import Head from "next/head";
import AlbumCardsDisplay from "../components/General/Landing/AlbumCardsDisplay";
import GuestEditors from "../components/General/Landing/GuestEditors";
import { catalog } from "../src/covers";
import { vinyl } from "../components/Editor/vinyl";

export function getStaticProps() {
  const order = Object.keys(vinyl);
  const rank = (slug) => (slug in vinyl ? order.indexOf(slug) : order.length);
  const albums = catalog
    .map(({ slug, title, author, example }) => ({
      slug,
      title,
      author,
      example,
    }))
    .sort((a, b) => rank(a.slug) - rank(b.slug));
  return { props: { albums } };
}

const Index = ({ albums }) => {
  return (
    <>
      <Head>
        <title>Album coverify</title>
        <meta
          name="description"
          content="Put your photo on an album cover. Pick a record and edit it for free."
        />
        {/* <!-- Facebook Meta Tags --> */}
        <meta property="og:url" content="https://album-coverify.vercel.app/" />
        <meta property="og:type" content="website" />
        <meta property="og:title" content="album cover generator" />
        <meta
          property="og:description"
          content="Put your photo on an album cover. Pick a record and edit it for free."
        />{" "}
        <meta
          property="og:image"
          content="Photo of the landing page showcasing the different album covers"
        />
        {/* <!-- Twitter Meta Tags --> */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta property="twitter:domain" content="album-coverify.vercel.app" />
        <meta
          property="twitter:url"
          content="https://album-coverify.vercel.app/"
        />
        <meta name="twitter:title" content="Album coverify" />
        <meta
          name="twitter:description"
          content="Put your photo on an album cover. Pick a record and edit it for free."
        />
        <meta
          name="twitter:image"
          content="https://album-coverify.vercel.app/LANDING.png"
        />
        {/* <!-- Meta Tags Generated via https://www.opengraph.xyz --> */}
        <meta
          property="og:image:secure_url"
          content={`https://album-coverify.vercel.app/LANDING.png`}
        />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:alt" content="Different album covers" />
        <meta property="og:image:width" content="1920" />
        <meta property="og:image:height" content="1080" />
      </Head>
      <div className="landing-bg">
        <h1 className="sr-only">Turn your photo into an album cover</h1>
        <AlbumCardsDisplay albums={albums} />
        <GuestEditors />
      </div>
    </>
  );
};

export default Index;
