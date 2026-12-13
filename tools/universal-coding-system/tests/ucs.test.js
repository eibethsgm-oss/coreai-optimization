import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  compareManifests, createManifest, detectLanguage, scanSecurity,
  validateConfig, walkFiles
} from "../src/index.js";

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), "ucs-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}

const validConfig = () => ({
  version: "0.2.0",
  root: ".",
  limits: { maxFiles: 20, maxDepth: 5, maxFileBytes: 4096, maxScanBytes: 2048 },
  ignore: ["vendor"],
  security: { failOn: "high" }
});

test("detects common languages and special files", () => {
  assert.equal(detectLanguage("main.tsx"), "typescript");
  assert.equal(detectLanguage("Dockerfile"), "dockerfile");
  assert.equal(detectLanguage("schema.graphql"), "graphql");
  assert.equal(detectLanguage("unknown.zzz"), "unknown");
});

test("rejects unknown and unsafe configuration", () => {
  assert.throws(() => validateConfig({ ...validConfig(), unexpected: true }), /Unknown/);
  assert.throws(() => validateConfig({
    ...validConfig(), limits: { ...validConfig().limits, maxFiles: 0 }
  }), /maxFiles/);
});

test("walk is deterministic, bounded and skips symlinks/generated folders", async (t) => {
  const root = await fixture(t);
  await mkdir(path.join(root, "vendor"));
  await writeFile(path.join(root, "b.py"), "print('b')");
  await writeFile(path.join(root, "a.js"), "console.log('a')");
  await writeFile(path.join(root, "vendor", "ignored.js"), "ignored");
  const outside = `${root}-outside`;
  await writeFile(outside, "outside");
  await symlink(outside, path.join(root, "linked.txt"));
  const files = await walkFiles(root, { ignore: ["vendor"] });
  assert.deepEqual(files.map((item) => item.path), ["a.js", "b.py"]);
  await assert.rejects(walkFiles(root, { maxFiles: 1 }), /Maximum file count/);
  await rm(outside, { force: true });
});


test("counts oversized files against the traversal limit", async (t) => {
  const root = await fixture(t);
  await writeFile(path.join(root, "large-a.bin"), "12345");
  await writeFile(path.join(root, "large-b.bin"), "67890");
  await assert.rejects(
    walkFiles(root, { maxFiles: 1, maxFileBytes: 2 }),
    /Maximum file count exceeded/
  );
});

test("security scanner reports secrets and risky execution patterns", async (t) => {
  const root = await fixture(t);
  await writeFile(path.join(root, "unsafe.js"),
    'const api_key = "not-a-real-secret-value"; eval("x");');
  const files = await walkFiles(root);
  const findings = await scanSecurity(files);
  assert.ok(findings.some((item) => item.rule === "generic-secret-assignment"));
  assert.ok(findings.some((item) => item.rule === "dynamic-eval"));
});

test("manifest is deterministic and detects content changes", async (t) => {
  const root = await fixture(t);
  await writeFile(path.join(root, "main.py"), "print('one')");
  const first = await createManifest(root);
  const same = await createManifest(root);
  assert.equal(first.digest, same.digest);
  await writeFile(path.join(root, "main.py"), "print('two')");
  const next = await createManifest(root);
  assert.deepEqual(compareManifests(first, next), {
    added: [], removed: [], changed: ["main.py"]
  });
});
