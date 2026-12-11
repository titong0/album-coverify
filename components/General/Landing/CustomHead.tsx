import Head from "next/head";

const SITE = "https://album-coverify.vercel.app";

type CustomHeadProps = { name: string; slug: string; example: string };

const CustomHead: React.FC<CustomHeadProps> = ({ name, slug, example }) => {
  const title = `${name} album cover generator`;
  const description = `Turn your photos into a cover like ${name}`;
  const url = `${SITE}/editors/${slug}/`;
  const image = `${SITE}/examples/${example}`;
  return (
    <Head>
      <title>{title}</title>
      <meta name="description" content={description} />

      <meta property="og:url" content={url} />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      <meta property="og:image:secure_url" content={image} />
      <meta property="og:image:type" content="image/png" />
      <meta property="og:image:alt" content={`Custom ${name} cover`} />
      <meta property="og:image:width" content="1000" />
      <meta property="og:image:height" content="1000" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta property="twitter:domain" content="album-coverify.vercel.app" />
      <meta property="twitter:url" content={url} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
    </Head>
  );
};

export default CustomHead;
