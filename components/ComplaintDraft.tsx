"use client";

import React, { useState } from "react";
import { Check, Copy, MessageSquareWarning, Printer } from "lucide-react";
import { buildComplaintDraft } from "@/lib/utils/complaint";
import type { VerdictResult } from "@/lib/engine/types";

interface ComplaintDraftProps {
  result: VerdictResult;
  checkedAtIso?: string;
}

export function ComplaintDraft({ result, checkedAtIso }: ComplaintDraftProps) {
  const [text, setText] = useState(() =>
    buildComplaintDraft(result, checkedAtIso ?? new Date().toISOString())
  );
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors gracefully
    }
  };

  return (
    <section
      className="card-paper p-5 sm:p-6"
      aria-label="Editable complaint draft"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquareWarning className="h-5 w-5 text-gold" aria-hidden="true" />
          <h3 className="font-serif text-xl font-semibold text-ink">
            Prefilled complaint draft
          </h3>
        </div>
        <span className="text-xs font-semibold text-ink-muted">
          Template-generated · Editable
        </span>
      </div>

      <p className="mt-2 text-sm text-ink-muted">
        Fill in the blank purchase details before sending. Always verify the current official reporting channel (in India: CDSCO and PvPI portals) first.
      </p>

      <label htmlFor="complaint-textarea" className="sr-only">
        Complaint draft text
      </label>
      <textarea
        id="complaint-textarea"
        rows={14}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="mt-3 w-full rounded-xl border border-border-strong bg-white p-3.5 font-mono text-sm leading-relaxed text-ink"
      />

      <div className="no-print mt-3 flex flex-wrap gap-2.5">
        <button type="button" onClick={handleCopy} className="btn-primary text-sm">
          {copied ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" aria-hidden="true" />
              Copy draft
            </>
          )}
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="btn-secondary text-sm"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          Print page
        </button>
      </div>
    </section>
  );
}
