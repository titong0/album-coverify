import CustomHead from "../../components/General/Landing/CustomHead";
import { chaos } from "../../src/covers";

export default function ChaosEditor() {
  return (
    <>
      <CustomHead
        name={chaos.title}
        slug={chaos.slug}
        example={chaos.example}
      />
      <iframe
        title={chaos.title}
        src="/agc/index.html"
        allow="web-share"
        className="block w-full border-0"
        style={{ height: "calc(100dvh - 52px)" }}
      />
    </>
  );
}
