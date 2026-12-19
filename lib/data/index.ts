import { z } from "zod";
import alertsRaw from "./alerts.json";
import alternativesRaw from "./alternatives.json";
import ingredientsRaw from "./ingredients.json";
import metaRaw from "./meta.json";
import glossaryRaw from "./glossary.json";
import type {
  AlertRecord,
  AlternativeRecord,
  DatasetMeta,
  GlossaryEntry,
  IngredientEntry,
} from "../engine/types";

export const alertRecordSchema = z.object({
  id: z.string().min(1),
  productName: z.string().min(1),
  strength: z.string().optional(),
  aliases: z.array(z.string()).optional(),
  manufacturer: z.string().min(1),
  manufacturerAliases: z.array(z.string()).optional(),
  batch: z.string().min(1),
  finding: z.string().min(1),
  category: z.enum(["NSQ", "SPURIOUS", "ADULTERATED", "MISBRANDED"]),
  reportDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reference: z.string().min(1),
  sourceUrl: z.string().url().optional(),
  fictional: z.boolean(),
});

export const datasetMetaSchema = z.object({
  asOf: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  coverageStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sources: z.array(
    z.object({
      name: z.string().min(1),
      url: z.string().url().optional(),
      isDemo: z.boolean().optional(),
    })
  ),
  note: z.string().min(1),
});

export const ALERTS: AlertRecord[] = z.array(alertRecordSchema).parse(alertsRaw);
export const META: DatasetMeta = datasetMetaSchema.parse(metaRaw);
export const ALTERNATIVES: AlternativeRecord[] = alternativesRaw as AlternativeRecord[];
export const INGREDIENTS: IngredientEntry[] = ingredientsRaw as IngredientEntry[];
export const GLOSSARY: GlossaryEntry[] = glossaryRaw as GlossaryEntry[];

export const DEMO_PACKS = [
  {
    id: "demo-flagged",
    label: "Painrelief 500",
    sublabel: "Batch HP2501 · Demo FLAGGED",
    expected: "FLAGGED" as const,
    input: {
      productName: "Painrelief 500",
      manufacturer: "HealthPlus",
      batch: "HP2501",
      expiry: "2027-06",
    },
  },
  {
    id: "demo-nomatch",
    label: "Vitaform D3",
    sublabel: "Batch LC2607 · Demo NO MATCH",
    expected: "NO_MATCH" as const,
    input: {
      productName: "Vitaform D3",
      manufacturer: "LifeCare",
      batch: "LC2607",
      expiry: "2027-10",
    },
  },
  {
    id: "demo-nfv",
    label: "CardiSafe 5",
    sublabel: "Blank batch · Demo VERIFY",
    expected: "NOT_FULLY_VERIFIABLE" as const,
    input: {
      productName: "CardiSafe 5",
      manufacturer: "Medico",
      batch: "",
      expiry: "2027-04",
    },
  },
  {
    id: "demo-nearmiss",
    label: "Painrelief 500 (typo)",
    sublabel: "Batch HP2502 · 1-char off",
    expected: "NOT_FULLY_VERIFIABLE" as const,
    input: {
      productName: "Painrelief 500",
      manufacturer: "HealthPlus",
      batch: "HP2502",
      expiry: "2027-06",
    },
  },
];

export const PRODUCT_SUGGESTIONS: string[] = Array.from(
  new Set([
    ...ALERTS.map((a) => a.productName),
    ...INGREDIENTS.map((i) => i.brand),
    "Vitaform D3",
  ])
).sort();

export const MANUFACTURER_SUGGESTIONS: string[] = Array.from(
  new Set([...ALERTS.map((a) => a.manufacturer), "LifeCare", "CivicCare Labs"])
).sort();
