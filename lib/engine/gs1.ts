// GS1 barcode check-digit validation and tolerant QR/DataMatrix payload parser.
// ZERO React imports allowed.

import type { ParsedScan } from "./types";

const GS = "\x1d"; // ASCII Group Separator (FNC1)

/**
 * Validate a GTIN-8, GTIN-12, GTIN-13, or GTIN-14 check digit using GS1 mod-10.
 */
export function gs1CheckDigitValid(code: string): boolean {
  const cleaned = code.trim();
  if (!/^\d{8}$|^\d{12,14}$/.test(cleaned)) return false;
  const digits = cleaned.split("").map(Number);
  const check = digits.pop();
  if (check === undefined) return false;
  let sum = 0;
  digits.reverse().forEach((d, i) => {
    sum += d * (i % 2 === 0 ? 3 : 1);
  });
  return (10 - (sum % 10)) % 10 === check;
}

/**
 * Convert GS1 YYMMDD date into ISO YYYY-MM-DD.
 * Per GS1 spec, day "00" means the last day of that month.
 */
export function parseGs1Date(yymmdd: string): string | undefined {
  if (!/^\d{6}$/.test(yymmdd)) return undefined;
  const yy = Number(yymmdd.slice(0, 2));
  const mm = Number(yymmdd.slice(2, 4));
  const dd = Number(yymmdd.slice(4, 6));
  if (mm < 1 || mm > 12) return undefined;

  // GS1 century rule: 00-49 -> 2000-2049, 50-99 -> 1950-1999
  const year = yy <= 49 ? 2000 + yy : 1900 + yy;
  const lastDay = new Date(Date.UTC(year, mm, 0)).getUTCDate();
  const day = dd === 0 ? lastDay : dd;
  if (day < 1 || day > lastDay) return undefined;

  const mmStr = String(mm).padStart(2, "0");
  const ddStr = String(day).padStart(2, "0");
  return `${year}-${mmStr}-${ddStr}`;
}

/**
 * Parse parenthesised GS1 element strings like "(01)08901234567893(17)270800(10)HP2501(21)ABC123".
 */
function parseParenthesisedGs1(input: string): Record<string, string> | null {
  const regex = /\((\d{2,4})\)([^()]*)/g;
  const map: Record<string, string> = {};
  let found = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(input)) !== null) {
    const ai = match[1];
    const value = match[2]?.trim() ?? "";
    if (ai && value) {
      map[ai] = value;
      found += 1;
    }
  }
  return found > 0 && ("01" in map || "10" in map || "17" in map) ? map : null;
}

/**
 * Parse raw FNC1 / unparenthesised GS1 element strings.
 * Supports fixed-length AIs: 01 (14), 11 (6), 17 (6) and variable-length AIs: 10 (max 20), 21 (max 20).
 */
function parseRawGs1(input: string): Record<string, string> | null {
  // Strip optional GS1 symbology identifier prefix (e.g. ]d2, ]Q3, ]C1)
  const stripped = input.replace(/^\][a-zA-Z]\d/, "").replace(/^[\x1d]+/, "");
  if (!/^(01|10|11|17|21)/.test(stripped)) return null;

  const map: Record<string, string> = {};
  let idx = 0;
  let safety = 0;

  while (idx < stripped.length && safety < 20) {
    safety += 1;
    if (stripped[idx] === GS) {
      idx += 1;
      continue;
    }
    const ai = stripped.slice(idx, idx + 2);
    if (ai === "01") {
      if (idx + 16 > stripped.length) break;
      const val = stripped.slice(idx + 2, idx + 16);
      if (!/^\d{14}$/.test(val)) return null;
      map["01"] = val;
      idx += 16;
    } else if (ai === "17" || ai === "11") {
      if (idx + 8 > stripped.length) break;
      const val = stripped.slice(idx + 2, idx + 8);
      if (!/^\d{6}$/.test(val)) break;
      map[ai] = val;
      idx += 8;
    } else if (ai === "10" || ai === "21") {
      idx += 2;
      const gsIdx = stripped.indexOf(GS, idx);
      const end = gsIdx === -1 ? Math.min(stripped.length, idx + 20) : Math.min(gsIdx, idx + 20);
      const val = stripped.slice(idx, end).trim();
      if (val) map[ai] = val;
      idx = gsIdx === -1 ? end : gsIdx + 1;
    } else {
      break;
    }
  }

  return "01" in map || "10" in map || "17" in map ? map : null;
}

/**
 * Tolerant key/value fallback parser for non-GS1 Indian pharma QR payloads.
 * Example: "NAME:Painrelief 500;MFG:HealthPlus;BATCH:HP2501;EXP:2027-06"
 */
function parseKeyValuePayload(input: string): Partial<ParsedScan> | null {
  const parts = input.split(/[;\n|,&]+/).map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return null;

  const result: Partial<ParsedScan> = {};
  let hits = 0;

  for (const part of parts) {
    const kv = part.match(/^([a-zA-Z0-9_\s-]+)[:=](.+)$/);
    if (!kv || !kv[1] || !kv[2]) continue;
    const key = kv[1].trim().toLowerCase().replace(/[\s_-]+/g, "");
    const val = kv[2].trim();
    if (!val) continue;

    if (["batch", "lot", "bno", "batchno", "lotno"].includes(key)) {
      result.batch = val;
      hits += 1;
    } else if (["exp", "expiry", "expirydate", "ed"].includes(key)) {
      result.expiry = val;
      hits += 1;
    } else if (["mfg", "manufacturer", "maker", "mkt", "company"].includes(key)) {
      result.manufacturer = val;
      hits += 1;
    } else if (["name", "product", "productname", "medicine", "drug", "brand"].includes(key)) {
      result.productName = val;
      hits += 1;
    } else if (["gtin", "ean", "barcode", "code"].includes(key)) {
      result.gtin = val;
      hits += 1;
    } else if (["mfgdate", "dom", "productiondate"].includes(key)) {
      result.mfgDate = val;
      hits += 1;
    }
  }

  return hits > 0 ? result : null;
}

/**
 * Safely parse any decoded barcode, DataMatrix, or QR payload.
 * Never throws on weird or proprietary payloads.
 */
export function parseScanPayload(rawInput: string): ParsedScan {
  const raw = (rawInput ?? "").trim();
  if (!raw) {
    return {
      status: "unrecognised",
      barcodeStatus: "unrecognised",
      raw: "",
      note: "Scan was empty. Please enter pack details manually.",
    };
  }

  // Case 1: Plain numeric GTIN-8/12/13/14 barcode
  if (/^\d{8}$|^\d{12,14}$/.test(raw)) {
    const valid = gs1CheckDigitValid(raw);
    return {
      status: "gs1",
      barcodeStatus: valid ? "valid_structure" : "invalid_check_digit",
      gtin: raw,
      raw,
      note: valid
        ? "Barcode structure is valid. This does not confirm the pack is genuine. Enter product, manufacturer, and batch from the pack."
        : "Barcode check digit failed. Double-check the scanned number or enter details manually.",
    };
  }

  // Case 2: GS1 parenthesised or FNC1 element string
  const gs1Map = parseParenthesisedGs1(raw) ?? parseRawGs1(raw);
  if (gs1Map) {
    const gtin = gs1Map["01"];
    let barcodeStatus: ParsedScan["barcodeStatus"] = "unrecognised";
    if (gtin) {
      barcodeStatus = gs1CheckDigitValid(gtin) ? "valid_structure" : "invalid_check_digit";
    }
    const expiry = gs1Map["17"] ? parseGs1Date(gs1Map["17"]) : undefined;
    const mfgDate = gs1Map["11"] ? parseGs1Date(gs1Map["11"]) : undefined;
    const batch = gs1Map["10"]?.slice(0, 20);
    const serial = gs1Map["21"]?.slice(0, 20);

    return {
      status: "gs1",
      barcodeStatus,
      gtin,
      batch,
      expiry,
      mfgDate,
      serial,
      raw,
      note:
        barcodeStatus === "invalid_check_digit"
          ? "GS1 barcode check digit is invalid. Check the code carefully and verify the printed pack."
          : barcodeStatus === "valid_structure"
          ? "Barcode structure is valid. This does not confirm the pack is genuine. Review extracted fields below before checking."
          : "GS1 fields extracted. Confirm them against the printed pack.",
    };
  }

  // Case 3: Key/value payload (common proprietary pharma QR format)
  const kv = parseKeyValuePayload(raw);
  if (kv) {
    let barcodeStatus: ParsedScan["barcodeStatus"] = "unrecognised";
    if (kv.gtin) {
      barcodeStatus = gs1CheckDigitValid(kv.gtin) ? "valid_structure" : "invalid_check_digit";
    }
    return {
      status: "kv",
      barcodeStatus,
      ...kv,
      raw,
      note: "Fields read from QR text. Review and confirm against the printed pack before checking.",
    };
  }

  // Case 4: Unrecognised format (e.g. URL or proprietary string)
  return {
    status: "unrecognised",
    barcodeStatus: "unrecognised",
    raw,
    note: "This QR format is not standard GS1. Nothing was sent online. Please enter the pack details manually below.",
  };
}
