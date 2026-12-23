import {
  CONTENT_RULES,
  DISCLOSURE_REQUIREMENTS,
  SUPPORTED_MARKETS,
} from "./rules.js";

const FOOTER_NOTE =
  "Standalone MIT preflight check. Free 30-sec web audit: https://builderlog.net/en/ftc-check/ | Full local multi-channel ops packs: https://builderlog.net/en/";

export function normalizeMarkets(marketsInput) {
  if (!marketsInput || marketsInput === "ALL") {
    return [...SUPPORTED_MARKETS];
  }
  const rawList = Array.isArray(marketsInput)
    ? marketsInput
    : String(marketsInput)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  if (rawList.length === 0 || rawList.some((m) => m.toUpperCase() === "ALL")) {
    return [...SUPPORTED_MARKETS];
  }

  const normalized = [];
  for (const item of rawList) {
    const upper = item.toUpperCase().replace(/[\s-]+/g, "_");
    if (!SUPPORTED_MARKETS.includes(upper)) {
      throw new Error(
        `Unsupported market "${item}". Supported values: ${SUPPORTED_MARKETS.join(", ")}, ALL`
      );
    }
    if (!normalized.includes(upper)) {
      normalized.push(upper);
    }
  }
  return normalized;
}

function findFirstMatchIndex(text, regex) {
  const flags = regex.flags.replace("g", "");
  const clone = new RegExp(regex.source, flags);
  const match = clone.exec(text);
  return match ? { index: match.index, value: match[0].trim() } : null;
}

function checkDisclosureForMarket(text, market, isSponsored) {
  const findings = [];
  if (!isSponsored) {
    return findings;
  }

  const cfg = DISCLOSURE_REQUIREMENTS[market];
  const accepted = findFirstMatchIndex(text, cfg.acceptedPattern);
  const ambiguous = findFirstMatchIndex(text, cfg.ambiguousPattern);

  if (!accepted) {
    if (ambiguous) {
      const ruleId = cfg.strictRuleIdOnFail
        ? cfg.ruleId
        : `${cfg.jurisdiction}_DISCLOSURE_AMBIGUOUS`;
      findings.push({
        rule_id: ruleId,
        jurisdiction: cfg.jurisdiction,
        category: "disclosure",
        severity: "fail",
        matched: ambiguous.value,
        title: `Insufficient disclosure tag "${ambiguous.value}" for ${cfg.jurisdiction}`,
        reason: `${cfg.guidance} Replace "${ambiguous.value}" with "${cfg.preferredTag}" at the start.`,
      });
    } else {
      findings.push({
        rule_id: cfg.ruleId,
        jurisdiction: cfg.jurisdiction,
        category: "disclosure",
        severity: "fail",
        matched: "(missing)",
        title: `Missing upfront commercial disclosure for ${cfg.jurisdiction}`,
        reason: cfg.guidance,
      });
    }
    return findings;
  }

  if (accepted.index > cfg.maxLeadChars) {
    findings.push({
      rule_id: `${cfg.jurisdiction}_DISCLOSURE_BURIED`,
      jurisdiction: cfg.jurisdiction,
      category: "disclosure",
      severity: "warn",
      matched: accepted.value,
      title: `Commercial disclosure "${accepted.value}" appears too late (char ${accepted.index})`,
      reason: `Move "${cfg.preferredTag}" within the first ${cfg.maxLeadChars} characters so viewers see it before expanding the caption.`,
    });
  }

  return findings;
}

function pickLeadDisclosure(markets, isSponsored) {
  if (!isSponsored) return "";
  const hasUK = markets.includes("UK");
  const hasEU = markets.includes("EU");
  const hasTTS = markets.includes("TIKTOK_SHOP");
  const needsEnglishAd = markets.some((m) =>
    ["US", "UK", "AU", "CA", "TIKTOK_SHOP"].includes(m)
  );

  if (hasEU && !needsEnglishAd) {
    return "Anzeige —";
  }

  const parts = [];
  if (needsEnglishAd) {
    parts.push(hasUK ? "#Ad" : "#ad");
  }
  if (hasTTS) {
    parts.push("#TikTokShopPartner");
  }
  if (hasEU) {
    parts.push("Anzeige");
  }
  return parts.join(" ");
}

function cleanFlaggedPhrases(text, markets) {
  let cleaned = text.trim();

  // Strip ambiguous disclosure tags before prepending the compliant tag.
  cleaned = cleaned.replace(
    /(^|[\s([\-–—])(#sp\b|#spon\b|#collab\b|#aff\b|#gifted\b|#brandambassador\b|#tts\b|#pr\b)/gi,
    "$1"
  );

  for (const rule of CONTENT_RULES) {
    const applies = rule.jurisdictions.some((j) => markets.includes(j));
    if (!applies) continue;
    const rx = new RegExp(rule.pattern.source, rule.pattern.flags);
    cleaned = cleaned.replace(rx, rule.safeReplacement);
  }

  return cleaned.replace(/\s{2,}/g, " ").trim();
}

function buildSafeAlternatives(text, markets, findings, isSponsored) {
  const leadTag = pickLeadDisclosure(markets, isSponsored);
  const cleanedBody = cleanFlaggedPhrases(text, markets);

  const hasHealth = findings.some((f) => f.category === "health_claim");
  const hasIncome = findings.some((f) => f.category === "income_claim");
  const hasBeforeAfter = findings.some((f) => f.category === "before_after");

  const qualifierParts = [];
  if (hasHealth) {
    qualifierParts.push("Not intended to diagnose, treat, cure, or prevent any disease.");
  }
  if (hasIncome) {
    qualifierParts.push("Individual results vary based on effort and market factors.");
  }
  if (hasBeforeAfter) {
    qualifierParts.push("Results vary by individual routine.");
  }
  const qualifier = qualifierParts.length > 0 ? ` ${qualifierParts.join(" ")}` : "";

  const stripLeadingDisclosures = (str) =>
    str
      .replace(
        /^(?:(?:#ad|#tiktokshoppartner|#sponsored|#paidpartnership|#?(?:anzeige|werbung|reklam|annons)|#?betalt\s*samarbete|ad:|paid partnership)(?:[\s:–—-]+|$))+/i,
        ""
      )
      .trim();

  const alreadyHasLead =
    leadTag &&
    cleanedBody.toLowerCase().startsWith(leadTag.toLowerCase());

  const prefix = leadTag && !alreadyHasLead ? `${leadTag} ` : "";

  // Option 1: Minimal edit preserving original structure.
  const option1Core = alreadyHasLead
    ? cleanedBody
    : `${prefix}${stripLeadingDisclosures(cleanedBody)}`;
  const option1Text = `${option1Core}${qualifier}`.trim();

  // Option 2: Experience and routine framing suited for creator scripts and UGC.
  const topicSnippet = stripLeadingDisclosures(cleanedBody)
    .slice(0, 140)
    .trim();
  const routineCore =
    topicSnippet.length > 0
      ? `Here is how I use this in my daily setup: ${topicSnippet}`
      : "Here is how I use this product in my everyday routine.";
  const option2Text = `${leadTag ? `${leadTag} ` : ""}${routineCore}${
    qualifier || " Sharing my personal experience; results vary."
  }`.trim();

  // Option 3: Short above-the-fold caption under 180 characters.
  const shortCoreBase = stripLeadingDisclosures(cleanedBody);
  const maxBodyLen = Math.max(40, 165 - (leadTag ? leadTag.length + 1 : 0));
  const truncated =
    shortCoreBase.length > maxBodyLen
      ? `${shortCoreBase.slice(0, maxBodyLen - 3).trimEnd()}...`
      : shortCoreBase;
  const option3Text = `${leadTag ? `${leadTag} ` : ""}${truncated}`.trim();

  return [
    {
      option: 1,
      style: "Direct Compliant Rewrite (Minimal Edit)",
      text: option1Text,
      notes:
        "Replaces flagged claims with neutral phrasing and places required market disclosure upfront.",
    },
    {
      option: 2,
      style: "Personal Routine / UGC Safe Framing",
      text: option2Text,
      notes:
        "Reframes absolute promises into personal experience language to reduce TikTok Shop and regulator enforcement risk.",
    },
    {
      option: 3,
      style: "Short Above-the-Fold Caption",
      text: option3Text,
      notes:
        "Keeps disclosure in the opening words so it remains visible before platform truncation.",
    },
  ];
}

export function checkAdCompliance({
  text,
  markets = "ALL",
  is_sponsored = true,
} = {}) {
  if (typeof text !== "string" || text.trim().length === 0) {
    throw new Error("Input 'text' must be a non-empty string.");
  }

  const activeMarkets = normalizeMarkets(markets);
  const findings = [];

  for (const market of activeMarkets) {
    findings.push(...checkDisclosureForMarket(text, market, Boolean(is_sponsored)));
  }

  for (const rule of CONTENT_RULES) {
    const matchedMarkets = rule.jurisdictions.filter((j) =>
      activeMarkets.includes(j)
    );
    if (matchedMarkets.length === 0) continue;

    const rx = new RegExp(rule.pattern.source, rule.pattern.flags);
    const seenMatches = new Set();
    let match;
    while ((match = rx.exec(text)) !== null) {
      const phrase = match[0].trim();
      const dedupeKey = phrase.toLowerCase();
      if (seenMatches.has(dedupeKey)) continue;
      seenMatches.add(dedupeKey);

      findings.push({
        rule_id: rule.id,
        jurisdiction: matchedMarkets.join(", "),
        category: rule.category,
        severity: rule.severity,
        matched: phrase,
        title: rule.title,
        reason: rule.reason,
      });
    }
  }

  const failCount = findings.filter((f) => f.severity === "fail").length;
  const warnCount = findings.filter((f) => f.severity === "warn").length;

  // Enforce strict risk invariant: any fail finding must return HIGH RISK.
  let riskLevel = "LOW RISK (PASS)";
  if (failCount >= 1) {
    riskLevel = "HIGH RISK";
  } else if (warnCount >= 1) {
    riskLevel = "MEDIUM RISK";
  }

  const safeAlternatives = buildSafeAlternatives(
    text,
    activeMarkets,
    findings,
    Boolean(is_sponsored)
  );

  return {
    risk_level: riskLevel,
    summary: {
      markets_checked: activeMarkets,
      is_sponsored: Boolean(is_sponsored),
      fail: failCount,
      warn: warnCount,
      total_findings: findings.length,
    },
    findings,
    safe_alternatives: safeAlternatives,
    meta: {
      engine: "free-ad-compliance-mcp",
      version: "1.0.0",
      mode: "deterministic-local",
      note: FOOTER_NOTE,
    },
  };
}
