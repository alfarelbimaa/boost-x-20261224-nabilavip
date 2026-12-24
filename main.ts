// Boost X, 24 December 2026 edition, posted from @nabilavip.
//
// The entry is four quote posts on X, each answering a different
// @makefunai pool post, with every quoted pool post liked from the
// same account. This program is the hand-in envelope only: it reads
// POSTS.json, verifies the list holds four distinct @nabilavip
// status addresses in posting order, then copies the file unchanged
// into the output directory.
//
// Deterministic by design: Node standard library only, no network,
// no clock, no randomness. Repeated runs print the same lines and
// produce identical output bytes.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ACCOUNT = "nabilavip";
const EDITION = "20261224";
// Baseline scoring counts only engagement gained after entry (the
// house subtracts each post's first reading), so all four posts went
// up first at 05:00 WIB and the entry follows immediately after.
// Requiring exactly four means a partial list can never be handed in.
const EXPECTED_POSTS = 4;
const STATUS_URL =
  /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/([0-9]+)$/;

function fail(reason: string): never {
  throw new Error(`boost-x ${EDITION}: ${reason}`);
}

function checkedPosts(raw: string): string[] {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    fail("POSTS.json is not valid JSON");
  }
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    fail("POSTS.json must hold one JSON object");
  }
  const list = (data as { posts?: unknown }).posts;
  if (!Array.isArray(list)) fail('POSTS.json needs a "posts" array');
  if (list.length !== EXPECTED_POSTS) {
    fail(`expected exactly ${EXPECTED_POSTS} posts, found ${list.length}`);
  }
  const seen = new Set<string>();
  let previous = 0n;
  const urls: string[] = [];
  for (const entry of list) {
    if (typeof entry !== "string") fail("every post must be a string URL");
    const match = STATUS_URL.exec(entry);
    if (match === null) fail(`not a plain X status URL: ${entry}`);
    const [, handle, digits] = match;
    if (handle.toLowerCase() !== ACCOUNT) {
      fail(`post belongs to @${handle}, this entry is @${ACCOUNT}`);
    }
    if (seen.has(digits)) fail(`status id ${digits} appears twice`);
    seen.add(digits);
    const id = BigInt(digits);
    if (id <= previous) fail("posts are not in posting order");
    previous = id;
    urls.push(entry);
  }
  return urls;
}

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";
const raw = readFileSync(join(botDir, "POSTS.json"), "utf8");
const posts = checkedPosts(raw);
mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "POSTS.json"), raw);
console.log(`boost-x ${EDITION}: ${posts.length} posts handed in`);
for (const url of posts) console.log(url);
