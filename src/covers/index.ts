import { CoverDefinition } from "../cover";
import altIgor from "./alt-igor";
import blonde from "./blonde";
import cmiygl from "./cmiygl";
import flowerBoy from "./flower-boy";
import gkmc from "./gkmc";
import graduation from "./graduation";
import igor from "./igor";
import mbdtf from "./mbdtf";
import soc from "./soc";
import tlop from "./tlop";
import wlr from "./wlr";
import wolf from "./wolf";

/** Every cover on the site. Adding a cover = one file here + its assets. */
export const COVERS: CoverDefinition[] = [
  tlop, graduation, wlr, mbdtf, blonde, gkmc, igor, altIgor, soc, wolf, flowerBoy, cmiygl,
];

export function getCover(slug: string): CoverDefinition | undefined {
  return COVERS.find((cover) => cover.slug === slug);
}
