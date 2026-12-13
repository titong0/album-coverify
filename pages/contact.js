import Head from "next/head";
import InfoPanel from "../components/General/Landing/InfoPanel";

export default function Contact() {
  return (
    <div className="deck-editor">
      <Head>
        <title>Contact | Album Coverify</title>
      </Head>
      <InfoPanel page="contact" />
    </div>
  );
}
