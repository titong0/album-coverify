import CustomHead from "../components/General/Landing/CustomHead";
import InfoPanel from "../components/General/Landing/InfoPanel";

export default function Credits() {
  return (
    <div className="deck-editor">
      <CustomHead
        path="/credits"
        title="Credits | Album Coverify"
        description="See the people and tools behind Album Coverify."
      />
      <InfoPanel page="credits" />
    </div>
  );
}
