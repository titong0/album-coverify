import dieLit from "./die-lit";
import goblin from "./goblin";
import becauseTheInternet from "./because-the-internet";
import aroundTheFur from "./around-the-fur";
import illmatic from "./illmatic";
import madvillainy from "./madvillainy";
import damn from "./damn";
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

/** Canvas covers shared by the site, CLI and snapshot suite. */
export const COVERS: CoverDefinition[] = [
  tlop,
  graduation,
  wlr,
  mbdtf,
  blonde,
  gkmc,
  igor,
  altIgor,
  soc,
  wolf,
  flowerBoy,
  cmiygl,
  dieLit,
  goblin,
  becauseTheInternet,
  aroundTheFur,
  illmatic,
  madvillainy,
  damn,
];

export function getCover(slug: string): CoverDefinition | undefined {
  return COVERS.find((cover) => cover.slug === slug);
}

// The landmark editor needs a live browser and owns its crop and mask state.
export const chaos = {
  slug: "agc",
  title: "A Great Chaos",
  author: "Ken Carson",
  example: "agc.png",
};
export const catalog = [...COVERS, chaos];
