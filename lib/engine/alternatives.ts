// Strict same-salt + same-strength + same-form alternatives matcher.
// ZERO React imports allowed.

import { normalizeProductName } from "./normalize";
import type { AlternativeRecord, IngredientEntry } from "./types";

function normKey(value?: string): string {
  return normalizeProductName(value).replace(/\s+/g, " ");
}

/**
 * Look up ingredient/salt profile for a medicine brand name using exact/alias matching.
 */
export function findIngredientProfile(
  productName: string,
  catalog: IngredientEntry[]
): IngredientEntry | undefined {
  const normInput = normKey(productName);
  if (!normInput) return undefined;
  for (const entry of catalog) {
    if (normKey(entry.brand) === normInput) return entry;
    if (entry.aliases?.some((a) => normKey(a) === normInput)) return entry;
  }
  return undefined;
}

/**
 * Return cheaper (and reference) alternatives where salt + strength + dosage form
 * are IDENTICAL. Sorted strictly by pricePerUnit ascending.
 */
export function findSameSaltAlternatives(
  criteria: { salt: string; strength: string; form: string },
  alternatives: AlternativeRecord[]
): AlternativeRecord[] {
  const targetSalt = normKey(criteria.salt);
  const targetStrength = normKey(criteria.strength);
  const targetForm = normKey(criteria.form);

  if (!targetSalt || !targetStrength || !targetForm) {
    return [];
  }

  return alternatives
    .filter(
      (alt) =>
        normKey(alt.salt) === targetSalt &&
        normKey(alt.strength) === targetStrength &&
        normKey(alt.form) === targetForm
    )
    .sort((a, b) => a.pricePerUnit - b.pricePerUnit);
}

/**
 * Helper: given a brand name, look up its salt/strength/form and return strict matches.
 */
export function findAlternativesForBrand(
  productName: string,
  ingredients: IngredientEntry[],
  alternatives: AlternativeRecord[]
): { profile?: IngredientEntry; options: AlternativeRecord[] } {
  const profile = findIngredientProfile(productName, ingredients);
  if (!profile || !profile.salt || !profile.strength || !profile.form) {
    return { profile, options: [] };
  }
  return {
    profile,
    options: findSameSaltAlternatives(
      { salt: profile.salt, strength: profile.strength, form: profile.form },
      alternatives
    ),
  };
}
