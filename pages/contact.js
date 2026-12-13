import CustomHead from "../components/General/Landing/CustomHead";
import InfoPanel from "../components/General/Landing/InfoPanel";

export default function Contact() {
  return (
    <div className="deck-editor">
      <CustomHead
        path="/contact"
        title="Contact | Album Coverify"
        description="Request an album or get in touch about the editors."
      />
      <InfoPanel page="contact" />
    </div>
  );
}
