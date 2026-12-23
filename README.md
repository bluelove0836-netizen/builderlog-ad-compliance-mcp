# Builderlog Ad Compliance Preflight MCP (`builderlog-ad-compliance-mcp`)

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![Node >=20](https://img.shields.io/badge/node-%3E%3D20.0.0-brightgreen.svg)](https://nodejs.org/)
[![Glama MCP Server](https://glama.ai/mcp/servers/@bluelove0836-netizen/builderlog-ad-compliance-mcp/badges/score.svg)](https://glama.ai/mcp/servers/@bluelove0836-netizen/builderlog-ad-compliance-mcp)

A standalone, zero-dependency, MIT-licensed Model Context Protocol (MCP) server and CLI that deterministically checks ad copy, captions, video scripts, and product listings across **5 regional regulatory frameworks** (US FTC, UK ASA, AU ACCC, CA Ad Standards, EU DE/SE DSA) plus **TikTok Shop** — and returns **3 compliant rewrite alternatives**.

- **1-Minute Setup**: Pure Node.js ESM (`>=20.0.0`), zero npm dependencies, zero paid API keys.
- **100% Local & Deterministic**: Runs offline in milliseconds over stdio with zero token overhead and zero data sent to third-party servers.
- **Strict Scope**: Single-purpose open-source compliance preflight checker only (completely decoupled from any commercial multi-channel packs).
- **Free 30-Second Web Demo (No Signup)**: https://builderlog.net/en/ftc-check/
- **Repository**: https://github.com/bluelove0836-netizen/builderlog-ad-compliance-mcp

---

## Supported Jurisdictions & Rules

| Market Code | Regulator / Platform | What Is Checked |
|---|---|---|
| `US` | **US FTC** Endorsement Guides | Upfront `#ad` / `#sponsored` / `Paid partnership` / `#TikTokShopPartner` disclosure, buried disclosure detection, ambiguous tag detection (`#sp`, `#spon`, `#collab`) |
| `UK` | **UK ASA / CAP Code** | Strict upfront `#Ad` / `Advert` labeling; flags insufficient tags (`#aff`, `#gifted`, `#collab`, `#brandambassador`) |
| `AU` | **AU ACCC / ACL** | Material commercial disclosure, unsubstantiated origin/pricing claims (`was/now`, `100% Australian made`), false urgency |
| `CA` | **CA Ad Standards Canada** | Upfront `#ad` / `#sponsored` / `#paidpartnership` (or French `Publicite` / `#commandite`), ambiguous abbreviations (`#sp`, `#spon`, `#collab`), pricing/origin substantiation |
| `EU` | **EU (DE/SE) DSA & UWG** | Local-language upfront commercial disclosure: German `Anzeige` / `Werbung` or Swedish `Reklam` / `Annons` / `Betalt samarbete` (with or without `#`). English `#ad` alone fails **`EU-DISC-01`**. Dark-pattern countdown/scarcity pressure |
| `TIKTOK_SHOP` | **TikTok Shop Policy** | Banned health/disease cure claims, rapid weight-loss/miracle promises, guaranteed income/ROI claims, before/after overnight transformations, off-platform checkout redirection (`DM to buy`, `PayPal me`), missing `#TikTokShopPartner` / `#ad` |

Every check returns:
1. **`risk_level`**: `HIGH RISK` (whenever `fail >= 1`), `MEDIUM RISK` (`warn >= 1`), or `LOW RISK (PASS)`.
2. **`findings`**: Exact rule ID, jurisdiction, matched phrase, severity, and plain-English reason.
3. **`safe_alternatives`**: **3 ready-to-use compliant rewrites** (Minimal Edit, Personal Routine/UGC Safe, Short Above-the-Fold Caption).

---

## Quick Start (1 Minute)

### 1. Clone & Run Locally via CLI

```bash
git clone https://github.com/bluelove0836-netizen/builderlog-ad-compliance-mcp.git
cd builderlog-ad-compliance-mcp
node src/cli.js --markets US,UK,AU,CA,EU,TIKTOK_SHOP --text "Miracle serum cures acne overnight! See before and after results."
```

### 2. Connect to Claude Code / Cursor / Any MCP Client

Run directly from GitHub with `npx` (no global install, no API keys):

```json
{
  "mcpServers": {
    "ad-compliance-preflight": {
      "command": "npx",
      "args": [
        "-y",
        "github:bluelove0836-netizen/builderlog-ad-compliance-mcp"
      ]
    }
  }
}
```

Or run from a local clone:

```json
{
  "mcpServers": {
    "ad-compliance-preflight": {
      "command": "node",
      "args": ["./src/server.js"]
    }
  }
}
```

### 3. Run Built-in Unit & MCP Stdio Tests

```bash
npm test
```

---

## Exposed MCP Tools

### `check_ad_compliance`
- **Arguments**:
  - `text` (`string`, required): Ad copy, caption, script, or listing text.
  - `markets` (`string | string[]`, optional, default `"ALL"`): `"ALL"` or any subset of `US`, `UK`, `AU`, `CA`, `EU`, `TIKTOK_SHOP`.
  - `is_sponsored` (`boolean`, optional, default `true`): Whether commercial disclosure rules apply.

### `list_compliance_rules`
- **Arguments**: none
- **Returns**: Complete JSON catalog of all disclosure and content rules.

---

## Try Online on Glama MCP Directory & Inspector

You can also view this server on the [Glama MCP Server Directory](https://glama.ai/mcp/servers/@bluelove0836-netizen/builderlog-ad-compliance-mcp) to:
- browse the exposed tools (`check_ad_compliance`, `list_compliance_rules`) and check its quality score
- test the server online using [Glama MCP Inspector](https://glama.ai/mcp/inspector)

---

## Disclaimer & Links

This tool provides automated preflight screening based on public regulatory guidelines and platform policies. It is not formal legal advice.

- Free 30-second browser ad compliance checker (no signup required): https://builderlog.net/en/ftc-check/
- Full local multi-channel commerce operations packs: https://builderlog.net/en/
- GitHub Repository: https://github.com/bluelove0836-netizen/builderlog-ad-compliance-mcp
- License: [MIT](./LICENSE)
