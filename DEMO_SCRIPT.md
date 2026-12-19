# MedSafe — 3-Minute Live Demo Script

1. **Opening (15s):**
   > "Most apps tell you a medicine is safe. We refuse to. MedSafe tells you precisely what dated alert matches your pack, shows the rule-by-rule evidence, and is honest about what we cannot know."
   Point out the **Demo data** badge, dataset date (`2026-08-15`), and **On-device · Zero uploads** chip on `/`.

2. **FLAGGED pack (35s):**
   Open `/check`, tap **Painrelief 500 (Batch HP2501)**.
   - Show the hero red **FLAGGED** card, icon + text (never color alone), finding, and report date.
   - Scroll to **Why this verdict (Evidence trace)**: Rule 3 fired, product/mfg/batch all `exact`.
   - Tap **Print evidence slip** -> show clean A4 `/slip/[id]` print layout + editable complaint draft.

3. **NO MATCH pack (25s):**
   Back on `/check`, tap **Vitaform D3 (Batch LC2607)**.
   - Highlight the exact wording: *"No alert found in our dataset as of 15 Aug 2026. This is not proof of safety or authenticity."*

4. **NOT FULLY VERIFIABLE — Missing batch (20s):**
   Tap **CardiSafe 5 (blank batch)**.
   - Show Rule 1 (`MISSING_IDENTIFIERS`) explaining why we refuse to guess.

5. **Typo / OCR near-miss (25s):**
   Tap **Painrelief 500 (typo) — Batch HP2502**.
   - Show Rule 5 (`NEAR_BATCH_MATCH`): *"Did you mean batch HP2501?"*
   - Note that `O/0` and `I/1` look-alikes are never auto-converted into `FLAGGED` or false all-clears.

6. **Strict same-salt alternatives (20s):**
   Scroll to **Same-salt options** under Painrelief 500.
   - Point out identical `Paracetamol 500 mg tablet` rule (650 mg tablet and 500 mg syrup excluded), **Demo price** label, source + date, and *"Confirm with a pharmacist before switching."*

7. **Family medicine cabinet (25s):**
   Open `/cabinet`, tap **Load demo flags**.
   - Show `Painrelief 500 (HP2501)` **pinned to top** as an active alert re-check.
   - Point out **Duplicate ingredient** (`Paracetamol` in Painrelief 500 + ColdEase Plus), **Allergy caution** (`Penicillin` for Asha in AmoxiSafe 500), and **Expired** badge.

8. **On-device barcode/QR scan (15s):**
   Back on `/check`, open **Scan barcode / QR**.
   - Highlight *"Scanned on this device. Nothing uploaded"* and absence of any photo-upload button.
   - Click **Decode sample GS1 QR (demo)** to show real GS1 check-digit validation and field prefill with *"Barcode structure is valid. This does not confirm the pack is genuine."*

9. **Close (10s):**
   Open `/about-data` briefly (decision table, fictional labels, grounded glossary).
   > "All engine tests pass, zero scan data leaves the device, and our verdict is 100% deterministic code — an LLM never decides a verdict."

---

### Backup Tip
If Wi-Fi or camera permission fails on stage, use the **one-tap demo chips** and **Decode sample GS1 QR (demo)** button — the entire app works offline from the cached bundle.
