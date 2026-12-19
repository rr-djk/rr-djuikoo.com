// Downloads the GitHub preview image (Open Graph card) of each project listed in
// src/profile.mjs into site/<project.preview>. Zero dependencies.
// The images are NOT committed (site/assets/previews/ is gitignored): the deploy
// workflow runs this script, so they land in the attested archive. Any failure
// exits 1 - a broken deploy beats publishing broken images.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import profile from "../src/profile.mjs";

const SITE_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "../site");
const MAX_BYTES = 1024 * 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function repoPathOf(project) {
  const url = new URL(project.links[0].href);
  const [owner, repo, ...extra] = url.pathname.split("/").filter(Boolean);
  if (url.hostname !== "github.com" || !owner || !repo || extra.length > 0) {
    throw new Error(`${project.name}: not a github.com/<owner>/<repo> URL (${url.href})`);
  }
  return `${owner}/${repo}`;
}

async function fetchPreview(project) {
  // A fixed cache key would serve a stale image after the repo changes.
  const cacheKey = Date.now();
  const response = await fetch(`https://opengraph.githubassets.com/${cacheKey}/${repoPathOf(project)}`, {
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`${project.name}: HTTP ${response.status}`);
  const image = Buffer.from(await response.arrayBuffer());
  if (!image.subarray(0, 8).equals(PNG_SIGNATURE)) throw new Error(`${project.name}: not a PNG`);
  if (image.length > MAX_BYTES) throw new Error(`${project.name}: ${image.length} bytes, max ${MAX_BYTES}`);

  const outputPath = resolve(SITE_DIR, project.preview);
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, image);
  console.log(`${project.preview} ${image.length} octets`);
}

try {
  await Promise.all(profile.projects.map(fetchPreview));
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
