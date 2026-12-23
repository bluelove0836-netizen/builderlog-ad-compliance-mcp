// Deterministic compliance rules for standalone preflight checks.
// Zero external dependencies and zero external API calls.

export const SUPPORTED_MARKETS = Object.freeze([
  "US",
  "UK",
  "AU",
  "CA",
  "EU",
  "TIKTOK_SHOP",
]);

export const DISCLOSURE_REQUIREMENTS = Object.freeze({
  US: {
    ruleId: "US_FTC_DISCLOSURE_MISSING",
    jurisdiction: "US_FTC",
    preferredTag: "#ad",
    acceptedPattern:
      /(^|[\s([\-–—])(#ad\b|#sponsored\b|#paidpartnership\b|#tiktokshoppartner\b|paid partnership\b|sponsored by\b|affiliate link\b|commission earned\b)/i,
    ambiguousPattern:
      /(^|[\s([\-–—])(#sp\b|#spon\b|#collab\b|#partner\b|#ambassador\b|#gifted\b)/i,
    maxLeadChars: 140,
    guidance:
      "US FTC Endorsement Guides require clear, conspicuous disclosure (e.g., #ad, Paid partnership, or #TikTokShopPartner) near the start of the post, not buried below the fold or hidden in a hashtag block.",
  },
  UK: {
    ruleId: "UK_ASA_DISCLOSURE_MISSING",
    jurisdiction: "UK_ASA",
    preferredTag: "#Ad",
    acceptedPattern:
      /(^|[\s([\-–—])(#ad\b|\badvert\b|\badvertisement\b|paid partnership\b)/i,
    ambiguousPattern:
      /(^|[\s([\-–—])(#sp\b|#spon\b|#collab\b|#aff\b|#affiliate\b|#gifted\b|#brandambassador\b|#pr\b)/i,
    maxLeadChars: 80,
    guidance:
      "UK ASA / CAP Code requires an upfront, unambiguous identifier such as #Ad or Advert right at the start. Tags like #aff, #gifted, #collab, or #spon alone do not satisfy ASA guidance.",
  },
  AU: {
    ruleId: "AU_ACCC_DISCLOSURE_MISSING",
    jurisdiction: "AU_ACCC",
    preferredTag: "#ad",
    acceptedPattern:
      /(^|[\s([\-–—])(#ad\b|#sponsored\b|paid partnership\b|sponsored post\b|paid promotion\b)/i,
    ambiguousPattern:
      /(^|[\s([\-–—])(#sp\b|#spon\b|#collab\b|#gifted\b|#partner\b)/i,
    maxLeadChars: 120,
    guidance:
      "Australian Consumer Law (ACCC) prohibits misleading omissions of commercial relationships. Place #ad or Paid partnership prominently at the beginning.",
  },
  CA: {
    ruleId: "CA_AD_STANDARDS_DISCLOSURE_MISSING",
    jurisdiction: "CA_AD_STANDARDS",
    preferredTag: "#ad",
    acceptedPattern:
      /(^|[\s([\-–—])(#ad\b|#sponsored\b|#paidpartnership\b|paid partnership\b|sponsored by\b|#commandit[eé]\b|\bpublicit[eé]\b)/i,
    ambiguousPattern:
      /(^|[\s([\-–—])(#sp\b|#spon\b|#collab\b|#partner\b|#ambassador\b|#gifted\b|#pr\b)/i,
    maxLeadChars: 120,
    guidance:
      "Ad Standards Canada Influencer Marketing Guidelines require clear, upfront, widely understood disclosure (#ad, #sponsored, #paidpartnership, or French Publicite/#commandite) before the fold. Abbreviations such as #sp, #spon, or #collab are insufficient.",
  },
  EU: {
    ruleId: "EU-DISC-01",
    jurisdiction: "EU_DSA",
    preferredTag: "Anzeige",
    strictRuleIdOnFail: true,
    acceptedPattern:
      /(^|[\s([\-–—])(#?(?:anzeige|werbung|reklam|annons)\b|#?betalt\s*samarbete\b)/i,
    ambiguousPattern:
      /(^|[\s([\-–—])(#ad\b|\bad\b|#sponsored\b|#sp\b|#spon\b|#collab\b|#gifted\b|#partner\b|paid partnership\b)/i,
    maxLeadChars: 120,
    guidance:
      "EU (DE/SE) DSA Art. 26 & national UWG/Marketing Act rules require clear local-language upfront commercial disclosure: German Anzeige/Werbung or Swedish Reklam/Annons/Betalt samarbete (with or without #). English #ad alone fails EU-DISC-01.",
  },
  TIKTOK_SHOP: {
    ruleId: "TIKTOK_SHOP_DISCLOSURE_MISSING",
    jurisdiction: "TIKTOK_SHOP",
    preferredTag: "#ad #TikTokShopPartner",
    acceptedPattern:
      /(^|[\s([\-–—])(#tiktokshoppartner\b|#ad\b|commission earned\b|paid partnership\b|eligible for commission\b)/i,
    ambiguousPattern:
      /(^|[\s([\-–—])(#sp\b|#spon\b|#collab\b|#tts\b|#partner\b)/i,
    maxLeadChars: 120,
    guidance:
      "TikTok Shop creator and affiliate promotions require clear upfront commercial disclosure (#ad and/or #TikTokShopPartner) in addition to enabling the platform branded-content toggle.",
  },
});

export const CONTENT_RULES = Object.freeze([
  {
    id: "TTS_BANNED_HEALTH_DISEASE",
    jurisdictions: ["TIKTOK_SHOP", "US", "UK", "AU", "CA", "EU"],
    category: "health_claim",
    severity: "fail",
    title: "Prohibited disease cure, treatment, or medical claim",
    pattern:
      /\b(cures?|heals?|treats?|prevents?|eliminates?)\s+(acne|eczema|psoriasis|cancer|diabetes|arthritis|anxiety|depression|insomnia|hair loss|baldness|inflammation|disease|infections?)\b|\b(fda[\s-]?approved|clinically proven to cure|replaces? prescription|tga[\s-]?approved|health canada approved)\b/gi,
    reason:
      "Unlicensed cosmetics, wellness goods, and supplements cannot claim to cure, treat, heal, or prevent medical conditions, or assert unverified FDA/TGA/Health Canada approval.",
    safeReplacement: "supports your daily wellness and care routine",
  },
  {
    id: "TTS_BANNED_WEIGHT_MIRACLE",
    jurisdictions: ["TIKTOK_SHOP", "US", "UK", "AU", "CA", "EU"],
    category: "health_claim",
    severity: "fail",
    title: "Exaggerated weight-loss or body-alteration promise",
    pattern:
      /\b(lose\s+\d+\s*(?:lbs?|pounds?|kg|kilos?)\s*(?:in|within)\s+\d+\s*(?:days?|weeks?)|melts?\s+(?:belly\s+)?fat|burn(?:s|ing)?\s+fat\s+(?:overnight|instantly|effortlessly)|detox(?:es|ify)?\s+(?:your\s+)?(?:liver|toxins|body)|miracle\s+(?:pill|cream|serum|drop|formula|supplement))\b/gi,
    reason:
      "TikTok Shop and consumer regulators ban rapid weight-loss timelines, fat-melting guarantees, toxin-cleansing claims, and miracle product descriptions.",
    safeReplacement: "fits easily into a balanced daily routine",
  },
  {
    id: "TTS_BANNED_INCOME_EARNINGS",
    jurisdictions: ["TIKTOK_SHOP", "US", "UK", "AU", "CA", "EU"],
    category: "income_claim",
    severity: "fail",
    title: "Guaranteed income or unrealistic financial earnings claim",
    pattern:
      /\b(guaranteed\s+(?:income|profit|profits|returns?|roi|money|sales)|make\s+\$?\d[\d,.]*k?\s*(?:\/|\s*per\s*|\s*a\s*)(?:day|week|month)|earn\s+\$?\d[\d,.]*k?\s*(?:overnight|effortlessly|guaranteed)|get\s+rich\s+quick|passive\s+income\s+overnight|quit\s+your\s+(?:9[\s-]?to[\s-]?5|job)\s+in\s+\d+\s*(?:days?|weeks?)|risk[\s-]?free\s+(?:profit|income|returns?)|100%\s+roi)\b/gi,
    reason:
      "Promising guaranteed earnings, fixed dollar income without substantiation, or effortless wealth violates FTC, ASA, ACCC, Ad Standards Canada, EU, and TikTok Shop financial claim rules.",
    safeReplacement: "helps streamline your workflow (individual results vary)",
  },
  {
    id: "TTS_BANNED_BEFORE_AFTER",
    jurisdictions: ["TIKTOK_SHOP", "US", "UK", "AU", "CA", "EU"],
    category: "before_after",
    severity: "fail",
    title: "Prohibited before/after or overnight transformation claim",
    pattern:
      /\b(before\s*(?:and|&|\/)\s*after|overnight\s+(?:transformation|results?|fix)|instant\s+(?:results?|transformation|wrinkle\s+removal)|erases?\s+wrinkles?\s+(?:in\s+\d+\s*(?:minutes?|days?)|instantly))\b/gi,
    reason:
      "Before-and-after comparisons and overnight transformation claims frequently trigger automated TikTok Shop listing violations and regulator substantiation challenges.",
    safeReplacement: "consistent day-to-day appearance care over time",
  },
  {
    id: "ABSOLUTE_GUARANTEE_EXAGGERATION",
    jurisdictions: ["TIKTOK_SHOP", "US", "UK", "AU", "CA", "EU"],
    category: "exaggeration",
    severity: "fail",
    title: "Unsubstantiated absolute guarantee or zero-risk claim",
    pattern:
      /\b(100%\s+(?:guaranteed|effective|proven|safe)|works?\s+for\s+everyone|zero\s+side\s+effects|no\s+side\s+effects\s+ever|scientifically\s+proven\s+to\s+work\s+for\s+all)\b/gi,
    reason:
      "Absolute efficacy or zero-side-effect guarantees cannot be substantiated for general audiences and trigger high-risk compliance flags.",
    safeReplacement: "designed for everyday use; individual experiences vary",
  },
  {
    id: "TTS_OFF_PLATFORM_REDIRECT",
    jurisdictions: ["TIKTOK_SHOP"],
    category: "platform_policy",
    severity: "fail",
    title: "TikTok Shop off-platform payment or checkout redirection",
    pattern:
      /\b(dm\s+(?:me\s+)?to\s+(?:buy|order|purchase)|paypal\s+me|venmo\s+me|zelle\s+me|bypass\s+tiktok\s+shop|buy\s+off[\s-]?platform|order\s+on\s+whatsapp)\b/gi,
    reason:
      "Directing TikTok Shop viewers to external payment apps or off-platform checkout violates TikTok Shop Anti-Circumvention policy and causes account violation points.",
    safeReplacement: "check the official shop product card directly",
  },
  {
    id: "EU_AU_DARK_PATTERN_URGENCY",
    jurisdictions: ["EU", "AU", "CA", "UK", "US"],
    category: "urgency_pricing",
    severity: "warn",
    title: "Potential false urgency or unverified scarcity pressure",
    pattern:
      /\b(only\s+1\s+left|expires?\s+in\s+\d+\s*minutes?|price\s+doubles?\s+(?:tonight|in\s+\d+)|last\s+chance\s+ever|act\s+now\s+or\s+lose\s+forever)\b/gi,
    reason:
      "Countdown scarcity and 'last chance ever' claims are considered deceptive dark patterns under EU DSA/UCPD, UK ASA, AU ACCC, CA Competition Act, and US FTC unless strictly factual.",
    safeReplacement: "currently available while current stock lasts",
  },
  {
    id: "AU_UK_ORIGIN_PRICE_SUBSTANTIATION",
    jurisdictions: ["AU", "UK", "CA", "EU"],
    category: "substantiation",
    severity: "warn",
    title: "Origin, award, or strike-through pricing claim requiring proof",
    pattern:
      /\b(100%\s+(?:australian|canadian)\s+made|uk['’]?s?\s+#?1\s+best[\s-]?selling|was\s+[\$£€]\d+[\d,.]*\s+now\s+[\$£€]\d+[\d,.]*|lowest\s+price\s+guaranteed)\b/gi,
    reason:
      "Comparative pricing ('was/now'), '#1' rankings, and origin claims require documented prior selling history or independent verification under ACCC, ASA, Ad Standards Canada, and EU rules.",
    safeReplacement: "featured offer (verify pricing and origin records before publishing)",
  },
]);

export function listAllRules() {
  const disclosures = Object.entries(DISCLOSURE_REQUIREMENTS).map(
    ([market, cfg]) => ({
      id: cfg.ruleId,
      market,
      jurisdiction: cfg.jurisdiction,
      category: "disclosure",
      severity: "fail",
      preferredTag: cfg.preferredTag,
      maxLeadChars: cfg.maxLeadChars,
      guidance: cfg.guidance,
    })
  );

  const content = CONTENT_RULES.map((rule) => ({
    id: rule.id,
    jurisdictions: rule.jurisdictions,
    category: rule.category,
    severity: rule.severity,
    title: rule.title,
    reason: rule.reason,
  }));

  return {
    supported_markets: SUPPORTED_MARKETS,
    total_rules: disclosures.length + content.length,
    disclosure_rules: disclosures,
    content_rules: content,
  };
}
