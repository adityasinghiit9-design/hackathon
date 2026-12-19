# MedSafe (CV-P03-019) — Implementation Plan

> **Thesis:** "Most apps tell you a medicine is safe. We refuse to. We tell you precisely what official alert matches your pack, show the evidence, and are honest about what we cannot know."

## Timeboxed 6-Hour Execution Schedule

| Window | Phase | Deliverable | Gate |
|---|---|---|---|
| **0:00–0:30** | **Phase 1: Scaffold & Design Tokens** | Next.js App Router + TypeScript strict + Tailwind + Lucide + design tokens (warm cream `#FBF7EC`, forest green `#1F3A1F`, antique gold `#B8902B`), folder structure, layout shell, safety footer, initial git commit | Build & typecheck pass; skeleton ready for Vercel deploy |
| **0:30–1:45** | **Phase 2: Deterministic Engine, Data & Tests** | Pure TS `/lib/engine` (`types`, `normalize`, `gs1`, `validate`, `match`, `verdict`, `alternatives`) with **zero React imports** + fictional seed datasets (`alerts.json`, `alternatives.json`, `ingredients.json`, `meta.json`, `glossary.json`) + Vitest suite | All Vitest engine & cabinet tests green |
| **1:45–3:00** | **Phase 3: Check Flow, Scanner & Verdict UI** | `/check` page with manual entry (local autocomplete), one-tap "Try a demo pack" chips, on-device ZXing/jsQR scanner (no image upload, stream cleanup, permission fallback), hero `VerdictCard`, `EvidenceTrace`, `/about-data` | All 3 verdicts + near-batch demoable end-to-end |
| **3:00–3:45** | **Phase 4: Evidence Slip & Complaint Draft** | `/slip/[id]` A4 printable evidence slip (`@media print`), prefilled editable complaint draft with Copy & Print actions, verify-official-channel notice | Clean A4 print preview; no fabricated contacts |
| **3:45–4:30** | **Phase 5: Cheaper Same-Salt Alternatives** | `AltList` enforcing strict identical `salt + strength + form`, sorted by price per unit, source/date on every price, mandatory pharmacist confirmation note | Same-salt rule enforced & tested |
| **4:30–5:15** | **Phase 6: Family Medicine Cabinet** | Dexie (IndexedDB) local-only cabinet with family members & allergies, duplicate active ingredient flags, allergy cautions, expiry thresholds (expired / 30d / 90d), automatic alert re-check pinning `FLAGGED` items to top, JSON export/import | All 3 flag types + re-check demoable |
| **5:15–5:45** | **Phase 7: Accessibility, PWA & Polish** | Accessibility mode (18px→24px + high contrast), Hindi/plain-language read-aloud via Web Speech API, PWA manifest + service worker dataset caching, copy audit, mobile 390px + desktop 1280px review | Lighthouse a11y ≥ 95; grep audit clean |
| **5:45–6:00** | **Phase 8: Final Verification, Docs & Deploy** | `README.md`, `DEMO_SCRIPT.md`, full `typecheck`/`lint`/`test`/`build`, browser walkthrough screenshots at mobile viewport, Vercel deployment | Definition of Done met |

## Non-Negotiable Safety Boundaries

1. Pure deterministic engine in `/lib/engine` with zero React imports and zero LLM calls.
2. Exactly three verdicts: `FLAGGED`, `NO_MATCH`, `NOT_FULLY_VERIFIABLE`.
3. `NO_MATCH` is never proof of safety or authenticity.
4. Fuzzy/near matches never produce `FLAGGED` (only `NOT_FULLY_VERIFIABLE`).
5. On-device scanning only (`@zxing/browser` + `jsQR` fallback). No photo upload. No scan data sent over the network.
6. All fictional demo rows carry `fictional: true` and display a "Demo data" badge. Demo prices carry "Demo price".
7. Never invent real CDSCO alerts or claim authenticity, safety, or dosage guidance.
