// Exécuté par le dépôt de données. Le seul intrant est le commit épinglé.
import { readFileSync, mkdirSync, writeFileSync, copyFileSync } from "node:fs";
import { dirname } from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

const { release, digests } = JSON.parse(readFileSync("snapshot.json"));
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const seen = new Set();
const pages = [];
let size = 0;
mkdirSync("site");
for (const [group, expected] of Object.entries(digests)) {
  const sums = readFileSync("corpus/manifests/" + group + ".sums");
  assert.equal(sha(sums), expected, group);
  for (const line of sums.toString().trimEnd().split("\n")) {
    const [hash, name] = line.split("  ");
    assert(name.startsWith(release + "/") && !name.includes("..") && !seen.has(name));
    seen.add(name);
    const file = "corpus/" + name;
    const bytes = readFileSync(file);
    assert.equal(sha(bytes), hash, name);
    if (/^(syntax|soter)\//.test(name.slice(release.length + 1))) continue;
    size += bytes.length;
    pages.push(line);
    mkdirSync(dirname("site/" + name), {recursive:true});
    copyFileSync(file, "site/" + name);
  }
}
assert.equal(seen.size, 14119);
assert.equal(pages.length, 9616);
const inventory = pages.sort().join("\n") + "\n";
size += Buffer.byteLength(inventory);
assert(size < 1_000_000_000);
writeFileSync("site/SHA256SUMS", inventory);
console.log("Objets contrôlés", seen.size, "objets sur Pages", pages.length, "octets publiés", size, sha(inventory));
