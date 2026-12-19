// Pure TypeScript data contracts for the MedSafe deterministic verdict engine.
// ZERO React imports allowed anywhere in /lib/engine.

export type Verdict = "FLAGGED" | "NO_MATCH" | "NOT_FULLY_VERIFIABLE";

export type AlertCategory = "NSQ" | "SPURIOUS" | "ADULTERATED" | "MISBRANDED";

export type ReasonCode =
  | "EXACT_MATCH"
  | "MISSING_IDENTIFIERS"
  | "PARTIAL_MATCH"
  | "NEAR_BATCH_MATCH"
  | "BARCODE_INVALID"
  | "COVERAGE_GAP"
  | "NO_ALERT_IN_DATASET";

export type ExpiryStatus = "valid" | "expiring_soon" | "expired" | "unknown";

export type BarcodeStatus =
  | "valid_structure"
  | "invalid_check_digit"
  | "unrecognised"
  | "not_scanned";

export type FieldMatchStatus = "exact" | "alias" | "near" | "none" | "missing";

export interface PackInput {
  productName?: string;
  manufacturer?: string;
  batch?: string;
  expiry?: string; // ISO date "YYYY-MM-DD" or "YYYY-MM"
  mfgDate?: string; // Optional ISO date "YYYY-MM-DD" or "YYYY-MM"
  gtin?: string;
  rawScan?: string; // original decoded string, kept locally only
  scanFormat?: "gs1" | "kv" | "unrecognised" | "manual";
}

export interface AlertRecord {
  id: string;
  productName: string;
  strength?: string;
  aliases?: string[];
  manufacturer: string;
  manufacturerAliases?: string[];
  batch: string;
  finding: string;
  category: AlertCategory;
  reportDate: string; // ISO date "YYYY-MM-DD"
  reference: string;
  sourceUrl?: string;
  fictional: boolean; // TRUE for all demo rows; UI shows a "Demo data" chip
}

export interface DatasetMeta {
  asOf: string; // e.g. "2026-08-15"
  coverageStart: string; // earliest report date covered
  sources: { name: string; url?: string; isDemo?: boolean }[];
  note: string;
}

export interface NearMatch {
  record: AlertRecord;
  why: string;
  matchType: "partial_exact_batch" | "near_batch";
}

export interface RuleFired {
  number: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  label: string;
  detail: string;
}

export interface VerdictResult {
  verdict: Verdict;
  reasons: ReasonCode[];
  ruleFired: RuleFired;
  explanation: string; // plain-language templated string (NOT LLM-generated)
  matched?: AlertRecord;
  nearMatches: NearMatch[];
  missingFields: ("productName" | "manufacturer" | "batch")[];
  fieldMatches: Record<"product" | "manufacturer" | "batch", FieldMatchStatus>;
  packChecks: {
    expiry: ExpiryStatus;
    expiryNote: string;
    barcode: BarcodeStatus;
    barcodeNote: string;
  };
  datasetAsOf: string;
  coverageStart: string;
  disclaimers: string[];
  checkedInput: {
    productName: string;
    manufacturer: string;
    batch: string;
    expiry?: string;
    mfgDate?: string;
    gtin?: string;
  };
}

export interface ParsedScan {
  status: "gs1" | "kv" | "unrecognised";
  barcodeStatus: BarcodeStatus;
  gtin?: string;
  batch?: string;
  expiry?: string; // "YYYY-MM-DD"
  mfgDate?: string; // "YYYY-MM-DD"
  serial?: string;
  productName?: string;
  manufacturer?: string;
  raw: string;
  note: string;
}

export interface AlternativeRecord {
  id: string;
  salt: string;
  strength: string;
  form: string; // e.g. "tablet", "capsule", "syrup"
  brand: string;
  manufacturer: string;
  price: number; // INR
  packSize: number; // units per pack
  unitLabel: string; // e.g. "tablet", "capsule", "bottle"
  pricePerUnit: number;
  priceSource: { name: string; url?: string };
  priceAsOf: string; // ISO date
  fictional: boolean;
}

export interface IngredientEntry {
  brand: string;
  aliases?: string[];
  ingredients: string[];
  strength?: string;
  form?: string;
  salt?: string;
}

export interface GlossaryEntry {
  id: string;
  term: string;
  aliases?: string[];
  definition: string;
  sourceLabel: string;
}
