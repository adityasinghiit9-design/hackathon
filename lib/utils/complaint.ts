import type { VerdictResult } from "../engine/types";

export function buildComplaintDraft(result: VerdictResult, checkedAtIso: string): string {
  const { checkedInput, matched, verdict, datasetAsOf } = result;
  const dateLabel = checkedAtIso.slice(0, 10);

  const lines = [
    "Subject: Medicine Pack Quality / Alert Check Inquiry",
    "",
    "To the Concerned Drug Quality / Regulatory Authority,",
    "",
    `I am writing to report/verify a medicine pack checked locally on ${dateLabel}:`,
    "",
    `- Medicine Name: ${checkedInput.productName || "(not provided)"}`,
    `- Manufacturer: ${checkedInput.manufacturer || "(not provided)"}`,
    `- Batch Number: ${checkedInput.batch || "(blank / missing)"}`,
    `- Expiry Date (printed): ${checkedInput.expiry || "(not provided)"}`,
    `- Barcode / GTIN (if scanned): ${checkedInput.gtin || "(not scanned)"}`,
    "",
    "Purchase Details (please fill in before sending):",
    "- Pharmacy / Store Name: ____________________________",
    "- City / State: _____________________________________",
    "- Purchase Date: ____________________________________",
    "- Invoice / Bill No.: _______________________________",
    "",
    `Automated Check Verdict: ${verdict} (Dataset as of: ${datasetAsOf})`,
  ];

  if (matched) {
    lines.push(
      `Matched Alert Record: ${matched.id}${matched.fictional ? " [DEMO DATA — DO NOT SUBMIT]" : ""}`,
      `Alert Reference: ${matched.reference}`,
      `Report Date: ${matched.reportDate}`,
      `Finding: ${matched.finding}`
    );
  } else {
    lines.push(`Reason: ${result.ruleFired.label} — ${result.ruleFired.detail}`);
  }

  lines.push(
    "",
    "Summary of Concern / Request:",
    "Please advise whether this batch is affected by a current quality alert and confirm the next steps for inspection or disposal.",
    "",
    "Reporter Name: ______________________________________",
    "Contact Phone / Email: ______________________________",
    "",
    "---",
    "Note: Before sending, verify the current official reporting channel (for India: CDSCO official portal and PvPI pharmacovigilance reporting channels). Do not attach demo records to real complaints."
  );

  return lines.join("\n");
}
