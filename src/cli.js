#!/usr/bin/env node
// Standalone CLI runner for deterministic ad compliance preflight checks.

import { checkAdCompliance } from "./checker.js";
import { listAllRules } from "./rules.js";

function parseArgs(argv) {
  const out = {
    text: "",
    markets: "ALL",
    isSponsored: true,
    listRules: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      out.help = true;
    } else if (arg === "--list-rules") {
      out.listRules = true;
    } else if (arg === "--organic" || arg === "--not-sponsored") {
      out.isSponsored = false;
    } else if (arg === "--markets" || arg === "-m") {
      out.markets = argv[++i] || "ALL";
    } else if (arg === "--text" || arg === "-t") {
      out.text = argv[++i] || "";
    } else if (!arg.startsWith("-")) {
      out.text = out.text ? `${out.text} ${arg}` : arg;
    }
  }
  return out;
}

function printUsage() {
  process.stdout.write(
    [
      "Usage: ad-compliance-check --markets US,UK,AU,CA,EU,TIKTOK_SHOP --text \"Your ad copy\"",
      "",
      "Options:",
      "  -t, --text <string>       Ad copy, script, or caption to check",
      "  -m, --markets <list>      ALL or comma-separated: US,UK,AU,CA,EU,TIKTOK_SHOP (default: ALL)",
      "      --organic             Skip commercial disclosure requirement for organic non-sponsored copy",
      "      --list-rules          Print all built-in deterministic rules as JSON",
      "  -h, --help                Show this help text",
      "",
    ].join("\n")
  );
}

const opts = parseArgs(process.argv.slice(2));

if (opts.help) {
  printUsage();
  process.exit(0);
}

if (opts.listRules) {
  process.stdout.write(`${JSON.stringify(listAllRules(), null, 2)}\n`);
  process.exit(0);
}

if (!opts.text) {
  printUsage();
  process.exit(1);
}

const result = checkAdCompliance({
  text: opts.text,
  markets: opts.markets,
  is_sponsored: opts.isSponsored,
});

process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
process.exit(result.summary.fail > 0 ? 2 : 0);
