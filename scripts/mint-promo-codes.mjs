#!/usr/bin/env node
// Owner-only tool: mints promo codes locally. Run it on your machine, never in CI.
//
//   PROMO_PEPPER=... node scripts/mint-promo-codes.mjs --count 50 --uses 3 --days 45 \
//     --label "email-2026-12" --out /abs/path/outside/repo/codes.csv
//   PROMO_PEPPER=... node scripts/mint-promo-codes.mjs --emails /abs/path/emails.txt --uses 3 --days 45 \
//     --label "email-2026-12" --out /abs/path/outside/repo/codes.csv
//     (personal codes: the part of each email before the @ and any +tag, lowercased;
//      duplicates get 2, 3, ...; the CSV has email,code,link)
//   node scripts/mint-promo-codes.mjs --revoke-label "email-2026-12" --out /abs/path/outside/repo/revoke.sql
//
// Plaintext codes go ONLY to the CSV. The SQL file contains only HMAC hashes.
// The script prints the wrangler command but never runs it.
import { createHmac, randomBytes } from "node:crypto";
import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford base32 (32 symbols, no I L O U)
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

const { values } = parseArgs({
  options: {
    count: { type: "string" },
    uses: { type: "string", default: "3" },
    days: { type: "string", default: "45" },
    label: { type: "string" },
    out: { type: "string" },
    db: { type: "string", default: "album-coverify" },
    "revoke-label": { type: "string" },
    emails: { type: "string" },
    "link-base": { type: "string", default: "https://album-coverify.pages.dev/p/" },
  },
  strict: true,
});

function positiveInt(name, raw, max) {
  if (!/^[1-9]\d*$/.test(raw ?? "") || Number(raw) > max) fail(`--${name} must be an integer between 1 and ${max}`);
  return Number(raw);
}

function checkLabel(label) {
  // Owner-only batch name. Deliberately no '@' so nobody pastes an email address in here.
  if (!/^[A-Za-z0-9._: -]{1,64}$/.test(label ?? "")) fail("label must be 1-64 chars of letters, digits, space . _ : - (no emails)");
  return label;
}

function checkOut(out) {
  if (!out || !isAbsolute(out)) fail("--out must be an absolute path");
  const dir = realpathSync(dirname(out)); // resolves symlinks; also fails if the folder does not exist
  const target = join(dir, basename(out));
  const rel = relative(realpathSync(repoRoot), target);
  if (rel === "" || (!rel.startsWith("..") && !isAbsolute(rel))) fail("--out must be outside the repository");
  if (existsSync(target)) fail(`${target} already exists; refusing to overwrite`);
  return target;
}

const sqlString = s => `'${s.replaceAll("'", "''")}'`;
const wranglerCommand = (db, file) => `npx wrangler d1 execute ${db} --remote --file ${file}`;
if (!/^[A-Za-z0-9_-]{1,64}$/.test(values.db)) fail("--db has an invalid name");

if (values["revoke-label"] !== undefined) {
  const label = checkLabel(values["revoke-label"]);
  const target = checkOut(values.out);
  writeFileSync(target, `UPDATE promo_codes SET uses_left = 0 WHERE label = ${sqlString(label)};\n`, { mode: 0o600, flag: "wx" });
  console.log(`Wrote revocation SQL: ${target}`);
  console.log("Review it, then run it yourself (NOT run by this script):");
  console.log(`  ${wranglerCommand(values.db, target)}`);
  process.exit(0);
}

const pepper = process.env.PROMO_PEPPER;
if (!pepper) fail("PROMO_PEPPER environment variable is required (must equal the Worker secret)");
if (pepper.length < 16) fail("PROMO_PEPPER is too short (use at least 16 random characters)");
const uses = positiveInt("uses", values.uses, 1000);
const days = positiveInt("days", values.days, 3650);
const label = checkLabel(values.label);
const csvPath = checkOut(values.out);
const sqlPath = join(dirname(csvPath), basename(csvPath, extname(csvPath)) + ".sql");
if (existsSync(sqlPath)) fail(`${sqlPath} already exists; refusing to overwrite`);

const now = new Date();
const createdAt = now.toISOString();
const expiresAt = new Date(now.getTime() + days * 86_400_000).toISOString();

function newCode() {
  const bytes = randomBytes(12);
  let code = "";
  for (const byte of bytes) code += ALPHABET[byte & 31]; // 256 % 32 === 0, so no modulo bias
  return code.match(/.{4}/g).join("-").toLowerCase();
}

// Same normalization as worker/promo.ts: lowercase, no whitespace.
const normalize = c => c.toLowerCase().replace(/\s/g, "");
const hashOf = code => createHmac("sha256", pepper).update(normalize(code)).digest("hex");

// rows: [email or "", code]
const rows = [];
if (values.emails !== undefined) {
  const taken = new Set();
  const seenEmails = new Set();
  for (const line of readFileSync(values.emails, "utf8").split(/\r?\n/)) {
    const email = line.split(",")[0].trim().toLowerCase();
    if (!email || !email.includes("@") || seenEmails.has(email)) continue;
    seenEmails.add(email);
    const base = email.split("@")[0].split("+")[0].replace(/[^a-z0-9._-]/g, "").slice(0, 60) || "friend";
    let code = base;
    for (let n = 2; taken.has(code); n++) code = `${base}${n}`;
    taken.add(code);
    rows.push([email, code]);
  }
  if (!rows.length) fail("no valid emails found in --emails file");
} else {
  const count = positiveInt("count", values.count, 10_000);
  const codes = new Set();
  while (codes.size < count) codes.add(newCode());
  for (const code of codes) rows.push(["", code]);
}

const csvField = v => (/[",\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v);
const csv = ["email,code,link,uses,expires"];
const inserts = [];
for (const [email, code] of rows) {
  csv.push([email, code, values["link-base"] + encodeURIComponent(code), String(uses), expiresAt].map(csvField).join(","));
  inserts.push(
    `INSERT INTO promo_codes (hash, uses_left, expires_at, label, created_at) VALUES (${sqlString(hashOf(code))}, ${uses}, ${sqlString(expiresAt)}, ${sqlString(label)}, ${sqlString(createdAt)}) ON CONFLICT(hash) DO NOTHING;`,
  );
}
writeFileSync(csvPath, csv.join("\n") + "\n", { mode: 0o600, flag: "wx" });
writeFileSync(sqlPath, inserts.join("\n") + "\n", { mode: 0o600, flag: "wx" });

console.log(`Minted ${rows.length} code(s), ${uses} use(s) each, expiring ${expiresAt}`);
console.log(`Plaintext codes (keep private, send to recipients): ${csvPath}`);
console.log(`Hashed INSERTs: ${sqlPath}`);
console.log("Apply them yourself (NOT run by this script):");
console.log(`  ${wranglerCommand(values.db, sqlPath)}`);
