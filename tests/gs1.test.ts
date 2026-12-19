import { describe, expect, it } from "vitest";
import { gs1CheckDigitValid, parseGs1Date, parseScanPayload } from "../lib/engine";

// Valid GTIN-14: compute check digit for "0890123456789" -> sum = 130 -> check = 0
const VALID_GTIN_14 = "08901234567890";
const INVALID_GTIN_14 = "08901234567893";

describe("GS1 barcode & QR payload parser", () => {
  it("validates GTIN check digits (mod-10)", () => {
    expect(gs1CheckDigitValid("4006381333931")).toBe(true); // valid EAN-13
    expect(gs1CheckDigitValid(VALID_GTIN_14)).toBe(true);
    expect(gs1CheckDigitValid(INVALID_GTIN_14)).toBe(false);
    expect(gs1CheckDigitValid("12345")).toBe(false);
    expect(gs1CheckDigitValid("abcdefgh")).toBe(false);
  });

  it("parses GS1 expiry day 00 as end of month (including leap year Feb)", () => {
    expect(parseGs1Date("270800")).toBe("2027-08-31");
    expect(parseGs1Date("280200")).toBe("2028-02-29"); // leap year
    expect(parseGs1Date("270200")).toBe("2027-02-28");
    expect(parseGs1Date("270615")).toBe("2027-06-15");
    expect(parseGs1Date("271300")).toBeUndefined();
  });

  it("parses parenthesised GS1 element string", () => {
    const parsed = parseScanPayload(`(01)${VALID_GTIN_14}(17)270600(10)HP2501(21)SER99`);
    expect(parsed.status).toBe("gs1");
    expect(parsed.barcodeStatus).toBe("valid_structure");
    expect(parsed.gtin).toBe(VALID_GTIN_14);
    expect(parsed.expiry).toBe("2027-06-30");
    expect(parsed.batch).toBe("HP2501");
    expect(parsed.serial).toBe("SER99");
    expect(parsed.note).toContain("Barcode structure is valid");
    expect(parsed.note).toContain("does not confirm the pack is genuine");
  });

  it("parses raw FNC1 (\\x1d) delimited GS1 element string", () => {
    const parsed = parseScanPayload(`01${VALID_GTIN_14}1727080010HP2501\x1d21XYZ123`);
    expect(parsed.status).toBe("gs1");
    expect(parsed.barcodeStatus).toBe("valid_structure");
    expect(parsed.gtin).toBe(VALID_GTIN_14);
    expect(parsed.expiry).toBe("2027-08-31");
    expect(parsed.batch).toBe("HP2501");
    expect(parsed.serial).toBe("XYZ123");
  });

  it("flags invalid check digit inside GS1 payload", () => {
    const parsed = parseScanPayload(`(01)${INVALID_GTIN_14}(17)270600(10)HP2501`);
    expect(parsed.barcodeStatus).toBe("invalid_check_digit");
  });

  it("falls back to tolerant key/value parsing for proprietary pharma QRs", () => {
    const parsed = parseScanPayload(
      "NAME:Painrelief 500;MFG:HealthPlus;BATCH:HP2501;EXP:2027-06"
    );
    expect(parsed.status).toBe("kv");
    expect(parsed.productName).toBe("Painrelief 500");
    expect(parsed.manufacturer).toBe("HealthPlus");
    expect(parsed.batch).toBe("HP2501");
    expect(parsed.expiry).toBe("2027-06");
  });

  it("never throws on URL or arbitrary garbage payloads", () => {
    const url = parseScanPayload("https://example.org/pack?id=999");
    expect(url.status).toBe("unrecognised");
    expect(url.barcodeStatus).toBe("unrecognised");

    const empty = parseScanPayload("   ");
    expect(empty.status).toBe("unrecognised");
  });
});
