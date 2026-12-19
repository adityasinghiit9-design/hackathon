import { describe, expect, it } from "vitest";
import { ALERTS, INGREDIENTS, META } from "../lib/data";
import { evaluateCabinet, type CabinetItem, type CabinetMember } from "../lib/cabinet/flags";

const REF_DATE = new Date("2026-08-15T12:00:00Z");

describe("Family medicine cabinet flags", () => {
  it("flags duplicate active ingredients, allergy cautions, expiry thresholds, and pins FLAGGED alerts", () => {
    const members: CabinetMember[] = [
      { id: 1, name: "Asha", allergies: ["Penicillin"] },
    ];

    const items: CabinetItem[] = [
      {
        id: 1,
        name: "Vitaform D3",
        manufacturer: "LifeCare",
        ingredients: [],
        batch: "LC2607",
        expiry: "2026-09-05", // within 30 days
        addedAt: "2026-08-01",
      },
      {
        id: 2,
        name: "ColdEase Plus", // contains Paracetamol from catalog!
        manufacturer: "Apex Bio",
        ingredients: [],
        batch: "AP9999",
        expiry: "2026-10-30", // within 90 days
        addedAt: "2026-08-01",
      },
      {
        id: 3,
        name: "AmoxiSafe 500", // contains Penicillin -> allergy caution for Asha!
        manufacturer: "BioShield",
        ingredients: [],
        batch: "BS1000",
        expiry: "2026-07-01", // expired!
        memberId: 1,
        addedAt: "2026-08-01",
      },
      {
        id: 4,
        name: "Painrelief 500", // FLAGGED + duplicate Paracetamol with ColdEase Plus!
        manufacturer: "HealthPlus",
        ingredients: [],
        batch: "HP2501",
        expiry: "2027-06",
        addedAt: "2026-08-01",
      },
    ];

    const evaluated = evaluateCabinet(items, members, ALERTS, META, INGREDIENTS, REF_DATE);

    // FLAGGED item MUST be pinned first
    expect(evaluated[0]?.item.name).toBe("Painrelief 500");
    expect(evaluated[0]?.isPinnedAlert).toBe(true);
    expect(evaluated[0]?.flags.some((f) => f.kind === "alert_flagged")).toBe(true);
    expect(evaluated[0]?.flags.some((f) => f.kind === "duplicate_ingredient")).toBe(true);

    const coldEase = evaluated.find((e) => e.item.name === "ColdEase Plus")!;
    expect(coldEase.flags.some((f) => f.kind === "duplicate_ingredient")).toBe(true);
    expect(coldEase.expiryBucket).toBe("expiring_90");

    const amoxi = evaluated.find((e) => e.item.name === "AmoxiSafe 500")!;
    expect(amoxi.flags.some((f) => f.kind === "allergy")).toBe(true);
    expect(amoxi.expiryBucket).toBe("expired");

    const vita = evaluated.find((e) => e.item.name === "Vitaform D3")!;
    expect(vita.expiryBucket).toBe("expiring_30");
  });
});
