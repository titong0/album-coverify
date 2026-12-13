import Head from "next/head";
import { SITE } from "../../../src/site";

type Props =
  | { name: string; slug: string; example: string }
  | { title: string; path: string; description: string };

export default function CustomHead(props: Props) {
  const editor = "slug" in props;
  const title = editor ? `${props.name} album cover generator` : props.title;
  const description = editor
    ? `Make your own ${props.name} cover with a photo and save it as a PNG.`
    : props.description;
  const url = SITE + (editor ? `/editors/${props.slug}` : props.path);
  const image = SITE + (editor ? `/examples/${props.example}` : "/LANDING.png");
  return (
    <Head>
      <title>{title}</title>
      <link rel="canonical" href={url} />
      <meta name="description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      <meta
        property="og:image:alt"
        content={editor ? `Custom ${props.name} cover` : "Album Coverify"}
      />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
    </Head>
  );
}
