const baseOpening = "Edit this photo into a dark, grainy rap album cover. Keep the same person: same head angle, same hair shape and length, same pose and framing.";
const laughingOpening = "Edit this photo into a dark, grainy rap album cover. Keep the same person: same face, identity, hair shape and length. Change only the pose: turn the head about 30 degrees toward the left side of the image, chin slightly raised, mouth open in a wide laugh so the upper teeth show; shoulders slightly turned; framed from the chest up.";
const poseOpening = "Edit this photo into a dark, grainy rap album cover. Keep the same person: same face, identity, hair shape and length. Change only the pose: turn the head toward the left side of the image and raise the chin very slightly. Keep the same mouth expression, shoulders and framing.";

const treatment = `The person becomes a pure black silhouette, completely backlit: face, hair, skin and clothes are all solid black, eyes, nose and skin texture are invisible, only the outline is readable. Background: flat, even medium gray (50% gray) with coarse film grain, no vignette, no gradient, no light spot behind the head.

Teeth: at the actual lip seam, expose a thin strip of densely set tiny diamonds bound together in one tooth-shaped silver grill, covering exactly the visible teeth and following the smile line; it ends at the corners of the mouth and is never wider than the mouth. The lips stay black. Small sharp points of sparkle, not a solid white glow, not a few large stones.

Neck: heavy iced-out silver jewelry that clearly stands out: a thick diamond Cuban link chain plus a diamond tennis chain with a single small plain cross pendant. No other pendants.

The grill and chains are the only bright near-white details, slightly blown out with a soft haze. Low-resolution, degraded, grainy, slightly blurry flash photo texture. No text, no logos, no extra people.`;

export function buildPrompt(pose: boolean, laugh: boolean) {
  const opening = pose ? (laugh ? laughingOpening : poseOpening) : baseOpening;
  return `${opening}\n\n${treatment}`;
}
