// Deterministic 7-rule verdict decision engine.
// ZERO React imports allowed. ZERO LLM calls allowed.
//
// Decision table (top to bottom, first hit wins):
//   1. product, manufacturer, or batch missing      -> NOT_FULLY_VERIFIABLE (MISSING_IDENTIFIERS)
//   2. scanned GTIN present & check digit invalid   -> NOT_FULLY_VERIFIABLE (BARCODE_INVALID)
//   3. product + manufacturer + batch exact match   -> FLAGGED              (EXACT_MATCH)
//   4. batch exact, only 1 of product/mfg matches   -> NOT_FULLY_VERIFIABLE (PARTIAL_MATCH)
//   5. product + mfg match, batch edit distance = 1 -> NOT_FULLY_VERIFIABLE (NEAR_BATCH_MATCH)
//   6. pack mfg/expiry predates coverageStart       -> NOT_FULLY_VERIFIABLE (COVERAGE_GAP)
//   7. otherwise                                    -> NO_MATCH             (NO_ALERT_IN_DATASET)

import { findAlertMatches } from "./match";
import { normalizeBatch } from "./normalize";
import { checkBarcode, checkExpiry, predatesCoverageStart } from "./validate";
import type { AlertRecord, DatasetMeta, PackInput, VerdictResult } from "./types";

function formatShortDate(iso: string): string {
  const parts = iso.split("-");
  if (parts.length < 3) return iso;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const m = months[monthIdx];
  if (!m || !year || Number.isNaN(day)) return iso;
  return `${day} ${m} ${year}`;
}

export function evaluatePack(
  input: PackInput,
  alerts: AlertRecord[],
  meta: DatasetMeta,
  referenceDate: Date = new Date()
): VerdictResult {
  const productName = (input.productName ?? "").trim();
  const manufacturer = (input.manufacturer ?? "").trim();
  const batch = normalizeBatch(input.batch);
  const expiry = input.expiry?.trim() || undefined;
  const mfgDate = input.mfgDate?.trim() || undefined;
  const gtin = input.gtin?.trim() || undefined;

  const expiryCheck = checkExpiry(expiry, referenceDate);
  const barcodeCheck = checkBarcode(gtin, input.scanFormat);

  const asOfDisplay = formatShortDate(meta.asOf);

  const baseDisclaimers = [
    `Dataset coverage: ${formatShortDate(meta.coverageStart)} to ${asOfDisplay}.`,
    "No dosage advice or automatic substitution is provided. Confirm questions with a licensed pharmacist or doctor.",
  ];

  const checkedInput = { productName, manufacturer, batch, expiry, mfgDate, gtin };

  // RULE 1: Missing identifiers
  const missingFields: ("productName" | "manufacturer" | "batch")[] = [];
  if (!productName) missingFields.push("productName");
  if (!manufacturer) missingFields.push("manufacturer");
  if (!batch) missingFields.push("batch");

  if (missingFields.length > 0) {
    const labelMap = {
      productName: "medicine name",
      manufacturer: "manufacturer",
      batch: "batch number",
    };
    const readableMissing = missingFields.map((f) => labelMap[f]).join(", ");
    return {
      verdict: "NOT_FULLY_VERIFIABLE",
      reasons: ["MISSING_IDENTIFIERS"],
      ruleFired: {
        number: 1,
        label: "Missing required identifiers",
        detail: `Missing: ${readableMissing}. All three fields are needed to check alert lists strictly.`,
      },
      explanation: `We cannot finish checking this pack because the ${readableMissing} is missing. Add it from the printed strip or box and check again.`,
      nearMatches: [],
      missingFields,
      fieldMatches: {
        product: productName ? "none" : "missing",
        manufacturer: manufacturer ? "none" : "missing",
        batch: batch ? "none" : "missing",
      },
      packChecks: {
        expiry: expiryCheck.status,
        expiryNote: expiryCheck.note,
        barcode: barcodeCheck.status,
        barcodeNote: barcodeCheck.note,
      },
      datasetAsOf: meta.asOf,
      coverageStart: meta.coverageStart,
      disclaimers: [
        "Missing details prevent a reliable alert check. This result is not proof of safety or authenticity.",
        ...baseDisclaimers,
      ],
      checkedInput,
    };
  }

  // RULE 2: Scanned GTIN present and check digit invalid
  if (gtin && barcodeCheck.status === "invalid_check_digit") {
    return {
      verdict: "NOT_FULLY_VERIFIABLE",
      reasons: ["BARCODE_INVALID"],
      ruleFired: {
        number: 2,
        label: "Barcode check digit invalid",
        detail: `GTIN "${gtin}" failed the GS1 mod-10 check digit test.`,
      },
      explanation: `The barcode number on this pack did not pass its built-in format check. Please re-scan or confirm the printed medicine details before relying on a result.`,
      nearMatches: [],
      missingFields: [],
      fieldMatches: { product: "none", manufacturer: "none", batch: "none" },
      packChecks: {
        expiry: expiryCheck.status,
        expiryNote: expiryCheck.note,
        barcode: barcodeCheck.status,
        barcodeNote: barcodeCheck.note,
      },
      datasetAsOf: meta.asOf,
      coverageStart: meta.coverageStart,
      disclaimers: [
        "An invalid barcode check digit can come from a misread scan or printing error. It does not by itself prove tampering.",
        ...baseDisclaimers,
      ],
      checkedInput,
    };
  }

  // Match against alert dataset
  const matches = findAlertMatches({ productName, manufacturer, batch }, alerts);

  // RULE 3: EXACT MATCH -> FLAGGED (ONLY path that can return FLAGGED)
  if (matches.exactMatch && matches.exactFieldMatches) {
    const rec = matches.exactMatch;
    return {
      verdict: "FLAGGED",
      reasons: ["EXACT_MATCH"],
      ruleFired: {
        number: 3,
        label: "Exact alert match",
        detail: `Product (${matches.exactFieldMatches.product}), manufacturer (${matches.exactFieldMatches.manufacturer}), and batch (exact) matched alert ${rec.id}.`,
      },
      explanation: `This exact batch (${rec.batch}) of ${rec.productName} by ${rec.manufacturer} matches alert ${rec.id} dated ${formatShortDate(rec.reportDate)}: "${rec.finding}". Do not use it until you speak with a pharmacist or doctor.`,
      matched: rec,
      nearMatches: [],
      missingFields: [],
      fieldMatches: matches.exactFieldMatches,
      packChecks: {
        expiry: expiryCheck.status,
        expiryNote: expiryCheck.note,
        barcode: barcodeCheck.status,
        barcodeNote: barcodeCheck.note,
      },
      datasetAsOf: meta.asOf,
      coverageStart: meta.coverageStart,
      disclaimers: [
        rec.fictional
          ? "DEMO DATA: This alert is fictional and exists for hackathon demonstration only."
          : "Verify this alert against the official source reference before filing a formal complaint.",
        ...baseDisclaimers,
      ],
      checkedInput,
    };
  }

  // RULE 4: Exact batch, only one of product/manufacturer matches -> PARTIAL_MATCH
  if (matches.partialMatches.length > 0) {
    const first = matches.partialMatches[0]!;
    return {
      verdict: "NOT_FULLY_VERIFIABLE",
      reasons: ["PARTIAL_MATCH"],
      ruleFired: {
        number: 4,
        label: "Partial match on exact batch",
        detail: `Batch "${batch}" matches ${first.record.id}, but only one of product name or manufacturer matched.`,
      },
      explanation: `Batch "${batch}" appears in our alert list for "${first.record.productName}" by "${first.record.manufacturer}", which only partly matches what you entered. Double-check the spelling on your pack before deciding.`,
      nearMatches: matches.partialMatches,
      missingFields: [],
      fieldMatches: matches.closestFieldMatches,
      packChecks: {
        expiry: expiryCheck.status,
        expiryNote: expiryCheck.note,
        barcode: barcodeCheck.status,
        barcodeNote: barcodeCheck.note,
      },
      datasetAsOf: meta.asOf,
      coverageStart: meta.coverageStart,
      disclaimers: [
        "A partial match is neither a confirmed alert nor proof of safety. Confirm details from the printed pack.",
        ...baseDisclaimers,
      ],
      checkedInput,
    };
  }

  // RULE 5: Same product + manufacturer, batch edit distance === 1 -> NEAR_BATCH_MATCH
  if (matches.nearBatchMatches.length > 0) {
    const first = matches.nearBatchMatches[0]!;
    return {
      verdict: "NOT_FULLY_VERIFIABLE",
      reasons: ["NEAR_BATCH_MATCH"],
      ruleFired: {
        number: 5,
        label: "Near-miss batch number (edit distance 1)",
        detail: first.why,
      },
      explanation: `Did you mean batch "${first.record.batch}"? Your batch "${batch}" is just 1 character away from an alerted batch for ${first.record.productName}. We never guess on a batch typo, so please re-read the pack carefully.`,
      nearMatches: matches.nearBatchMatches,
      missingFields: [],
      fieldMatches: {
        product: matches.closestFieldMatches.product,
        manufacturer: matches.closestFieldMatches.manufacturer,
        batch: "near",
      },
      packChecks: {
        expiry: expiryCheck.status,
        expiryNote: expiryCheck.note,
        barcode: barcodeCheck.status,
        barcodeNote: barcodeCheck.note,
      },
      datasetAsOf: meta.asOf,
      coverageStart: meta.coverageStart,
      disclaimers: [
        "Near-miss batches are flagged for human review so typos (like O vs 0 or I vs 1) never trigger a false all-clear.",
        ...baseDisclaimers,
      ],
      checkedInput,
    };
  }

  // RULE 6: Pack mfg/expiry predates coverageStart
  if (predatesCoverageStart(meta.coverageStart, expiry, mfgDate)) {
    return {
      verdict: "NOT_FULLY_VERIFIABLE",
      reasons: ["COVERAGE_GAP"],
      ruleFired: {
        number: 6,
        label: "Pack predates dataset coverage",
        detail: `The entered date falls before our alert dataset start date (${meta.coverageStart}).`,
      },
      explanation: `This pack appears to be older than our alert records (which start on ${formatShortDate(meta.coverageStart)}). We cannot check older alerts here.`,
      nearMatches: [],
      missingFields: [],
      fieldMatches: matches.closestFieldMatches,
      packChecks: {
        expiry: expiryCheck.status,
        expiryNote: expiryCheck.note,
        barcode: barcodeCheck.status,
        barcodeNote: barcodeCheck.note,
      },
      datasetAsOf: meta.asOf,
      coverageStart: meta.coverageStart,
      disclaimers: [
        "Alerts issued before our coverage start date are outside this dataset.",
        ...baseDisclaimers,
      ],
      checkedInput,
    };
  }

  // RULE 7: No alert found in dataset
  return {
    verdict: "NO_MATCH",
    reasons: ["NO_ALERT_IN_DATASET"],
    ruleFired: {
      number: 7,
      label: "No matching alert in dataset",
      detail: `Checked ${alerts.length} alert record(s) covering ${meta.coverageStart} to ${meta.asOf}. No exact, partial, or near-batch match found.`,
    },
    explanation: `No alert found in our dataset as of ${asOfDisplay}. This is not proof of safety or authenticity.`,
    nearMatches: [],
    missingFields: [],
    fieldMatches: matches.closestFieldMatches,
    packChecks: {
      expiry: expiryCheck.status,
      expiryNote: expiryCheck.note,
      barcode: barcodeCheck.status,
      barcodeNote: barcodeCheck.note,
    },
    datasetAsOf: meta.asOf,
    coverageStart: meta.coverageStart,
    disclaimers: [
      `No alert found in our dataset as of ${asOfDisplay}. This is not proof of safety or authenticity.`,
      ...baseDisclaimers,
    ],
    checkedInput,
  };
}
