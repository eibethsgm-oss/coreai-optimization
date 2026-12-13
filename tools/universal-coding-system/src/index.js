// SPDX-License-Identifier: BSD-3-Clause
import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { lstat, open, readdir, realpath } from "node:fs/promises";
import path from "node:path";

export const VERSION = "0.2.0";

export const LANGUAGE_REGISTRY = Object.freeze([
  ["javascript", [".js", ".mjs", ".cjs"], "application"],
  ["typescript", [".ts", ".tsx"], "application"],
  ["python", [".py", ".pyi"], "application"],
  ["java", [".java"], "application"],
  ["kotlin", [".kt", ".kts"], "application"],
  ["swift", [".swift"], "application"],
  ["c", [".c", ".h"], "systems"],
  ["cpp", [".cc", ".cpp", ".cxx", ".hpp", ".hh", ".hxx"], "systems"],
  ["csharp", [".cs"], "application"],
  ["go", [".go"], "application"],
  ["rust", [".rs"], "systems"],
  ["ruby", [".rb"], "application"],
  ["php", [".php"], "application"],
  ["dart", [".dart"], "application"],
  ["scala", [".scala"], "application"],
  ["html", [".html", ".htm"], "web"],
  ["css", [".css", ".scss", ".sass", ".less"], "web"],
  ["vue", [".vue"], "web"],
  ["svelte", [".svelte"], "web"],
  ["sql", [".sql"], "database"],
  ["graphql", [".graphql", ".gql"], "database"],
  ["shell", [".sh", ".bash", ".zsh"], "shell"],
  ["powershell", [".ps1", ".psm1"], "shell"],
  ["json", [".json"], "config"],
  ["yaml", [".yaml", ".yml"], "config"],
  ["toml", [".toml"], "config"],
  ["xml", [".xml"], "config"],
  ["hcl", [".hcl", ".tf"], "devops"],
  ["markdown", [".md", ".mdx"], "documentation"],
  ["wasm", [".wasm"], "runtime"]
].map(([id, extensions, category]) => Object.freeze({
  id, extensions: Object.freeze(extensions), category
})));

const EXTENSION_MAP = new Map(
  LANGUAGE_REGISTRY.flatMap((item) => item.extensions.map((ext) => [ext, item.id]))
);
const SPECIAL_FILES = new Map([
  ["dockerfile", "dockerfile"], ["makefile", "makefile"],
  [".gitignore", "gitignore"], [".dockerignore", "dockerignore"],
  [".editorconfig", "editorconfig"]
]);
const DEFAULT_IGNORE = new Set([
  ".git", "node_modules", ".venv", "venv", "__pycache__",
  "dist", "build", "coverage", ".next"
]);

export function detectLanguage(filePath) {
  const base = path.basename(filePath).toLowerCase();
  if (SPECIAL_FILES.has(base)) return SPECIAL_FILES.get(base);
  return EXTENSION_MAP.get(path.extname(base).toLowerCase()) ?? "unknown";
}

function assertSafeInteger(value, name, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new TypeError(`${name} must be an integer between ${min} and ${max}`);
  }
}

function sameFile(a, b) {
  return a.isDirectory() === b.isDirectory() &&
    a.isFile() === b.isFile() && a.dev === b.dev && a.ino === b.ino;
}

export function validateConfig(config) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new TypeError("Configuration must be a JSON object");
  }
  const allowed = new Set(["version", "root", "limits", "ignore", "security"]);
  for (const key of Object.keys(config)) {
    if (!allowed.has(key)) throw new TypeError(`Unknown configuration key: ${key}`);
  }
  if (config.version !== VERSION) throw new TypeError(`config.version must be ${VERSION}`);
  if (typeof config.root !== "string" || config.root.length === 0) {
    throw new TypeError("config.root must be a non-empty string");
  }
  const limits = config.limits;
  if (!limits || typeof limits !== "object" || Array.isArray(limits)) {
    throw new TypeError("config.limits must be an object");
  }
  assertSafeInteger(limits.maxFiles, "limits.maxFiles", 1, 100000);
  assertSafeInteger(limits.maxDepth, "limits.maxDepth", 1, 128);
  assertSafeInteger(limits.maxFileBytes, "limits.maxFileBytes", 1, 100 * 1024 * 1024);
  assertSafeInteger(limits.maxScanBytes, "limits.maxScanBytes", 1, limits.maxFileBytes);
  if (!Array.isArray(config.ignore) ||
      config.ignore.some((item) => typeof item !== "string" || item.length === 0)) {
    throw new TypeError("config.ignore must be an array of non-empty strings");
  }
  if (!config.security || !["high", "medium", "low", "none"].includes(config.security.failOn)) {
    throw new TypeError("security.failOn must be high, medium, low, or none");
  }
  return config;
}

/**
 * Read only from the already-opened file descriptor. The byte limit is enforced
 * while reading, not only from the size observed before the read (which can race).
 */
async function safeReadFile(filePath, expectedStat, maxBytes) {
  if (expectedStat.size > maxBytes) return null;
  const noFollow = constants.O_NOFOLLOW ?? 0;
  const handle = await open(filePath, constants.O_RDONLY | noFollow);
  try {
    const before = await handle.stat();
    if (!before.isFile() || before.size > maxBytes ||
        before.dev !== expectedStat.dev || before.ino !== expectedStat.ino) return null;

    const chunks = [];
    const chunkSize = Math.min(64 * 1024, maxBytes + 1);
    const buffer = Buffer.allocUnsafe(chunkSize);
    let position = 0;
    while (position <= maxBytes) {
      const length = Math.min(buffer.length, maxBytes + 1 - position);
      const { bytesRead } = await handle.read(buffer, 0, length, position);
      if (bytesRead === 0) break;
      position += bytesRead;
      if (position > maxBytes) return null;
      chunks.push(Buffer.from(buffer.subarray(0, bytesRead)));
    }

    const after = await handle.stat();
    if (position !== before.size || after.size !== before.size ||
        after.dev !== before.dev || after.ino !== before.ino ||
        after.mtimeMs !== before.mtimeMs || after.ctimeMs !== before.ctimeMs) return null;
    return Buffer.concat(chunks, position);
  } finally {
    await handle.close();
  }
}

async function readDirectoryEntries(directory) {
  if (process.platform !== "linux" && process.platform !== "darwin") {
    throw new Error("Secure descriptor-relative directory enumeration is unsupported on this platform; refusing traversal");
  }
  const noFollow = constants.O_NOFOLLOW ?? 0;
  const directoryFlag = constants.O_DIRECTORY ?? 0;
  const handle = await open(directory, constants.O_RDONLY | directoryFlag | noFollow);
  try {
    const opened = await handle.stat();
    const current = await lstat(directory);
    if (!opened.isDirectory() || current.isSymbolicLink() || !sameFile(opened, current)) {
      throw new Error("Directory changed during traversal");
    }

    // Only Linux and macOS descriptor paths are supported; unsupported systems fail closed.
    // Linux and macOS expose an opened directory descriptor through these paths,
    // so enumeration stays anchored to the verified handle instead of re-resolving
    // the original pathname. Other platforms use a checked path fallback.
    const descriptorPath = process.platform === "linux"
      ? `/proc/self/fd/${handle.fd}`
      : process.platform === "darwin" ? `/dev/fd/${handle.fd}` : directory;
    const entries = await readdir(descriptorPath, { withFileTypes: true });
    const after = await handle.stat();
    const pathAfter = await lstat(directory);
    if (!sameFile(opened, after) || pathAfter.isSymbolicLink() ||
        !sameFile(opened, pathAfter)) throw new Error("Directory changed during traversal");
    return entries;
  } finally {
    await handle.close();
  }
}

export async function walkFiles(rootPath, options = {}) {
  const maxFiles = options.maxFiles ?? 10000;
  const maxDepth = options.maxDepth ?? 32;
  const maxFileBytes = options.maxFileBytes ?? 5 * 1024 * 1024;
  const ignore = new Set([...DEFAULT_IGNORE, ...(options.ignore ?? [])]);
  assertSafeInteger(maxFiles, "maxFiles", 1, 100000);
  assertSafeInteger(maxDepth, "maxDepth", 1, 128);
  assertSafeInteger(maxFileBytes, "maxFileBytes", 1, 100 * 1024 * 1024);

  const root = await realpath(rootPath);
  const rootStat = await lstat(root);
  if (!rootStat.isDirectory() || rootStat.isSymbolicLink()) {
    throw new TypeError("Project root must be a real directory");
  }
  const results = [];

  async function visit(directory, depth) {
    if (depth > maxDepth) throw new Error("Maximum directory depth exceeded");
    const entries = await readDirectoryEntries(directory);
    entries.sort((a, b) => a.name.localeCompare(b.name, "en"));
    for (const entry of entries) {
      if (ignore.has(entry.name)) continue;
      const absolute = path.join(directory, entry.name);
      const stat = await lstat(absolute);
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) {
        await visit(absolute, depth + 1);
      } else if (stat.isFile()) {
        if (stat.size > maxFileBytes) {
          results.push({ path: path.relative(root, absolute).split(path.sep).join("/"),
            size: stat.size, skipped: "file-too-large" });
        } else {
          results.push({ path: path.relative(root, absolute).split(path.sep).join("/"),
            size: stat.size, language: detectLanguage(absolute), absolute, stat });
        }
        if (results.length > maxFiles) throw new Error("Maximum file count exceeded");
      }
    }
  }

  await visit(root, 0);
  return results;
}

const SECRET_PATTERNS = [
  { id: "private-key", severity: "high", regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { id: "aws-access-key", severity: "high", regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { id: "github-token", severity: "high", regex: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/ },
  { id: "generic-secret-assignment", severity: "medium",
    regex: /\b(?:api[_-]?key|secret|password|access[_-]?token)\b\s*[:=]\s*["'][^"'\s]{8,}["']/i }
];
const RISK_PATTERNS = [
  { id: "dynamic-eval", severity: "medium", regex: /\beval\s*\(/ },
  { id: "dynamic-function", severity: "medium", regex: /\bnew\s+Function\s*\(/ },
  { id: "child-process-execution", severity: "medium",
    regex: /\b(?:exec|execSync|spawn|spawnSync)\s*\(/ }
];

export async function scanSecurity(files, options = {}) {
  const maxScanBytes = options.maxScanBytes ?? 1024 * 1024;
  const findings = [];
  for (const file of files) {
    if (!file.absolute || file.size > maxScanBytes) continue;
    let content;
    try {
      const buffer = await safeReadFile(file.absolute, file.stat, maxScanBytes);
      if (!buffer || buffer.includes(0)) continue;
      content = buffer.toString("utf8");
    } catch (error) {
      if (error?.code === "ENOENT" || error?.code === "ELOOP") continue;
      throw error;
    }
    for (const pattern of [...SECRET_PATTERNS, ...RISK_PATTERNS]) {
      pattern.regex.lastIndex = 0;
      if (pattern.regex.test(content)) {
        findings.push({ rule: pattern.id, severity: pattern.severity, path: file.path });
      }
    }
  }
  return findings.sort((a, b) =>
    a.path.localeCompare(b.path, "en") || a.rule.localeCompare(b.rule, "en"));
}

export async function createManifest(rootPath, options = {}) {
  const files = await walkFiles(rootPath, options);
  const entries = [];
  for (const file of files) {
    if (!file.absolute) {
      entries.push({ path: file.path, size: file.size, skipped: file.skipped });
      continue;
    }
    const content = await safeReadFile(file.absolute, file.stat, options.maxFileBytes ?? 5 * 1024 * 1024);
    if (!content) {
      entries.push({ path: file.path, size: file.size, skipped: "changed-or-unreadable" });
      continue;
    }
    entries.push({
      path: file.path,
      size: content.length,
      language: file.language,
      sha256: createHash("sha256").update(content).digest("hex")
    });
  }
  const canonical = JSON.stringify(entries);
  return {
    version: VERSION, algorithm: "sha256", files: entries,
    digest: createHash("sha256").update(canonical).digest("hex")
  };
}

/**
 * Missing hashes are not evidence of equality. Report them as indeterminate
 * instead of silently treating null === null as an unchanged file.
 */
export function compareManifests(before, after) {
  const left = new Map(before.files.map((item) => [item.path, item]));
  const right = new Map(after.files.map((item) => [item.path, item]));
  const added = [...right.keys()].filter((key) => !left.has(key)).sort();
  const removed = [...left.keys()].filter((key) => !right.has(key)).sort();
  const changed = [];
  const indeterminate = [];
  for (const key of [...right.keys()].filter((item) => left.has(item)).sort()) {
    const oldEntry = left.get(key);
    const newEntry = right.get(key);
    if (typeof oldEntry.sha256 !== "string" || typeof newEntry.sha256 !== "string") {
      indeterminate.push(key);
    } else if (oldEntry.sha256 !== newEntry.sha256) {
      changed.push(key);
    }
  }
  return { added, removed, changed, indeterminate };
}

export async function inspectProject(rootPath, options = {}) {
  const files = await walkFiles(rootPath, options);
  const findings = await scanSecurity(files, options);
  const counts = {};
  for (const file of files) {
    if (file.language) counts[file.language] = (counts[file.language] ?? 0) + 1;
  }
  return { version: VERSION, fileCount: files.length, languageCounts: counts, findings };
}
