// Deterministic text normalization and distance helpers.
// ZERO React imports allowed.

const CORP_SUFFIX_TOKENS = new Set([
  "pvt",
  "ltd",
  "limited",
  "private",
  "laboratories",
  "laboratory",
  "labs",
  "lab",
  "pharma",
  "pharmaceuticals",
  "pharmaceutical",
  "industries",
  "industry",
  "healthcare",
  "health",
  "care",
  "inc",
  "incorporated",
  "corp",
  "corporation",
  "co",
  "company",
  "llp",
  "india",
]);

// Keep "health" and "care" only if stripping them would leave nothing!
// Actually, strictly match the skill's suffix list so "HealthPlus" -> "healthplus", "LifeCare" -> "lifecare"
const STRICT_CORP_SUFFIX_TOKENS = new Set([
  "pvt",
  "ltd",
  "limited",
  "private",
  "laboratories",
  "laboratory",
  "labs",
  "lab",
  "pharma",
  "pharmaceuticals",
  "pharmaceutical",
  "industries",
  "healthcare",
  "inc",
  "co",
  "llp",
  "corp",
  "corporation",
  "company",
]);

export function collapseSpaces(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function stripPunctuation(value: string): string {
  return value.replace(/[^a-zA-Z0-9\s]/g, " ");
}

/**
 * Normalize a product name for comparison.
 * Lowercase, trim, strip punctuation, collapse whitespace.
 */
export function normalizeProductName(value?: string): string {
  if (!value) return "";
  return collapseSpaces(stripPunctuation(value.toLowerCase()));
}

/**
 * Extract product name without trailing strength token (e.g. "500mg", "500", "5 ml")
 * for secondary display/suggestion helpers — NEVER used to relax strict batch matching.
 */
export function splitProductStrength(value: string): {
  baseName: string;
  strength: string;
} {
  const cleaned = collapseSpaces(value);
  const match = cleaned.match(/^(.*?)\s+(\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu|%)?)$/i);
  if (match && match[1] && match[2]) {
    return { baseName: match[1].trim(), strength: match[2].trim() };
  }
  return { baseName: cleaned, strength: "" };
}

/**
 * Normalize a manufacturer name by removing punctuation and corporate suffix tokens.
 */
export function normalizeManufacturer(value?: string): string {
  if (!value) return "";
  const tokens = manufacturerTokens(value);
  return tokens.join(" ");
}

export function manufacturerTokens(value?: string): string[] {
  if (!value) return [];
  const base = collapseSpaces(stripPunctuation(value.toLowerCase()));
  if (!base) return [];
  const rawTokens = base.split(" ").filter(Boolean);
  const filtered = rawTokens.filter((t) => !STRICT_CORP_SUFFIX_TOKENS.has(t));
  // Fallback if every single token was a suffix word (e.g., "Pharma Labs")
  return filtered.length > 0 ? filtered : rawTokens;
}

/**
 * Normalize a batch code.
 * Uppercase, trim, strip spaces.
 * IMPORTANT: Do NOT auto-convert O/0 or I/1 here! Those are handled ONLY in near-match checks.
 */
export function normalizeBatch(value?: string): string {
  if (!value) return "";
  return value.toUpperCase().replace(/\s+/g, "").trim();
}

/**
 * Standard Levenshtein edit distance (insert, delete, substitute = cost 1).
 */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j += 1) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const del = (prev[j] ?? 0) + 1;
      const ins = (curr[j - 1] ?? 0) + 1;
      const sub = (prev[j - 1] ?? 0) + cost;
      curr[j] = Math.min(del, ins, sub);
    }
    for (let j = 0; j <= b.length; j += 1) {
      prev[j] = curr[j] ?? 0;
    }
  }

  return prev[b.length] ?? 0;
}

/**
 * Token-set overlap ratio between two normalized strings (0..1).
 * Used for manufacturer token-set comparison and autocomplete suggestions.
 */
export function tokenSetMatch(a: string[], b: string[]): boolean {
  if (a.length === 0 || b.length === 0) return false;
  const setA = new Set(a);
  const setB = new Set(b);
  if (setA.size !== setB.size) return false;
  for (const token of setA) {
    if (!setB.has(token)) return false;
  }
  return true;
}

export function tokenOverlapRatio(a: string, b: string): number {
  const tokensA = new Set(normalizeProductName(a).split(" ").filter(Boolean));
  const tokensB = new Set(normalizeProductName(b).split(" ").filter(Boolean));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  let shared = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) shared += 1;
  }
  return shared / Math.max(tokensA.size, tokensB.size);
}

/**
 * Detect OCR/typo look-alike pairs between two equal-length batch strings.
 * ONLY used to explain a near-match (NOT_FULLY_VERIFIABLE), never to produce FLAGGED.
 */
export function describeBatchDifference(inputBatch: string, recordBatch: string): string {
  const a = normalizeBatch(inputBatch);
  const b = normalizeBatch(recordBatch);
  if (a.length === b.length) {
    const diffs: string[] = [];
    for (let i = 0; i < a.length; i += 1) {
      if (a[i] !== b[i]) {
        const pair = `${a[i]}/${b[i]}`;
        const isConfusable =
          pair === "O/0" || pair === "0/O" || pair === "I/1" || pair === "1/I" || pair === "l/1";
        diffs.push(
          isConfusable
            ? `position ${i + 1}: "${a[i]}" vs "${b[i]}" (easy to misread)`
            : `position ${i + 1}: "${a[i]}" vs "${b[i]}"`
        );
      }
    }
    if (diffs.length > 0) {
      return `Your batch "${a}" is 1 character away from alert batch "${b}" (${diffs.join(", ")}).`;
    }
  }
  return `Your batch "${a}" is 1 character away from alert batch "${b}". Check the printed pack carefully.`;
}

// Re-export unused reference guard helper if callers want the suffix list
export const CORPORATE_SUFFIX_LIST = Array.from(STRICT_CORP_SUFFIX_TOKENS);
export const _unusedLegacySetSize = CORP_SUFFIX_TOKENS.size;
