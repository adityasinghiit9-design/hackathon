// Pure TypeScript cabinet flag engine (zero React, zero Dexie imports — unit-testable).

import { evaluatePack } from "../engine/verdict";
import { findIngredientProfile } from "../engine/alternatives";
import { parsePackDate } from "../engine/validate";
import { normalizeProductName } from "../engine/normalize";
import type {
  AlertRecord,
  DatasetMeta,
  IngredientEntry,
  VerdictResult,
} from "../engine/types";

export interface CabinetMember {
  id?: number;
  name: string;
  allergies: string[];
  notes?: string;
}

export interface CabinetItem {
  id?: number;
  name: string;
  manufacturer?: string;
  ingredients: string[]; // active ingredients
  strength?: string;
  batch?: string;
  expiry?: string; // "YYYY-MM" or "YYYY-MM-DD"
  memberId?: number;
  notes?: string;
  addedAt: string; // ISO string
}

export type CabinetExpiryBucket =
  | "expired"
  | "expiring_30"
  | "expiring_90"
  | "ok"
  | "unknown";

export interface CabinetFlag {
  kind: "alert_flagged" | "allergy" | "duplicate_ingredient" | "expiry";
  severity: "critical" | "warning" | "info";
  title: string;
  message: string;
  relatedItemIds?: number[];
}

export interface EvaluatedCabinetItem {
  item: CabinetItem;
  member?: CabinetMember;
  resolvedIngredients: string[];
  expiryBucket: CabinetExpiryBucket;
  daysToExpiry: number | null;
  verdictResult: VerdictResult;
  flags: CabinetFlag[];
  isPinnedAlert: boolean;
}

export function resolveItemIngredients(
  item: CabinetItem,
  catalog: IngredientEntry[]
): string[] {
  const fromItem = item.ingredients.map((i) => i.trim()).filter(Boolean);
  if (fromItem.length > 0) return Array.from(new Set(fromItem));
  const profile = findIngredientProfile(item.name, catalog);
  if (profile) return Array.from(new Set(profile.ingredients));
  return [];
}

export function getCabinetExpiryBucket(
  expiry?: string,
  referenceDate: Date = new Date()
): { bucket: CabinetExpiryBucket; days: number | null } {
  if (!expiry || !expiry.trim()) return { bucket: "unknown", days: null };
  const expDate = parsePackDate(expiry);
  if (!expDate) return { bucket: "unknown", days: null };

  const refUtc = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate()
  );
  const expUtc = Date.UTC(
    expDate.getUTCFullYear(),
    expDate.getUTCMonth(),
    expDate.getUTCDate()
  );
  const days = Math.floor((expUtc - refUtc) / (1000 * 60 * 60 * 24));

  if (days < 0) return { bucket: "expired", days };
  if (days <= 30) return { bucket: "expiring_30", days };
  if (days <= 90) return { bucket: "expiring_90", days };
  return { bucket: "ok", days };
}

/**
 * Evaluate every item in the household cabinet for:
 *  - Alert re-check (FLAGGED pinned to top!)
 *  - Allergy cautions against member's listed allergies
 *  - Duplicate active ingredients across 2+ items (same member or unassigned/household)
 *  - Expiry buckets (expired, <= 30 days, <= 90 days)
 */
export function evaluateCabinet(
  items: CabinetItem[],
  members: CabinetMember[],
  alerts: AlertRecord[],
  meta: DatasetMeta,
  ingredientCatalog: IngredientEntry[],
  referenceDate: Date = new Date()
): EvaluatedCabinetItem[] {
  const memberById = new Map<number, CabinetMember>();
  for (const m of members) {
    if (m.id !== undefined) memberById.set(m.id, m);
  }

  // First pass: resolve ingredients, expiry, and alert re-check
  const preliminary = items.map((item) => {
    const member = item.memberId !== undefined ? memberById.get(item.memberId) : undefined;
    const resolvedIngredients = resolveItemIngredients(item, ingredientCatalog);
    const { bucket, days } = getCabinetExpiryBucket(item.expiry, referenceDate);
    const verdictResult = evaluatePack(
      {
        productName: item.name,
        manufacturer: item.manufacturer,
        batch: item.batch,
        expiry: item.expiry,
      },
      alerts,
      meta,
      referenceDate
    );
    return {
      item,
      member,
      resolvedIngredients,
      expiryBucket: bucket,
      daysToExpiry: days,
      verdictResult,
    };
  });

  // Index normalized ingredient -> list of preliminary items sharing it
  const byIngredient = new Map<string, { displayName: string; items: typeof preliminary }>();
  for (const entry of preliminary) {
    for (const ing of entry.resolvedIngredients) {
      const key = normalizeProductName(ing);
      if (!key) continue;
      const existing = byIngredient.get(key);
      if (existing) {
        existing.items.push(entry);
      } else {
        byIngredient.set(key, { displayName: ing, items: [entry] });
      }
    }
  }

  const results: EvaluatedCabinetItem[] = preliminary.map((entry) => {
    const flags: CabinetFlag[] = [];

    // 1. Alert re-check
    const isPinnedAlert = entry.verdictResult.verdict === "FLAGGED";
    if (isPinnedAlert && entry.verdictResult.matched) {
      flags.push({
        kind: "alert_flagged",
        severity: "critical",
        title: `FLAGGED alert match (${entry.verdictResult.matched.id})`,
        message: `Matches batch ${entry.verdictResult.matched.batch}: ${entry.verdictResult.matched.finding}`,
      });
    }

    // 2. Allergy caution (check assigned member; if unassigned, check all members)
    const membersToCheck = entry.member ? [entry.member] : members;
    for (const m of membersToCheck) {
      for (const allergy of m.allergies) {
        const normAllergy = normalizeProductName(allergy);
        if (!normAllergy) continue;
        const matchedIng = entry.resolvedIngredients.find((ing) => {
          const normIng = normalizeProductName(ing);
          return (
            normIng === normAllergy ||
            normIng.includes(normAllergy) ||
            normAllergy.includes(normIng)
          );
        });
        if (matchedIng) {
          flags.push({
            kind: "allergy",
            severity: "critical",
            title: `Allergy caution: ${m.name}`,
            message: `Contains ${matchedIng}, which ${m.name} listed as an allergy. Ask a pharmacist.`,
          });
        }
      }
    }

    // 3. Duplicate active ingredient (2+ items in cabinet share same ingredient)
    for (const ing of entry.resolvedIngredients) {
      const key = normalizeProductName(ing);
      const group = byIngredient.get(key);
      if (group && group.items.length >= 2) {
        const others = group.items
          .filter((o) => o.item !== entry.item)
          .map((o) => o.item.name);
        const otherLabel = Array.from(new Set(others)).join(", ");
        flags.push({
          kind: "duplicate_ingredient",
          severity: "warning",
          title: `Duplicate ingredient: ${group.displayName}`,
          message: `Both contain ${group.displayName} (also in ${otherLabel}). Check total intake with your pharmacist or doctor.`,
          relatedItemIds: group.items
            .map((o) => o.item.id)
            .filter((id): id is number => id !== undefined),
        });
      }
    }

    // 4. Expiry thresholds
    if (entry.expiryBucket === "expired") {
      flags.push({
        kind: "expiry",
        severity: "critical",
        title: "Expired",
        message: `Pack check: expired (${entry.item.expiry}). Keep aside and ask a pharmacist how to dispose of it.`,
      });
    } else if (entry.expiryBucket === "expiring_30") {
      flags.push({
        kind: "expiry",
        severity: "warning",
        title: "Expiring within 30 days",
        message: `Expires in ${entry.daysToExpiry} day${entry.daysToExpiry === 1 ? "" : "s"} (${entry.item.expiry}).`,
      });
    } else if (entry.expiryBucket === "expiring_90") {
      flags.push({
        kind: "expiry",
        severity: "info",
        title: "Expiring within 90 days",
        message: `Expires in ${entry.daysToExpiry} days (${entry.item.expiry}).`,
      });
    }

    return {
      ...entry,
      flags,
      isPinnedAlert,
    };
  });

  // Sort: FLAGGED alerts pinned to top, then critical flags, then warnings, then alphabetical
  return results.sort((a, b) => {
    if (a.isPinnedAlert !== b.isPinnedAlert) return a.isPinnedAlert ? -1 : 1;
    const aCrit = a.flags.filter((f) => f.severity === "critical").length;
    const bCrit = b.flags.filter((f) => f.severity === "critical").length;
    if (aCrit !== bCrit) return bCrit - aCrit;
    const aWarn = a.flags.filter((f) => f.severity === "warning").length;
    const bWarn = b.flags.filter((f) => f.severity === "warning").length;
    if (aWarn !== bWarn) return bWarn - aWarn;
    return a.item.name.localeCompare(b.item.name);
  });
}
