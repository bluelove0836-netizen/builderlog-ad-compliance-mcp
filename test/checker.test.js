import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { checkAdCompliance, normalizeMarkets } from "../src/checker.js";
import { listAllRules } from "../src/rules.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_PATH = path.resolve(__dirname, "../src/server.js");

test("listAllRules returns all 5 regulator markets plus TikTok Shop", () => {
  const catalog = listAllRules();
  assert.deepEqual(catalog.supported_markets, [
    "US",
    "UK",
    "AU",
    "CA",
    "EU",
    "TIKTOK_SHOP",
  ]);
  assert.equal(catalog.disclosure_rules.length, 6);
  assert.ok(catalog.content_rules.length >= 8);
  assert.equal(
    catalog.total_rules,
    catalog.disclosure_rules.length + catalog.content_rules.length
  );
});

test("flags missing US FTC and TikTok Shop disclosures and returns HIGH RISK", () => {
  const res = checkAdCompliance({
    text: "This daily moisturizer keeps my skin hydrated all winter.",
    markets: ["US", "TIKTOK_SHOP"],
    is_sponsored: true,
  });

  assert.equal(res.risk_level, "HIGH RISK");
  assert.equal(res.summary.fail, 2);
  assert.ok(res.findings.some((f) => f.rule_id === "US_FTC_DISCLOSURE_MISSING"));
  assert.ok(
    res.findings.some((f) => f.rule_id === "TIKTOK_SHOP_DISCLOSURE_MISSING")
  );
  assert.equal(res.safe_alternatives.length, 3);
  assert.ok(res.safe_alternatives[0].text.startsWith("#ad #TikTokShopPartner"));
});

test("validates CA (Ad Standards Canada) missing, ambiguous, and compliant disclosures", () => {
  const missing = checkAdCompliance({
    text: "Testing this minimalist winter jacket in Toronto.",
    markets: ["CA"],
    is_sponsored: true,
  });
  assert.equal(missing.risk_level, "HIGH RISK");
  assert.equal(missing.summary.fail, 1);
  assert.equal(missing.findings[0].rule_id, "CA_AD_STANDARDS_DISCLOSURE_MISSING");

  const ambiguous = checkAdCompliance({
    text: "#collab Loving this Canadian coffee roaster.",
    markets: ["CA"],
    is_sponsored: true,
  });
  assert.equal(ambiguous.risk_level, "HIGH RISK");
  assert.equal(ambiguous.summary.fail, 1);
  assert.equal(ambiguous.findings[0].rule_id, "CA_AD_STANDARDS_DISCLOSURE_AMBIGUOUS");

  const okAd = checkAdCompliance({
    text: "#ad Sharing how this compact tripod fits my studio workflow.",
    markets: ["CA"],
    is_sponsored: true,
  });
  assert.equal(okAd.risk_level, "LOW RISK (PASS)");
  assert.equal(okAd.summary.fail, 0);

  const okSponsored = checkAdCompliance({
    text: "#paidpartnership Walking through our Toronto brand setup.",
    markets: ["CA"],
    is_sponsored: true,
  });
  assert.equal(okSponsored.risk_level, "LOW RISK (PASS)");
  assert.equal(okSponsored.summary.fail, 0);
});

test("EU market passes German Anzeige / Werbung (with or without #)", () => {
  const anzeige = checkAdCompliance({
    text: "Anzeige — So nutze ich diese Kaffeemuehle im Alltag.",
    markets: ["EU"],
    is_sponsored: true,
  });
  assert.equal(anzeige.risk_level, "LOW RISK (PASS)");
  assert.equal(anzeige.summary.fail, 0);
  assert.equal(anzeige.findings.length, 0);

  const werbung = checkAdCompliance({
    text: "#Werbung Mein ehrlicher Erfahrungsbericht zum taeglichen Setup.",
    markets: ["EU"],
    is_sponsored: true,
  });
  assert.equal(werbung.risk_level, "LOW RISK (PASS)");
  assert.equal(werbung.summary.fail, 0);
});

test("EU market passes Swedish Reklam / Annons / Betalt samarbete (with or without #)", () => {
  const reklam = checkAdCompliance({
    text: "Reklam — Sa har anvander jag denna produkt i min vardag.",
    markets: ["EU"],
    is_sponsored: true,
  });
  assert.equal(reklam.risk_level, "LOW RISK (PASS)");
  assert.equal(reklam.summary.fail, 0);

  const annons = checkAdCompliance({
    text: "#Annons En enkel genomgang av var nya skapelserutin.",
    markets: ["EU"],
    is_sponsored: true,
  });
  assert.equal(annons.risk_level, "LOW RISK (PASS)");
  assert.equal(annons.summary.fail, 0);

  const betalt = checkAdCompliance({
    text: "Betalt samarbete med Nordic Gear — min dagliga setup.",
    markets: ["EU"],
    is_sponsored: true,
  });
  assert.equal(betalt.risk_level, "LOW RISK (PASS)");
  assert.equal(betalt.summary.fail, 0);
});

test("EU market fails English #ad alone with EU-DISC-01 and HIGH RISK", () => {
  const res = checkAdCompliance({
    text: "#ad Sharing how I use this travel mug every morning.",
    markets: ["EU"],
    is_sponsored: true,
  });

  assert.equal(res.risk_level, "HIGH RISK");
  assert.equal(res.summary.fail, 1);
  assert.equal(res.findings[0].rule_id, "EU-DISC-01");
  assert.ok(res.safe_alternatives[0].text.startsWith("Anzeige — "));
});

test("enforces strict single-FAIL => HIGH RISK invariant across markets", () => {
  const singleFailOnly = checkAdCompliance({
    text: "Sharing my everyday coffee setup.",
    markets: ["US"],
    is_sponsored: true,
  });
  assert.equal(singleFailOnly.summary.fail, 1);
  assert.equal(singleFailOnly.summary.warn, 0);
  assert.equal(singleFailOnly.risk_level, "HIGH RISK");

  const singleFailPlusWarn = checkAdCompliance({
    text: "Only 1 left for this desk lamp!",
    markets: ["US"],
    is_sponsored: true,
  });
  assert.equal(singleFailPlusWarn.summary.fail, 1);
  assert.ok(singleFailPlusWarn.summary.warn >= 1);
  assert.equal(singleFailPlusWarn.risk_level, "HIGH RISK");
});

test("rejects ambiguous #aff / #gifted tag under UK ASA and suggests #Ad", () => {
  const res = checkAdCompliance({
    text: "#gifted Love testing this new espresso grinder in London.",
    markets: ["UK"],
    is_sponsored: true,
  });

  assert.equal(res.risk_level, "HIGH RISK");
  assert.equal(res.summary.fail, 1);
  assert.equal(res.findings[0].rule_id, "UK_ASA_DISCLOSURE_AMBIGUOUS");
  assert.ok(res.safe_alternatives[0].text.startsWith("#Ad "));
});

test("flags buried disclosure as MEDIUM RISK when no hard fail exists", () => {
  const longLead = "A".repeat(160);
  const res = checkAdCompliance({
    text: `${longLead} #ad`,
    markets: ["US"],
    is_sponsored: true,
  });

  assert.equal(res.risk_level, "MEDIUM RISK");
  assert.equal(res.summary.fail, 0);
  assert.equal(res.summary.warn, 1);
  assert.equal(res.findings[0].rule_id, "US_FTC_DISCLOSURE_BURIED");
});

test("catches TikTok Shop banned health, income, before/after, and off-platform claims", () => {
  const res = checkAdCompliance({
    text: "Miracle formula cures acne overnight! See before and after results and make $10,000/month guaranteed income. DM me to buy via PayPal me.",
    markets: "ALL",
    is_sponsored: true,
  });

  assert.equal(res.risk_level, "HIGH RISK");
  assert.ok(res.summary.fail >= 9);

  const ids = new Set(res.findings.map((f) => f.rule_id));
  assert.ok(ids.has("TTS_BANNED_HEALTH_DISEASE"));
  assert.ok(ids.has("TTS_BANNED_INCOME_EARNINGS"));
  assert.ok(ids.has("TTS_BANNED_BEFORE_AFTER"));
  assert.ok(ids.has("TTS_OFF_PLATFORM_REDIRECT"));
  assert.ok(ids.has("CA_AD_STANDARDS_DISCLOSURE_MISSING"));
  assert.ok(ids.has("EU-DISC-01"));

  assert.equal(res.safe_alternatives.length, 3);
  for (const alt of res.safe_alternatives) {
    assert.ok(typeof alt.text === "string" && alt.text.length > 0);
    assert.ok(!/cures acne/i.test(alt.text));
    assert.ok(!/guaranteed income/i.test(alt.text));
    assert.ok(!/before and after/i.test(alt.text));
  }
});

test("checks AU ACCC and EU DSA dark-pattern urgency and pricing substantiation", () => {
  const res = checkAdCompliance({
    text: "Paid partnership Anzeige: Was $99 now $29, only 1 left and expires in 5 minutes!",
    markets: ["AU", "EU"],
    is_sponsored: true,
  });

  assert.equal(res.risk_level, "MEDIUM RISK");
  assert.equal(res.summary.fail, 0);
  assert.equal(res.summary.warn, 3);

  const ids = new Set(res.findings.map((f) => f.rule_id));
  assert.ok(ids.has("EU_AU_DARK_PATTERN_URGENCY"));
  assert.ok(ids.has("AU_UK_ORIGIN_PRICE_SUBSTANTIATION"));
});

test("passes clean compliant multi-market copy across ALL markets with no duplicate tags", () => {
  const res = checkAdCompliance({
    text: "#Ad #TikTokShopPartner Anzeige Sharing how this compact travel kettle fits into my weekday coffee routine.",
    markets: "ALL",
    is_sponsored: true,
  });

  assert.equal(res.risk_level, "LOW RISK (PASS)");
  assert.equal(res.summary.fail, 0);
  assert.equal(res.summary.warn, 0);
  assert.equal(res.findings.length, 0);
  assert.equal(res.safe_alternatives.length, 3);
  assert.ok(res.meta.note.includes("https://builderlog.net/en/ftc-check/"));
  for (const alt of res.safe_alternatives) {
    assert.equal(
      (alt.text.match(/#TikTokShopPartner/gi) || []).length,
      1,
      `Expected no duplicate #TikTokShopPartner in: ${alt.text}`
    );
    const recheck = checkAdCompliance({
      text: alt.text,
      markets: "ALL",
      is_sponsored: true,
    });
    assert.equal(recheck.summary.fail, 0);
  }
});

test("normalizeMarkets validates input and rejects unknown codes", () => {
  assert.deepEqual(normalizeMarkets("us, uk, ca"), ["US", "UK", "CA"]);
  assert.throws(() => normalizeMarkets(["MARS"]), /Unsupported market/);
  assert.throws(() => checkAdCompliance({ text: "   " }), /non-empty string/);
});

test("MCP stdio server completes initialize, tools/list, and tools/call over JSON-RPC", async () => {
  const child = spawn(process.execPath, [SERVER_PATH], {
    stdio: ["pipe", "pipe", "pipe"],
  });

  const responses = [];
  let stdoutBuf = "";

  let timer;
  const done = new Promise((resolve, reject) => {
    child.stdout.on("data", (chunk) => {
      stdoutBuf += chunk.toString("utf8");
      const lines = stdoutBuf.split("\n");
      stdoutBuf = lines.pop() || "";
      for (const line of lines) {
        if (!line.trim()) continue;
        responses.push(JSON.parse(line));
        if (responses.length === 3) {
          clearTimeout(timer);
          resolve();
        }
      }
    });
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    timer = setTimeout(
      () => reject(new Error("MCP stdio test timed out")),
      5000
    );
  });

  const send = (obj) => child.stdin.write(`${JSON.stringify(obj)}\n`);

  send({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "unit-test", version: "1.0.0" },
    },
  });
  send({ jsonrpc: "2.0", method: "notifications/initialized" });
  send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  send({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: {
      name: "check_ad_compliance",
      arguments: {
        text: "Lose 10 lbs in 7 days with this miracle drop!",
        markets: ["US", "UK", "CA", "EU", "TIKTOK_SHOP"],
        is_sponsored: true,
      },
    },
  });

  await done;
  child.kill();

  assert.equal(responses[0].id, 1);
  assert.equal(responses[0].result.serverInfo.name, "free-ad-compliance-mcp");

  assert.equal(responses[1].id, 2);
  assert.equal(responses[1].result.tools.length, 2);

  assert.equal(responses[2].id, 3);
  assert.equal(responses[2].result.isError, false);
  const parsed = JSON.parse(responses[2].result.content[0].text);
  assert.equal(parsed.risk_level, "HIGH RISK");
  assert.equal(parsed.safe_alternatives.length, 3);
});
