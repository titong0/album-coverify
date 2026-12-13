import StudioEditor from "../../components/Editor/Studio";
import { GetStaticPaths, GetStaticProps } from "next";
import CoverEditor from "../../components/Editor/CoverEditor";
import CustomHead from "../../components/General/Landing/CustomHead";
import { COVERS, getCover } from "../../src/covers";

type Props = { slug: string };

const EditorPage = ({ slug }: Props) => {
  // Definitions hold functions, so only the slug crosses getStaticProps.
  const cover = getCover(slug)!;
  const Editor = cover.ui.studio ? StudioEditor : CoverEditor;
  return (
    <>
      <CustomHead name={cover.title} slug={cover.slug} example={cover.example} />
      <Editor key={cover.slug} cover={cover} />
    </>
  );
};

export const getStaticPaths: GetStaticPaths = () => ({
  paths: COVERS.map((cover) => ({ params: { slug: cover.slug } })),
  fallback: false,
});

export const getStaticProps: GetStaticProps<Props> = ({ params }) => ({
  props: {
    slug: String(params?.slug),
  },
});

export default EditorPage;
