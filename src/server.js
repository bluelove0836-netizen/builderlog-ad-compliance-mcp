#!/usr/bin/env node
// Minimal zero-dependency MCP JSON-RPC 2.0 stdio server.
// Supports both newline-delimited JSON-RPC and Content-Length framed stdio.

import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkAdCompliance } from "./checker.js";
import { listAllRules, SUPPORTED_MARKETS } from "./rules.js";

const SERVER_INFO = {
  name: "free-ad-compliance-mcp",
  version: "1.0.0",
};

const PROTOCOL_VERSION = "2024-11-05";

const TOOLS = [
  {
    name: "check_ad_compliance",
    description:
      "Deterministically checks ad copy, video scripts, captions, or product listings against US FTC, UK ASA, AU ACCC, CA Ad Standards, EU (DE/SE) DSA, and TikTok Shop ad compliance rules, and returns 3 compliant rewrite alternatives.",
    inputSchema: {
      type: "object",
      properties: {
        text: {
          type: "string",
          description:
            "The ad copy, caption, script, or listing text to inspect.",
        },
        markets: {
          description:
            "Target market(s): 'ALL' or an array/comma-separated subset of US, UK, AU, CA, EU, TIKTOK_SHOP.",
          oneOf: [
            { type: "string" },
            {
              type: "array",
              items: {
                type: "string",
                enum: [...SUPPORTED_MARKETS, "ALL"],
              },
            },
          ],
          default: "ALL",
        },
        is_sponsored: {
          type: "boolean",
          description:
            "Set true for affiliate, creator, or paid promotional copy that requires commercial disclosure (default: true).",
          default: true,
        },
      },
      required: ["text"],
    },
  },
  {
    name: "list_compliance_rules",
    description:
      "Lists all built-in deterministic compliance rules across US FTC, UK ASA, AU ACCC, CA Ad Standards, EU (DE/SE) DSA, and TikTok Shop.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
];

let useContentLengthFraming = false;

function writeMessage(payload) {
  const serialized = JSON.stringify(payload);
  if (useContentLengthFraming) {
    const byteLength = Buffer.byteLength(serialized, "utf8");
    process.stdout.write(`Content-Length: ${byteLength}\r\n\r\n${serialized}`);
  } else {
    process.stdout.write(`${serialized}\n`);
  }
}

function makeError(id, code, message) {
  return {
    jsonrpc: "2.0",
    id: id ?? null,
    error: { code, message },
  };
}

export function handleRequest(message) {
  if (!message || typeof message !== "object") {
    return makeError(null, -32600, "Invalid Request");
  }

  const { id, method, params } = message;

  // Notifications have no id and require no response.
  if (id === undefined || id === null) {
    return null;
  }

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion:
          (params && typeof params.protocolVersion === "string"
            ? params.protocolVersion
            : PROTOCOL_VERSION),
        capabilities: {
          tools: {},
        },
        serverInfo: SERVER_INFO,
      },
    };
  }

  if (method === "ping") {
    return { jsonrpc: "2.0", id, result: {} };
  }

  if (method === "tools/list") {
    return {
      jsonrpc: "2.0",
      id,
      result: { tools: TOOLS },
    };
  }

  if (method === "tools/call") {
    const toolName = params && params.name;
    const args = (params && params.arguments) || {};

    try {
      let data;
      if (toolName === "check_ad_compliance") {
        data = checkAdCompliance(args);
      } else if (toolName === "list_compliance_rules") {
        data = listAllRules();
      } else {
        return makeError(id, -32601, `Unknown tool: ${toolName}`);
      }

      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
          structuredContent: data,
          isError: false,
        },
      };
    } catch (err) {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [
            {
              type: "text",
              text: JSON.stringify({ error: err.message }, null, 2),
            },
          ],
          isError: true,
        },
      };
    }
  }

  return makeError(id, -32601, `Method not found: ${method}`);
}

function processBuffer(state) {
  while (state.buffer.length > 0) {
    const trimmedStart = state.buffer.toString("utf8", 0, Math.min(32, state.buffer.length));

    if (/^Content-Length:/i.test(trimmedStart)) {
      useContentLengthFraming = true;
      const headerEnd = state.buffer.indexOf("\r\n\r\n");
      if (headerEnd === -1) return;

      const headerText = state.buffer.toString("utf8", 0, headerEnd);
      const lenMatch = headerText.match(/Content-Length:\s*(\d+)/i);
      if (!lenMatch) {
        state.buffer = state.buffer.subarray(headerEnd + 4);
        continue;
      }

      const contentLength = Number(lenMatch[1]);
      const messageStart = headerEnd + 4;
      const messageEnd = messageStart + contentLength;
      if (state.buffer.length < messageEnd) return;

      const body = state.buffer.toString("utf8", messageStart, messageEnd);
      state.buffer = state.buffer.subarray(messageEnd);
      dispatchRawJson(body);
      continue;
    }

    const newlineIndex = state.buffer.indexOf("\n");
    if (newlineIndex === -1) return;

    const line = state.buffer.toString("utf8", 0, newlineIndex).trim();
    state.buffer = state.buffer.subarray(newlineIndex + 1);
    if (!line) continue;
    dispatchRawJson(line);
  }
}

function dispatchRawJson(raw) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    writeMessage(makeError(null, -32700, "Parse error"));
    return;
  }

  const response = handleRequest(parsed);
  if (response !== null) {
    writeMessage(response);
  }
}

export function startStdioServer() {
  const state = { buffer: Buffer.alloc(0) };

  process.stdin.on("data", (chunk) => {
    state.buffer = Buffer.concat([state.buffer, chunk]);
    processBuffer(state);
  });

  process.stdin.on("error", (err) => {
    process.stderr.write(`[free-ad-compliance-mcp] stdin error: ${err.message}\n`);
  });

  process.stdin.resume();
}

const isMain =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  startStdioServer();
}
