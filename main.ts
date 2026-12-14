import * as fs from "node:fs";
import * as path from "node:path";

function fail(message: string): never {
  process.stderr.write(`main.ts: ${message}\n`);
  process.exit(1);
}

const inputDir = process.env.MAKEFUN_BOT_DIR || ".";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const inputPath = path.join(inputDir, "POSTS.json");

let raw: Buffer;
try {
  raw = fs.readFileSync(inputPath);
} catch (err) {
  fail(`cannot read POSTS.json at ${inputPath}: ${(err as Error).message}`);
}

if (raw.length === 0 || raw.toString("utf8").trim().length === 0) {
  fail("POSTS.json is empty");
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw.toString("utf8"));
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
}

if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
  fail('POSTS.json must be a JSON object with a "posts" array');
}

const posts = (parsed as Record<string, unknown>).posts;
if (!Array.isArray(posts)) {
  fail('"posts" must be an array');
}
if (posts.length < 1 || posts.length > 4) {
  fail(`"posts" must contain between 1 and 4 addresses, got ${posts.length}`);
}

const postPattern =
  /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)(?:[?#].*)?$/;

const seenStatusIds = new Set<string>();
for (const entry of posts) {
  if (typeof entry !== "string") {
    fail(`every entry in "posts" must be a string, got ${typeof entry}`);
  }
  const match = postPattern.exec(entry);
  if (!match) {
    fail(`not a valid X post address: ${entry}`);
  }
  const statusId = match[2];
  if (seenStatusIds.has(statusId)) {
    fail(`duplicate status id in "posts": ${statusId}`);
  }
  seenStatusIds.add(statusId);
}

try {
  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(path.join(outputDir, "POSTS.json"), raw);
} catch (err) {
  fail(`cannot write POSTS.json to ${outputDir}: ${(err as Error).message}`);
}
