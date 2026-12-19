import { describe, expect, it } from "vitest";
import { ALTERNATIVES, INGREDIENTS } from "../lib/data";
import { findAlternativesForBrand, findSameSaltAlternatives } from "../lib/engine";

describe("Same-salt alternatives matcher", () => {
  it("enforces identical salt + strength + form and sorts by pricePerUnit ascending", () => {
    const options = findSameSaltAlternatives(
      { salt: "Paracetamol", strength: "500 mg", form: "tablet" },
      ALTERNATIVES
    );
    expect(options.length).toBe(3);
    expect(options[0]?.pricePerUnit).toBe(1.0);
    expect(options[1]?.pricePerUnit).toBe(1.4);
    expect(options[2]?.pricePerUnit).toBe(2.2);

    // Must NOT include Paracetamol 650 mg tablet (strength mismatch)
    expect(options.some((o) => o.strength === "650 mg")).toBe(false);
    // Must NOT include Paracetamol 500 mg syrup (form mismatch)
    expect(options.some((o) => o.form === "syrup")).toBe(false);
  });

  it("looks up alternatives from brand name catalog", () => {
    const { profile, options } = findAlternativesForBrand(
      "Painrelief 500",
      INGREDIENTS,
      ALTERNATIVES
    );
    expect(profile?.salt).toBe("Paracetamol");
    expect(options.length).toBe(3);
    expect(options.every((o) => o.fictional)).toBe(true);
  });

  it("returns empty array when any criterion is missing", () => {
    const options = findSameSaltAlternatives(
      { salt: "Paracetamol", strength: "", form: "tablet" },
      ALTERNATIVES
    );
    expect(options).toEqual([]);
  });
});
