/**
 * Render covers from the command line, without the site.
 *
 *   npm run render -- --list
 *   npm run render -- tlop -o out.png
 *   npm run render -- tlop --set title="MY LIFE" --set bgColor=#00ff00 --image firstImage=photo.jpg
 *   npm run render -- --all -o renders/
 *
 * --set key=value   value is parsed as JSON when possible (numbers, booleans, arrays), else a string.
 * --image key=path  image params accept a file path (or a site path like /defaults/X.png).
 */
import fs from "node:fs";
import path from "node:path";
import { renderCover } from "../src/cover";
import { createNodePlatform, toPng } from "../src/cover/platform/node";
import { COVERS, getCover } from "../src/covers";

function parseValue(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

async function main(argv: string[]) {
  const args = [...argv];
  const params: Record<string, unknown> = {};
  let out: string | undefined;
  let slug: string | undefined;
  let all = false;

  while (args.length) {
    const arg = args.shift()!;
    if (arg === "--list") {
      for (const cover of COVERS) {
        console.log(`${cover.slug.padEnd(12)} ${cover.title} — ${cover.author}`);
        for (const [key, value] of Object.entries(cover.defaults)) {
          console.log(`  ${key} = ${JSON.stringify(value)}`);
        }
      }
      return;
    } else if (arg === "--all") all = true;
    else if (arg === "-o" || arg === "--out") out = args.shift();
    else if (arg === "--set" || arg === "--image") {
      const pair = args.shift() ?? "";
      const eq = pair.indexOf("=");
      if (eq < 1) throw new Error(`Expected key=value after ${arg}`);
      const key = pair.slice(0, eq);
      const value = pair.slice(eq + 1);
      params[key] = arg === "--image" ? path.resolve(value) : parseValue(value);
    } else if (!arg.startsWith("-")) slug = arg;
    else throw new Error(`Unknown option ${arg}`);
  }

  const platform = createNodePlatform();
  if (all) {
    const dir = out ?? "renders";
    fs.mkdirSync(dir, { recursive: true });
    for (const cover of COVERS) {
      const file = path.join(dir, `${cover.slug}.png`);
      fs.writeFileSync(file, toPng(await renderCover(cover, {}, { platform })));
      console.log(file);
    }
    return;
  }

  const cover = slug && getCover(slug);
  if (!cover) throw new Error(`Unknown cover "${slug}". Use --list.`);
  for (const key of Object.keys(params)) {
    if (!(key in cover.defaults)) throw new Error(`"${cover.slug}" has no param "${key}". Use --list.`);
  }
  const file = out ?? `${cover.slug}.png`;
  fs.writeFileSync(file, toPng(await renderCover(cover, params as any, { platform })));
  console.log(file);
}

main(process.argv.slice(2)).catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
