import { GetStaticPaths, GetStaticProps } from "next";
import CoverEditor from "../../components/Editor/CoverEditor";
import CustomHead from "../../components/General/Landing/CustomHead";
import RemoveBgAlert from "../../components/General/Landing/RemoveBgAlert";
import { COVERS, getCover } from "../../src/covers";

type Props = { slug: string };

const EditorPage = ({ slug }: Props) => {
  // Definitions hold functions, so only the slug crosses getStaticProps.
  const cover = getCover(slug)!;
  return (
    <>
      <CustomHead name={cover.title} slug={cover.slug} example={cover.example} />
      <div className="bg-zinc-300">
        <h1 className="p-12 text-4xl text-center">{cover.ui.heading ?? cover.title}</h1>
        {cover.ui.needsTransparentBg && <RemoveBgAlert />}
        {/* key: fresh editor state when navigating between covers */}
        <CoverEditor key={cover.slug} cover={cover} />
      </div>
    </>
  );
};

export const getStaticPaths: GetStaticPaths = () => ({
  paths: COVERS.map((cover) => ({ params: { slug: cover.slug } })),
  fallback: false,
});

export const getStaticProps: GetStaticProps<Props> = ({ params }) => ({
  props: { slug: String(params?.slug) },
});

export default EditorPage;
