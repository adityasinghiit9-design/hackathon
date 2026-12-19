// Deterministic field-level matching helpers.
// ZERO React imports allowed.
// Strict rule: NEVER fuzzy-match a batch into FLAGGED.

import {
  describeBatchDifference,
  levenshtein,
  manufacturerTokens,
  normalizeBatch,
  normalizeManufacturer,
  normalizeProductName,
  tokenSetMatch,
} from "./normalize";
import type { AlertRecord, FieldMatchStatus, NearMatch } from "./types";

export function matchProduct(
  inputProduct: string,
  record: AlertRecord
): FieldMatchStatus {
  const normInput = normalizeProductName(inputProduct);
  if (!normInput) return "missing";
  const normRecord = normalizeProductName(record.productName);
  if (normInput === normRecord) return "exact";
  if (record.aliases?.some((alias) => normalizeProductName(alias) === normInput)) {
    return "alias";
  }
  return "none";
}

export function matchManufacturer(
  inputMfg: string,
  record: AlertRecord
): FieldMatchStatus {
  const normInput = normalizeManufacturer(inputMfg);
  if (!normInput) return "missing";

  const normRecord = normalizeManufacturer(record.manufacturer);
  if (normInput === normRecord) return "exact";

  const inputTokens = manufacturerTokens(inputMfg);
  const recordTokens = manufacturerTokens(record.manufacturer);
  if (tokenSetMatch(inputTokens, recordTokens)) {
    return "exact";
  }

  if (record.manufacturerAliases?.length) {
    for (const alias of record.manufacturerAliases) {
      if (normalizeManufacturer(alias) === normInput) return "alias";
      if (tokenSetMatch(inputTokens, manufacturerTokens(alias))) return "alias";
    }
  }

  return "none";
}

export function matchBatchExact(inputBatch: string, record: AlertRecord): boolean {
  const normInput = normalizeBatch(inputBatch);
  const normRecord = normalizeBatch(record.batch);
  if (!normInput || !normRecord) return false;
  return normInput === normRecord;
}

export interface MatchSummary {
  exactMatch?: AlertRecord;
  exactFieldMatches?: Record<"product" | "manufacturer" | "batch", FieldMatchStatus>;
  partialMatches: NearMatch[];
  nearBatchMatches: NearMatch[];
  closestFieldMatches: Record<"product" | "manufacturer" | "batch", FieldMatchStatus>;
}

function isMatched(status: FieldMatchStatus): boolean {
  return status === "exact" || status === "alias";
}

/**
 * Compare a fully-populated pack input against every alert record.
 * Evaluates exact matches, partial matches (exact batch + 1 other field),
 * and near-batch matches (same product + mfg, batch Levenshtein distance === 1).
 */
export function findAlertMatches(
  input: { productName: string; manufacturer: string; batch: string },
  alerts: AlertRecord[]
): MatchSummary {
  const partialMatches: NearMatch[] = [];
  const nearBatchMatches: NearMatch[] = [];
  const normBatch = normalizeBatch(input.batch);

  let exactMatch: AlertRecord | undefined;
  let exactFieldMatches:
    | Record<"product" | "manufacturer" | "batch", FieldMatchStatus>
    | undefined;

  let bestScore = -1;
  let closestFieldMatches: Record<"product" | "manufacturer" | "batch", FieldMatchStatus> = {
    product: "none",
    manufacturer: "none",
    batch: "none",
  };

  for (const record of alerts) {
    const pStatus = matchProduct(input.productName, record);
    const mStatus = matchManufacturer(input.manufacturer, record);
    const bExact = matchBatchExact(input.batch, record);
    const pHit = isMatched(pStatus);
    const mHit = isMatched(mStatus);
    const dist =
      normBatch && record.batch ? levenshtein(normBatch, normalizeBatch(record.batch)) : 99;
    const bStatus: FieldMatchStatus = bExact ? "exact" : dist === 1 ? "near" : "none";

    // Rule 3 candidate: exact/alias product + exact/alias/token-set mfg + exact batch
    if (pHit && mHit && bExact && !exactMatch) {
      exactMatch = record;
      exactFieldMatches = { product: pStatus, manufacturer: mStatus, batch: "exact" };
    }

    // Rule 4 candidate: exact batch, but only one of product or manufacturer matches
    if (bExact && pHit !== mHit) {
      const matchedLabel = pHit ? "product name" : "manufacturer";
      const differedLabel = pHit ? "manufacturer" : "product name";
      partialMatches.push({
        record,
        matchType: "partial_exact_batch",
        why: `Exact batch "${normalizeBatch(record.batch)}" matches ${record.id}, and ${matchedLabel} matches, but ${differedLabel} differs ("${pHit ? record.manufacturer : record.productName}").`,
      });
    }

    // Rule 5 candidate: same product + manufacturer and batch edit distance === 1
    if (pHit && mHit && !bExact && dist === 1) {
      nearBatchMatches.push({
        record,
        matchType: "near_batch",
        why: describeBatchDifference(input.batch, record.batch),
      });
    }

    const score =
      (pHit ? 3 : 0) +
      (mHit ? 3 : 0) +
      (bExact ? 4 : dist === 1 ? 2 : 0);
    if (score > bestScore) {
      bestScore = score;
      closestFieldMatches = { product: pStatus, manufacturer: mStatus, batch: bStatus };
    }
  }

  return {
    exactMatch,
    exactFieldMatches,
    partialMatches,
    nearBatchMatches,
    closestFieldMatches,
  };
}
