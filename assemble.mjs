// Exécuté par le dépôt de données. Les seuls intrants sont les deux commits
// épinglés : l'instantané du corpus et les données rangées par édition.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

const { release, digests, editions } = JSON.parse(readFileSync("snapshot.json"));
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
// Pages plafonne à un gigaoctet. Ce qui se lit rarement reste au dépôt, à son
// commit : anciens lots d'annotations, phrases analysées, index des couples.
const REPOSITORY_ONLY = /^(?:syntax\/|soter\/|sentences\/|postings\/|search-hot\/|search-index\/shard-)/;
const seen = new Set();
const pages = [];
let size = 0;
mkdirSync("site");
for (const [root, groups] of [["corpus", digests], ["editions", editions.digests]]) for (const [group, expected] of Object.entries(groups)) {
  const sums = readFileSync(`${root}/manifests/${group}.sums`);
  assert.equal(sha(sums), expected, group);
  for (const line of sums.toString().trimEnd().split("\n")) {
    const [hash, name] = line.split("  ");
    assert(name.startsWith(release + "/") && !name.includes("..") && !seen.has(name), name);
    seen.add(name);
    const file = `${root}/${name}`;
    const bytes = readFileSync(file);
    assert.equal(sha(bytes), hash, name);
    if (REPOSITORY_ONLY.test(name.slice(release.length + 1))) continue;
    size += bytes.length;
    pages.push(line);
    mkdirSync(dirname("site/" + name), { recursive: true });
    copyFileSync(file, "site/" + name);
  }
}
const inventory = pages.sort().join("\n") + "\n";
size += Buffer.byteLength(inventory);
assert(size < 1_000_000_000, `${size} octets`);
writeFileSync("site/SHA256SUMS", inventory);
console.log("Objets contrôlés", seen.size, "objets sur Pages", pages.length, "octets publiés", size, sha(inventory));
