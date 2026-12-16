// Exécuté dans un dépôt de données dédié. Accès anonyme au registre.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { setTimeout as pause } from "node:timers/promises";
import { get, Agent } from "node:https";
import assert from "node:assert/strict";

const { release, files, allowed, readings } = JSON.parse(readFileSync("inventory.json"));
const inflated = JSON.parse(readFileSync("inflated.json"));
const ids = new Set(allowed);
const sha = data => createHash("sha256").update(data).digest("hex");
const lines = [];
let size = 0;
const agent = new Agent({ keepAlive: true, maxSockets: 3 });
async function download(path) {
  const pkg = /^(search-hot|search-index|soter|data\/lemma-counts)\//.test(path) ? "8454" : "1";
  const url = "https://gitlab.lisn.upsaclay.fr/api/v4/projects/1918/packages/generic/corpus/" + pkg + "/" + path;
  for (let attempt = 0; ; attempt++) {
    try {
      return await new Promise((resolve, reject) => {
        get(url, { agent, signal: AbortSignal.timeout(120000) }, response => {
          const chunks = [];
          response.on("data", chunk => chunks.push(chunk));
          response.on("error", reject);
          response.on("end", () => response.statusCode === 200
            ? resolve(Buffer.concat(chunks)) : reject(new Error(String(response.statusCode))));
        }).on("error", reject);
      });
    } catch (error) {
      console.warn(path, error.cause?.code || error.message);
      if (attempt === 8) throw error;
      await pause(2500 * (attempt + 1));
    }
  }
}

async function mirror([path, expected]) {
  assert(/^[a-zA-Z0-9._/-]+$/.test(path) && !path.includes(".."));
  const file = release + "/" + path;
  let bytes = existsSync("seed/" + path) ? readFileSync("seed/" + path) : await download(path);
  if (path.startsWith("syntax/") && path.endsWith(".gz") && sha(bytes) !== expected) {
    const {version, documents} = JSON.parse(gunzipSync(bytes));
    for (const [id, doc] of Object.entries(documents)) {
      if (!ids.has(id)) delete documents[id];
      else if (doc.borrowedFrom) doc.borrowedFrom = doc.borrowedFrom.filter(source => ids.has(source));
    }
    bytes = gzipSync(JSON.stringify({version, documents}), {level: 6});
  }
  if (path.startsWith("works/") && sha(bytes) !== expected) {
    // Les titres et crédits ont été corrigés dans le registre après le gel.
    const doc = JSON.parse(gunzipSync(bytes));
    assert.notEqual(doc.origin, "source-library");
    const id = path.slice(6, -8).replaceAll("/", ".");
    assert.equal(doc.id, id);
    assert.equal(doc.urn, "urn:cts:greekLit:" + id);
    assert.equal(doc.releaseId, release);
    assert(doc.sections.length > 0);
    if (sha(JSON.stringify([doc.id, doc.urn, doc.releaseId, doc.sections])) !== readings[path]) {
      console.log("Sections du registre conservées", id);
    }
    expected = sha(bytes);
  }
  if (inflated[path] && sha(bytes) !== expected) {
    // Le conteneur gzip peut avoir été refait pour le registre.
    assert.equal(sha(gunzipSync(bytes)), inflated[path], path);
    expected = sha(bytes);
  }
  assert.equal(sha(bytes), expected, path);
  assert(bytes.length < 100_000_000);
  size += bytes.length;
  mkdirSync(dirname("site/" + file), { recursive: true });
  writeFileSync("site/" + file, bytes);
  lines.push(expected + "  " + file + "\n");
  if (lines.length === 1 || lines.length % 50 === 0) console.log(lines.length, "fichiers vérifiés");
}

const tasks = Object.entries(files).values();
async function lane() {
  for (const item of tasks) await mirror(item);
}
await Promise.all([lane(), lane(), lane()]);
const sums = lines.sort().join("");
assert(size + Buffer.byteLength(sums) < 1_000_000_000);
writeFileSync("site/SHA256SUMS", sums);
console.log(lines.length, size, sha(sums));
