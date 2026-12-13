# album-coverify
Use the sampler to make album covers from your own photos. The 19 catalog renderers run in the browser or Node. A Great Chaos uses its own browser canvas and shares the framing controls.

Run `npm ci` and `npm run check:release` before publishing. See the [Pages release checklist](docs/cloudflare-deploy.md) and [request replies](docs/avisos-tapas.md).

## How it works

The cover renderer is a small library with no React or DOM dependency, so the
same code draws in the browser and in Node (tests, CLI).

```
src/cover/             renderer core
  Drawer.ts            drawing helpers (backgrounds, images, text, filters)
  effects.ts           threshold (WLR), pixelate (MBDTF)
  definition.ts        CoverDefinition: defaults + draw() + editor controls
  render.ts            renderCover(cover, params, { platform })
  platform/browser.ts  <img>, FontFace, document canvas (used by the site)
  platform/node.ts     @napi-rs/canvas (tests and CLI only)
src/covers/            one file per album + index.ts registry
components/Editor/     generic editor built from a cover's `controls`
pages/editors/[slug]   one static page per registered cover
```

### Adding a cover

1. Put the background/overlay images in `public/assets/`, default photos in
   `public/defaults/`, a thumbnail in `public/examples/` and any font in `public/fonts/`.
2. Create `src/covers/<slug>.ts` with `defineCover({...})`: `defaults` (the
   params), `draw(drawer, params)`, `controls` (text, color, range, checkbox,
   image, rects) and `ui` (download colors, file name). Copy a similar cover.
3. Add it to `COVERS` in `src/covers/index.ts`. The page, the home card and the
   default-render test appear automatically. Add the public URL to `public/sitemap.xml`.
4. `npm run test:update` to record its snapshot, look at
   `tests/__output__/<slug>.png`, commit.

### Rendering without the site

```sh
npm run render -- --list                       # covers and their params
npm run render -- tlop -o out.png              # defaults
npm run render -- tlop --set title="MY LIFE" --set 'firstImage={"size":1.3}' \
  --image secondImage=photo.jpg -o out.png
npm run render -- --all -o renders/            # every cover with defaults
```

### Tests

`npm test` renders every headless cover (defaults plus some variants) in Node and compares
them with the downscaled snapshots in `tests/__snapshots__/`. Full-size renders
and red diff masks go to `tests/__output__/` (ignored by git). After an intended
visual change: `npm run test:update`.

Node uses Skia like Chrome; image placement matches the browser exactly. Text
can differ slightly at the edges because the fonts differ: "Helvetica" maps
to Liberation Sans, and "monospace" to Liberation Mono, which is not necessarily
what each browser uses.
