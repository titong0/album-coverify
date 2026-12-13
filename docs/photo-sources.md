# Editor sample photos

The catalog uses local copies of these [Unsplash](https://unsplash.com/license) photos. User uploads replace the examples in the browser.

| File or example | Source |
| --- | --- |
| smile.jpg and agc.png (processed) | [Portrait](https://images.unsplash.com/photo-1527980965255-d3b416303d12) |
| city.jpg | [Bridge](https://images.unsplash.com/photo-1518391846015-55a9cc003b25) |
| crowd.jpg | [Concert](https://images.unsplash.com/photo-1501386761578-eac5c94b800a) |
| man.jpg | [Portrait](https://images.unsplash.com/photo-1506794778202-cad84cf45f1d) |
| portrait.jpg | [Portrait](https://images.unsplash.com/photo-1531123897727-8f129e1688ce) |
| studio.jpg | [Studio portrait](https://images.unsplash.com/photo-1534528741775-53994a69daeb) |
| suit.jpg | [Portrait](https://images.unsplash.com/photo-1500648767791-00dcc994a43e) |


The font directories include the license for each font. A Great Chaos uses the supplied prototype textures and loads MediaPipe Tasks Vision, its WebAssembly runtime and models when users choose their own photo. The five demo portraits load local landmarks and lossless maps from `public/agc/samples/`. Each map matches the original photo fitted into the 1000 × 1000 analysis canvas. Red stores person confidence and green stores clothing confidence. Regenerate the corresponding map and landmark coordinates if a source photo changes. Inference happens on the device.

## Studio layers

The DAMN. demo portrait (wall.jpg), brick wall, courtyard, reflective metal mask, concert crowd, two stage divers, pool and tropical fabric in `public/assets/studio` are generated photographic assets. These are fixed resources bundled with the site. Editing does not call a generative API. Demo portraits have matching cached silhouettes and eye positions so they render immediately, including in the headless CLI.

The mask images store silhouette opacity in alpha and clothing confidence in red. The browser computes both for a new upload in a dedicated worker using the same MediaPipe models as A Great Chaos. Eye coordinates and the subject box refer to pixels in the decoded source, even if the matte is stored at a smaller size. Replacing a sample photo requires regenerating its matching data. A bare photo path supplied to the CLI intentionally clears the demo's matte and landmarks. Use a cutout or pass the matching portrait data for headless compositing.
