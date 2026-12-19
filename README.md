# MedSafe — Medicine Batch Alert & Household Safety Checker

> **Challenge CV-P03-019 · Protocol 03 Hostile Takeover**
>
> *"Most apps tell you a medicine is safe. We refuse to. We tell you precisely what official alert matches your pack, show the evidence, and are honest about what we cannot know."*

## The Problem

When a patient or family checks a medicine strip at home, most tools either guess using an LLM or display a misleading green checkmark claiming the pack is "safe" or "genuine." Missing batch numbers, OCR/typo errors (`O` vs `0`, `I` vs `1`), invalid barcode check digits, and dated alert lists can all produce dangerous false all-clears.

**MedSafe** is a browser-first, offline-capable prototype that runs a **pure, deterministic TypeScript verdict engine** over a bundled, dated alert dataset — with zero photo uploads and zero AI involvement in safety verdicts.

---

## Architecture

```
Browser (on-device only — ZERO scan data uploaded)
├── /app
│   ├── page.tsx            Landing + 3-verdict overview + primary CTA
│   ├── check/page.tsx      Demo chips + ZXing/jsQR scanner + PackForm -> VerdictCard + EvidenceTrace
│   ├── slip/[id]/page.tsx  A4 printable evidence slip (@media print) + editable complaint draft
│   ├── cabinet/page.tsx    Dexie (IndexedDB) family cabinet + alert re-check + export/import
│   ├── about-data/page.tsx Coverage, sources, fictional labels, decision table, grounded glossary
│   └── manifest.ts         PWA manifest (+ /public/sw.js dataset caching)
│
├── /lib/engine             PURE TypeScript (ZERO React imports, ZERO LLM calls)
│   ├── types.ts            Strict data contracts
│   ├── normalize.ts        Product/mfg/batch normalization, suffix stripping, Levenshtein
│   ├── gs1.ts              GTIN mod-10 check digit + FNC1 & parenthesised GS1 parser + KV fallback
│   ├── validate.ts         Expiry checks (YYYY-MM end-of-month) + coverage gap check
│   ├── match.ts            Exact, alias, partial (exact batch), and near-batch (dist = 1) matchers
│   ├── verdict.ts          7-rule top-to-bottom deterministic verdict decision table
│   └── alternatives.ts     Strict salt + strength + dosage form filter sorted by price/unit
│
├── /lib/cabinet
│   ├── flags.ts            Pure TS duplicate-ingredient, allergy, expiry, & pinned-alert flags
│   └── db.ts               Local-only Dexie (IndexedDB) schema + JSON backup export/import
│
└── /lib/data               Zod-validated bundled datasets (100% fictional demo data)
    ├── meta.json           asOf: 2026-08-15, coverageStart: 2024-01-01
    ├── alerts.json         15 fictional NSQ/spurious/adulterated/misbranded alert rows
    ├── alternatives.json   Demo same-salt price comparisons (incl. strength/form traps)
    ├── ingredients.json    Brand -> active ingredient mapping
    └── glossary.json       Grounded regulatory glossary
```

---

## Deterministic Verdict Decision Table (`lib/engine/verdict.ts`)

Evaluated top-to-bottom; first matching rule wins. **No LLM ever decides, upgrades, or downgrades a verdict.**

| Rule | Condition | Verdict | Reason Code |
|---|---|---|---|
| 1 | Product, manufacturer, or batch missing | `NOT_FULLY_VERIFIABLE` | `MISSING_IDENTIFIERS` |
| 2 | Scanned GTIN present and mod-10 check digit invalid | `NOT_FULLY_VERIFIABLE` | `BARCODE_INVALID` |
| 3 | Exact/alias product AND exact/alias/token-set manufacturer AND exact batch | **`FLAGGED`** | `EXACT_MATCH` |
| 4 | Exact batch, only one of product or manufacturer matches | `NOT_FULLY_VERIFIABLE` | `PARTIAL_MATCH` |
| 5 | Same product + manufacturer and batch edit distance = 1 (incl. `O/0`, `I/1`) | `NOT_FULLY_VERIFIABLE` | `NEAR_BATCH_MATCH` |
| 6 | Pack expiry/mfg date predates `coverageStart` | `NOT_FULLY_VERIFIABLE` | `COVERAGE_GAP` |
| 7 | Otherwise | `NO_MATCH` | `NO_ALERT_IN_DATASET` |

---

## Data Sources & Honest Limits

- **Dataset coverage:** `2024-01-01` to `2026-08-15`
- **All bundled alert rows are fictional demo data** (`fictional: true`), visibly labelled **Demo data** in the UI and evidence slip.
- **All bundled prices are illustrative demo prices** (`fictional: true`), visibly labelled **Demo price**.
- **Reference portals (for real production data):** CDSCO Monthly Drug Alerts (`cdsco.gov.in`), Jan Aushadhi / PMBJP (`janaushadhi.gov.in`), NPPA (`nppaindia.nic.in`), and PvPI reporting channels. Always verify current official portals before submitting any complaint.
- Real CDSCO alert rows should only be ingested via human-reviewed JSON with official report dates, reference numbers, and source URLs.

---

## How AI / LLMs Are (and Are Not) Used

- **NEVER used for:** deciding `FLAGGED`/`NO_MATCH`/`NOT_FULLY_VERIFIABLE`, scanning or receiving camera frames, inventing alert rows at runtime, giving dosage advice, or recommending automatic substitution.
- **App works 100% offline with zero LLM API keys.**
- **Read aloud** uses the browser's built-in Web Speech API (`en-IN`), not an LLM.
- **Glossary lookup** on `/about-data` performs grounded retrieval over bundled `glossary.json`, citing glossary IDs and refusing unmatched queries.

---

## Running Locally & Testing

```bash
npm install
npm run typecheck
npm test
npm run lint
npm run build
npm run dev
```

### Demo Packs (one-tap on `/check`)

| Medicine | Manufacturer | Batch | Expected Verdict |
|---|---|---|---|
| Painrelief 500 | HealthPlus | `HP2501` | **FLAGGED** (Rule 3, fictional alert 15 Aug 2026) |
| Vitaform D3 | LifeCare | `LC2607` | **NO_MATCH** (Rule 7, as of 15 Aug 2026 — not proof of safety) |
| CardiSafe 5 | Medico | *(blank)* | **NOT_FULLY_VERIFIABLE** (Rule 1, missing batch) |
| Painrelief 500 (typo) | HealthPlus | `HP2502` | **NOT_FULLY_VERIFIABLE** (Rule 5, near-batch match) |

---

## Known Limitations & Assumptions

- Bundled alert and price data are fictional for hackathon demonstration; real deployment requires signed, scheduled human-reviewed ingestion of official CDSCO/PMBJP/NPPA lists.
- Ingredient mapping (`ingredients.json`) is a compact demo catalog; users can manually enter active ingredients in the cabinet.
- Camera barcode scanning requires HTTPS (or `localhost`); a sample GS1 QR generator/decoder is included on `/check` so demos work reliably without a printed pack or webcam.
- Evidence slips are stored in `localStorage` and cabinet records in IndexedDB — clearing browser data removes them (JSON export/import provided).
- Hindi translation/read-aloud via LLM was intentionally skipped in favor of offline reliability and built-in Web Speech API read-aloud.
- Portable Node.js v22 LTS was used locally in this workspace; deploy to Vercel directly from Git or via `vercel --prod`.
