import CustomHead from "../components/General/Landing/CustomHead";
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
      <CustomHead
        path="/"
        title="Album Coverify"
        description="Put your photo on an album cover. Pick a record and edit it for free."
      />
      <div className="landing-bg">
        <h1 className="sr-only">Turn your photo into an album cover</h1>
        <AlbumCardsDisplay albums={albums} />
        <GuestEditors />
      </div>
    </>
  );
};

export default Index;
