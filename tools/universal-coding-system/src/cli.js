#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  createManifest, inspectProject, scanSecurity, validateConfig, walkFiles
} from "./index.js";

function severityThreshold(failOn) {
  return ({ high: 3, medium: 2, low: 1, none: Infinity })[failOn];
}

function hasBlockingFinding(findings, failOn) {
  const rank = { low: 1, medium: 2, high: 3 };
  return findings.some((item) => rank[item.severity] >= severityThreshold(failOn));
}

function usage() {
  console.error("Usage: node src/cli.js <detect|validate|security|manifest> [project-root]");
}

async function main() {
  const [command, requestedRoot = "."] = process.argv.slice(2);
  if (!["detect", "validate", "security", "manifest"].includes(command)) {
    usage();
    process.exitCode = 2;
    return;
  }
  const root = path.resolve(requestedRoot);
  const configPath = path.join(root, "ucs.config.json");
  let config;
  try {
    config = validateConfig(JSON.parse(await readFile(configPath, "utf8")));
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
    config = validateConfig({
      version: "0.2.0", root: ".", limits: {
        maxFiles: 10000, maxDepth: 32, maxFileBytes: 5242880, maxScanBytes: 1048576
      }, ignore: [], security: { failOn: "high" }
    });
  }
  const options = { ...config.limits, ignore: config.ignore };
  if (command === "detect" || command === "validate") {
    const result = await inspectProject(root, options);
    console.log(JSON.stringify(result, null, 2));
    if (command === "validate" &&
        hasBlockingFinding(result.findings, config.security.failOn)) {
      process.exitCode = 1;
    }
  } else if (command === "security") {
    const files = await walkFiles(root, options);
    const findings = await scanSecurity(files, options);
    console.log(JSON.stringify({ findings }, null, 2));
    if (hasBlockingFinding(findings, config.security.failOn)) process.exitCode = 1;
  } else {
    console.log(JSON.stringify(await createManifest(root, options), null, 2));
  }
}

main().catch((error) => {
  console.error(`UCS error: ${error.message}`);
  process.exitCode = 1;
});
