// Pack checks: expiry date status, barcode structure, and dataset coverage check.
// ZERO React imports allowed.

import { gs1CheckDigitValid } from "./gs1";
import type { BarcodeStatus, ExpiryStatus } from "./types";

/**
 * Parse "YYYY-MM-DD" or "YYYY-MM" into a UTC Date.
 * For "YYYY-MM", uses the END of that month (last calendar day).
 */
export function parsePackDate(value?: string): Date | null {
  if (!value) return null;
  const trimmed = value.trim();
  const ym = trimmed.match(/^(\d{4})-(\d{2})$/);
  if (ym && ym[1] && ym[2]) {
    const year = Number(ym[1]);
    const month = Number(ym[2]);
    if (month < 1 || month > 12) return null;
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return new Date(Date.UTC(year, month - 1, lastDay, 23, 59, 59));
  }
  const ymd = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (ymd && ymd[1] && ymd[2] && ymd[3]) {
    const year = Number(ymd[1]);
    const month = Number(ymd[2]);
    const day = Number(ymd[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const d = new Date(Date.UTC(year, month - 1, day, 23, 59, 59));
    if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) {
      return null;
    }
    return d;
  }
  return null;
}

export function checkExpiry(
  expiry?: string,
  referenceDate: Date = new Date(),
  soonDays = 60
): { status: ExpiryStatus; note: string } {
  if (!expiry || !expiry.trim()) {
    return {
      status: "unknown",
      note: "No expiry date entered. Check the expiry printed on the strip or box.",
    };
  }
  const expDate = parsePackDate(expiry);
  if (!expDate) {
    return {
      status: "unknown",
      note: "Expiry date format was not recognised. Use YYYY-MM or YYYY-MM-DD.",
    };
  }

  const refUtc = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate()
  );
  const expUtc = Date.UTC(expDate.getUTCFullYear(), expDate.getUTCMonth(), expDate.getUTCDate());
  const diffDays = Math.floor((expUtc - refUtc) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      status: "expired",
      note: `Pack check: expired on ${expiry.trim()}. Do not use without pharmacist or doctor advice.`,
    };
  }
  if (diffDays <= soonDays) {
    return {
      status: "expiring_soon",
      note: `Pack check: expires in ${diffDays} day${diffDays === 1 ? "" : "s"} (${expiry.trim()}).`,
    };
  }
  return {
    status: "valid",
    note: `Expiry date (${expiry.trim()}) is in the future. This is a label fact, not a quality check.`,
  };
}

export function checkBarcode(
  gtin?: string,
  scanFormat?: "gs1" | "kv" | "unrecognised" | "manual"
): { status: BarcodeStatus; note: string } {
  const cleaned = (gtin ?? "").trim();
  if (!cleaned) {
    if (scanFormat === "unrecognised") {
      return {
        status: "unrecognised",
        note: "Scanned code was not a recognised GS1 barcode.",
      };
    }
    return {
      status: "not_scanned",
      note: "No barcode GTIN checked.",
    };
  }

  if (gs1CheckDigitValid(cleaned)) {
    return {
      status: "valid_structure",
      note: "Barcode structure is valid. This does not confirm the pack is genuine.",
    };
  }
  return {
    status: "invalid_check_digit",
    note: "Barcode check digit is invalid. Re-scan or enter details manually from the printed pack.",
  };
}

/**
 * Determine whether the pack's expiry or manufacturing date implies it predates
 * the alert dataset coverageStart window.
 */
export function predatesCoverageStart(
  coverageStart: string,
  expiry?: string,
  mfgDate?: string
): boolean {
  const start = parsePackDate(coverageStart);
  if (!start) return false;

  if (expiry) {
    const exp = parsePackDate(expiry);
    if (exp && exp.getTime() < start.getTime()) {
      return true;
    }
  }
  if (mfgDate) {
    const mfg = parsePackDate(mfgDate);
    if (mfg && mfg.getTime() < start.getTime()) {
      return true;
    }
  }
  return false;
}
