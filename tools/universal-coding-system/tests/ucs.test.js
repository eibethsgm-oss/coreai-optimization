// SPDX-License-Identifier: BSD-3-Clause
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, symlink, writeFile, appendFile, readFile, rename } from "node:fs/promises";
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
  version: "0.2.0", root: ".",
  limits: { maxFiles: 20, maxDepth: 5, maxFileBytes: 4096, maxScanBytes: 2048 },
  ignore: ["vendor"], security: { failOn: "high" }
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
  await assert.rejects(walkFiles(root, { maxFiles: 1, maxFileBytes: 2 }), /Maximum file count exceeded/);
});

test("security scanner reports secrets and risky execution patterns", async (t) => {
  const root = await fixture(t);
  await writeFile(path.join(root, "unsafe.js"), 'const api_key = "not-a-real-secret-value"; eval("x");');
  const findings = await scanSecurity(await walkFiles(root));
  assert.ok(findings.some((item) => item.rule === "generic-secret-assignment"));
  assert.ok(findings.some((item) => item.rule === "dynamic-eval"));
});

test("manifest is deterministic and detects content changes", async (t) => {
  const root = await fixture(t);
  await writeFile(path.join(root, "main.py"), "print('one')");
  const first = await createManifest(root);
  assert.equal(first.digest, (await createManifest(root)).digest);
  await writeFile(path.join(root, "main.py"), "print('two')");
  assert.deepEqual(compareManifests(first, await createManifest(root)), {
    added: [], removed: [], changed: ["main.py"], indeterminate: []
  });
});

test("manifest comparison treats missing hashes as indeterminate, not equal", () => {
  const result = compareManifests(
    { files: [{ path: "x.js", size: 1, skipped: "changed" }] },
    { files: [{ path: "x.js", size: 1, skipped: "changed" }] }
  );
  assert.deepEqual(result, {
    added: [], removed: [], changed: [], indeterminate: ["x.js"]
  });
});

test("bounded reads skip a file that grows after discovery", async (t) => {
  const root = await fixture(t);
  const file = path.join(root, "grow.js");
  await writeFile(file, "a".repeat(8));
  const discovered = await walkFiles(root, { maxFileBytes: 32 });
  await appendFile(file, "b".repeat(64));
  const findings = await scanSecurity(discovered, { maxScanBytes: 32 });
  assert.deepEqual(findings, []);
  const manifest = await createManifest(root, { maxFileBytes: 32 });
  assert.equal(manifest.files[0].skipped, "file-too-large");
});

test("directory symlinks are never traversed", async (t) => {
  const root = await fixture(t);
  const outside = await mkdtemp(path.join(os.tmpdir(), "ucs-outside-"));
  t.after(() => rm(outside, { recursive: true, force: true }));
  await writeFile(path.join(outside, "secret.js"), "const x = 1");
  await symlink(outside, path.join(root, "linked-dir"), "dir");
  assert.deepEqual(await walkFiles(root), []);
});

test("UCS source files use the repository license without upstream copyright attribution", async () => {
  const [source, cli, hookConfig] = await Promise.all([
    readFile(new URL("../src/index.js", import.meta.url), "utf8"),
    readFile(new URL("../src/cli.js", import.meta.url), "utf8"),
    readFile(new URL("../../../.pre-commit-config.yaml", import.meta.url), "utf8")
  ]);
  for (const content of [source, cli]) {
    assert.match(content, /^\/\/ SPDX-License-Identifier: BSD-3-Clause/m);
    assert.doesNotMatch(content, /Copyright 2026 Apple Inc\./);
  }
  assert.match(hookConfig, /tools\/universal-coding-system\//);
});

test("directory replacement after discovery cannot redirect a file read", async (t) => {
  const root = await fixture(t);
  const nested = path.join(root, "nested");
  const outside = await mkdtemp(path.join(os.tmpdir(), "ucs-outside-dir-"));
  t.after(() => rm(outside, { recursive: true, force: true }));
  await mkdir(nested);
  await writeFile(path.join(nested, "target.js"), "safe original");
  await writeFile(path.join(outside, "target.js"), 'const api_key = "outside-secret-value";');
  const discovered = await walkFiles(root);
  await rename(nested, path.join(root, "nested-original"));
  await symlink(outside, nested, "dir");
  assert.deepEqual(await scanSecurity(discovered), []);
});
