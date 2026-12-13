// The same assertions run against out/ and the public Pages origin.
// No uploads, promo requests or AI calls.
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { catalog, COVERS } from "../src/covers";
import { SITE } from "../src/site";

const live = process.argv.includes("--live");
const assets = new Set([
  "/deck.css",
  "/frame.js",
  "/crop.js",
  "/studio/portrait.js",
  "/tonearm.svg",
]);
const pages = [
  "/",
  "/contact",
  "/credits",
  ...catalog.map((c) => "/editors/" + c.slug),
];

async function request(path: string, method = "GET") {
  const res = await fetch(SITE + path, {
    method,
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(res.status, 200, `${path} returned ${res.status}`);
  assert.equal(
    new URL(res.url).origin,
    SITE,
    "Unexpected redirect for " + path,
  );
  return res;
}

async function read(path: string) {
  if (live) return (await request(path)).text();
  const file =
    path === "/" ? "/index.html" : pages.includes(path) ? path + ".html" : path;
  return readFile("out" + file, "utf8");
}

async function check() {
  const replies = await readFile("docs/avisos-tapas.md", "utf8");
  const links = Array.from(
    replies.matchAll(/\[([^\]]+)\]\((https:\/\/[^)]+)\)/g),
  );
  assert.equal(links.length, 9, "Expected a link for each requested album");
  assert.equal(
    new Set(links.map((m) => m[2])).size,
    links.length,
    "Duplicate email link",
  );
  for (const [, title, link] of links) {
    const cover = catalog.find((c) => c.title === title);
    assert.ok(cover, title);
    assert.equal(link, SITE + "/editors/" + cover.slug, title);
  }
  const map = await read("/sitemap.xml");
  const urls = Array.from(map.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1]);
  assert.deepEqual(
    urls.sort(),
    pages.map((p) => SITE + p).sort(),
    "Outdated sitemap",
  );
  assert.ok(
    (await read("/robots.txt")).includes("Sitemap: " + SITE + "/sitemap.xml"),
  );
  for (const icon of JSON.parse(await read("/site.webmanifest")).icons)
    assets.add(icon.src);
  const builds = new Set<string>();
  for (const path of pages) {
    const html = await read(path);
    const head = html.split("</head>")[0];
    assert.equal(head.match(/rel="canonical"/g)?.length, 1, path);
    assert.ok(head.includes(`rel="canonical" href="${SITE}${path}"`), path);
    assert.ok(
      head.includes(`property="og:url" content="${SITE}${path}"`),
      path,
    );
    const cover = catalog.find((c) => path === "/editors/" + c.slug);
    const image = cover ? "/examples/" + cover.example : "/LANDING.png";
    assert.ok(
      head.includes(`property="og:image" content="${SITE}${image}"`),
      path,
    );
    assets.add(image);
    const data = html.match(
      /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/,
    );
    assert.ok(data, "Missing Next data for " + path);
    const { buildId, props } = JSON.parse(data[1]);
    assert.ok(buildId);
    builds.add(buildId);
    if (path === "/" || (cover && cover.slug !== "agc")) {
      assets.add(
        `/_next/data/${buildId}${path === "/" ? "/index" : path}.json`,
      );
    }
    if (path === "/") {
      assert.deepEqual(
        props.pageProps.albums.map((c: { slug: string }) => c.slug).sort(),
        catalog.map((c) => c.slug).sort(),
      );
    }
    if (cover) {
      assets.add("/examples/preview/" + cover.example + ".webp");
      if (cover.slug === "agc")
        assert.ok(html.includes('src="/agc/index.html"'));
      else assert.equal(props.pageProps.slug, cover.slug);
    }
    for (const [, asset] of Array.from(
      html.matchAll(/(?:src|href)="(\/(?:_next\/static|icons)\/[^"]+)"/g),
    ))
      assets.add(asset);
  }
  assert.equal(builds.size, 1, "Pages from different releases");
  assert.ok((await read("/agc/index.html")).includes("frameGesture"));
  for (const name of ["chain_cuban", "chain_tennis", "cross", "grill"])
    assets.add("/agc/assets/" + name + ".webp");
  for (const name of ["smile", "portrait", "man", "studio", "wall"]) {
    assets.add("/agc/samples/" + name + ".webp");
    assets.add("/agc/samples/" + name + ".json");
  }
  for (const name of ["smile", "portrait", "man", "studio", "wall", "suit"]) {
    assets.add("/defaults/" + name + ".jpg");
    assets.add("/examples/preview/photo-" + name + ".jpg.webp");
    if (name !== "smile") assets.add("/assets/studio/" + name + "-mask.webp");
  }
  for (const cover of COVERS) {
    for (const control of cover.controls) {
      if (
        control.type !== "image" ||
        control.key === "city" ||
        control.key === "crowd"
      )
        continue;
      const src = cover.defaults[control.key].src;
      assets.add(src);
      assets.add("/examples/preview/photo-" + src.split("/").pop() + ".webp");
    }
  }
  for (const path of Array.from(assets)) {
    if (live) {
      const res = await request(path, "HEAD");
      assert.ok(
        !res.headers.get("Content-Type")?.includes("text/html"),
        "HTML instead of " + path,
      );
    } else {
      assert.ok((await stat("out" + path)).size > 0, path);
    }
  }
  if (live) {
    const status = await (await request("/api/status")).json();
    assert.equal(typeof status.available, "boolean");
    const redirect = await request("/tlop");
    assert.equal(redirect.url, SITE + "/editors/tlop");
    await redirect.body?.cancel();
  }
  console.log(
    `${live ? SITE : "out/"} · ${pages.length} pages · ${assets.size} assets · build ${Array.from(builds)[0]}`,
  );
}

check().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
