import { describe, expect, it } from "vitest";
import { ALERTS, META } from "../lib/data";
import { checkExpiry, evaluatePack } from "../lib/engine";

const REF_DATE = new Date("2026-08-15T12:00:00Z");

describe("MedSafe deterministic verdict engine", () => {
  it("Demo pack 1: Painrelief 500 | HealthPlus | HP2501 -> FLAGGED", () => {
    const res = evaluatePack(
      {
        productName: "Painrelief 500",
        manufacturer: "HealthPlus",
        batch: "HP2501",
        expiry: "2027-06",
      },
      ALERTS,
      META,
      REF_DATE
    );
    expect(res.verdict).toBe("FLAGGED");
    expect(res.reasons).toEqual(["EXACT_MATCH"]);
    expect(res.ruleFired.number).toBe(3);
    expect(res.matched?.id).toBe("CV-DEMO-NSQ-001");
    expect(res.matched?.fictional).toBe(true);
    expect(res.datasetAsOf).toBe("2026-08-15");
    expect(res.fieldMatches).toEqual({
      product: "exact",
      manufacturer: "exact",
      batch: "exact",
    });
  });

  it("Demo pack 2: Vitaform D3 | LifeCare | LC2607 -> NO_MATCH (never claims safe)", () => {
    const res = evaluatePack(
      {
        productName: "Vitaform D3",
        manufacturer: "LifeCare",
        batch: "LC2607",
        expiry: "2027-10",
      },
      ALERTS,
      META,
      REF_DATE
    );
    expect(res.verdict).toBe("NO_MATCH");
    expect(res.reasons).toEqual(["NO_ALERT_IN_DATASET"]);
    expect(res.ruleFired.number).toBe(7);
    expect(res.explanation).toContain("No alert found in our dataset as of 15 Aug 2026");
    expect(res.explanation).toContain("not proof of safety or authenticity");
  });

  it("Demo pack 3: CardiSafe 5 | Medico | (blank batch) -> NOT_FULLY_VERIFIABLE", () => {
    const res = evaluatePack(
      {
        productName: "CardiSafe 5",
        manufacturer: "Medico",
        batch: "",
        expiry: "2027-04",
      },
      ALERTS,
      META,
      REF_DATE
    );
    expect(res.verdict).toBe("NOT_FULLY_VERIFIABLE");
    expect(res.reasons).toEqual(["MISSING_IDENTIFIERS"]);
    expect(res.ruleFired.number).toBe(1);
    expect(res.missingFields).toEqual(["batch"]);
  });

  it("normalizes manufacturer corporate suffix variants and batch casing/whitespace", () => {
    const res = evaluatePack(
      {
        productName: "  painrelief   500 ",
        manufacturer: "HealthPlus Pvt. Ltd.",
        batch: "  hp 2501 ",
      },
      ALERTS,
      META,
      REF_DATE
    );
    expect(res.verdict).toBe("FLAGGED");
    expect(res.matched?.id).toBe("CV-DEMO-NSQ-001");
  });

  it("matches product and manufacturer aliases cleanly", () => {
    const res = evaluatePack(
      {
        productName: "FebriCare Extra 650",
        manufacturer: "NovaMed Formulations Pvt. Ltd.",
        batch: "NM2519",
      },
      ALERTS,
      META,
      REF_DATE
    );
    expect(res.verdict).toBe("FLAGGED");
    expect(res.fieldMatches.product).toBe("alias");
    expect(res.fieldMatches.manufacturer).toBe("alias");
    expect(res.fieldMatches.batch).toBe("exact");
  });

  it("same batch, different manufacturer & product -> PARTIAL_MATCH (never FLAGGED)", () => {
    const res = evaluatePack(
      {
        productName: "Painrelief 500",
        manufacturer: "SomeOtherMaker",
        batch: "HP2501",
      },
      ALERTS,
      META,
      REF_DATE
    );
    expect(res.verdict).toBe("NOT_FULLY_VERIFIABLE");
    expect(res.reasons).toEqual(["PARTIAL_MATCH"]);
    expect(res.ruleFired.number).toBe(4);
    expect(res.nearMatches.length).toBeGreaterThan(0);
    expect(res.nearMatches[0]?.record.id).toBe("CV-DEMO-NSQ-001");
  });

  it("same batch, different product & same manufacturer -> PARTIAL_MATCH", () => {
    const res = evaluatePack(
      {
        productName: "UnknownTablet",
        manufacturer: "ZenCare Labs",
        batch: "HP2501",
      },
      ALERTS,
      META,
      REF_DATE
    );
    expect(res.verdict).toBe("NOT_FULLY_VERIFIABLE");
    expect(res.reasons).toEqual(["PARTIAL_MATCH"]);
    expect(res.nearMatches[0]?.record.id).toBe("CV-DEMO-NSQ-015");
  });

  it("batch off by 1 character -> NEAR_BATCH_MATCH (never FLAGGED)", () => {
    const res = evaluatePack(
      {
        productName: "Painrelief 500",
        manufacturer: "HealthPlus",
        batch: "HP2502",
      },
      ALERTS,
      META,
      REF_DATE
    );
    expect(res.verdict).toBe("NOT_FULLY_VERIFIABLE");
    expect(res.reasons).toEqual(["NEAR_BATCH_MATCH"]);
    expect(res.ruleFired.number).toBe(5);
    expect(res.explanation).toContain("HP2501");
    expect(res.fieldMatches.batch).toBe("near");
  });

  it("does NOT auto-convert O/0 or I/1 into FLAGGED — surfaces NEAR_BATCH_MATCH", () => {
    const oZero = evaluatePack(
      {
        productName: "ColdEase Plus",
        manufacturer: "Apex Bio",
        batch: "APO421", // letter O instead of digit 0
      },
      ALERTS,
      META,
      REF_DATE
    );
    expect(oZero.verdict).toBe("NOT_FULLY_VERIFIABLE");
    expect(oZero.reasons).toEqual(["NEAR_BATCH_MATCH"]);
    expect(oZero.nearMatches[0]?.why).toContain("easy to misread");

    const iOne = evaluatePack(
      {
        productName: "GlucoNorm 500",
        manufacturer: "CareLine",
        batch: "GLI082", // letter I instead of digit 1
      },
      ALERTS,
      META,
      REF_DATE
    );
    expect(iOne.verdict).toBe("NOT_FULLY_VERIFIABLE");
    expect(iOne.reasons).toEqual(["NEAR_BATCH_MATCH"]);
    expect(iOne.nearMatches[0]?.why).toContain("easy to misread");
  });

  it("invalid GTIN check digit -> BARCODE_INVALID (Rule 2)", () => {
    const res = evaluatePack(
      {
        productName: "Painrelief 500",
        manufacturer: "HealthPlus",
        batch: "HP2501",
        gtin: "08901234567893", // invalid check digit (correct check digit is 0)
      },
      ALERTS,
      META,
      REF_DATE
    );
    expect(res.verdict).toBe("NOT_FULLY_VERIFIABLE");
    expect(res.reasons).toEqual(["BARCODE_INVALID"]);
    expect(res.ruleFired.number).toBe(2);
    expect(res.packChecks.barcode).toBe("invalid_check_digit");
  });

  it("pre-coverage-window pack -> COVERAGE_GAP (Rule 6)", () => {
    const res = evaluatePack(
      {
        productName: "Vitaform D3",
        manufacturer: "LifeCare",
        batch: "LC2201",
        expiry: "2023-06",
      },
      ALERTS,
      META,
      REF_DATE
    );
    expect(res.verdict).toBe("NOT_FULLY_VERIFIABLE");
    expect(res.reasons).toEqual(["COVERAGE_GAP"]);
    expect(res.ruleFired.number).toBe(6);
  });

  it("expired and expiring-soon pack checks preserve underlying verdict", () => {
    const expired = checkExpiry("2026-07", REF_DATE);
    expect(expired.status).toBe("expired");

    const soon = checkExpiry("2026-09-15", REF_DATE);
    expect(soon.status).toBe("expiring_soon");

    const valid = checkExpiry("2027-12", REF_DATE);
    expect(valid.status).toBe("valid");

    const flaggedExpired = evaluatePack(
      {
        productName: "Painrelief 500",
        manufacturer: "HealthPlus",
        batch: "HP2501",
        expiry: "2026-01",
      },
      ALERTS,
      META,
      REF_DATE
    );
    expect(flaggedExpired.verdict).toBe("FLAGGED");
    expect(flaggedExpired.packChecks.expiry).toBe("expired");
  });

  it("safety property: FLAGGED is reachable ONLY when Rule 3 (exact match) holds", () => {
    const cases = [
      { productName: "Painrelief 500", manufacturer: "HealthPlus", batch: "HP2501" },
      { productName: "Painrelief 500", manufacturer: "HealthPlus", batch: "HP2502" },
      { productName: "Painrelief 500", manufacturer: "HealthPlus", batch: "" },
      { productName: "Painrelief 500", manufacturer: "Other", batch: "HP2501" },
      { productName: "Vitaform D3", manufacturer: "LifeCare", batch: "LC2607" },
      { productName: "ColdEase Plus", manufacturer: "Apex Bio", batch: "APO421" },
      { productName: "Painrelief 500", manufacturer: "HealthPlus", batch: "HP2501", gtin: "12345678" },
      { productName: "Painrelief 500", manufacturer: "HealthPlus", batch: "HP2501", expiry: "2023-01" },
      { productName: "", manufacturer: "", batch: "" },
    ];

    for (const c of cases) {
      const res = evaluatePack(c, ALERTS, META, REF_DATE);
      if (res.verdict === "FLAGGED") {
        expect(res.ruleFired.number).toBe(3);
        expect(res.reasons).toEqual(["EXACT_MATCH"]);
        expect(res.fieldMatches.batch).toBe("exact");
        expect(["exact", "alias"]).toContain(res.fieldMatches.product);
        expect(["exact", "alias"]).toContain(res.fieldMatches.manufacturer);
        expect(res.matched).toBeDefined();
      }
    }
  });
});
