import Head from "next/head";
import InfoPanel from "../components/General/Landing/InfoPanel";

export default function Credits() {
  return (
    <div className="deck-editor">
      <Head>
        <title>Credits | Album Coverify</title>
      </Head>
      <InfoPanel page="credits" />
    </div>
  );
}
