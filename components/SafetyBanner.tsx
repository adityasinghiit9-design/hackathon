import React from "react";
import { Info } from "lucide-react";

export function SafetyBanner({ datasetAsOf }: { datasetAsOf: string }) {
  return (
    <aside
      aria-label="Safety boundary notice"
      className="no-print flex items-start gap-3 rounded-xl border border-gold/60 bg-gold-soft/80 px-4 py-3 text-sm text-ink"
    >
      <Info className="mt-0.5 h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
      <p className="leading-snug">
        <strong className="font-semibold">Safety boundary:</strong> Verdicts come from strict, deterministic code — never an AI model. Dataset date:{" "}
        <span className="font-mono font-semibold">{datasetAsOf}</span>. No match is never proof of safety or authenticity. No dosage or automatic substitution advice.
      </p>
    </aside>
  );
}
