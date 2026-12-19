"use client";

import React, { useMemo, useState } from "react";
import { BookOpen, Search } from "lucide-react";
import { GLOSSARY } from "@/lib/data";

export function GlossaryPanel() {
  const [query, setQuery] = useState("");

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GLOSSARY.slice(0, 4);
    return GLOSSARY.filter(
      (entry) =>
        entry.term.toLowerCase().includes(q) ||
        entry.definition.toLowerCase().includes(q) ||
        entry.aliases?.some((a) => a.toLowerCase().includes(q))
    );
  }, [query]);

  return (
    <section className="card-paper p-5 sm:p-6" aria-label="Grounded glossary lookup">
      <div className="flex items-center gap-2">
        <BookOpen className="h-5 w-5 text-gold" aria-hidden="true" />
        <h3 className="font-serif text-xl font-semibold text-ink">
          What do these terms mean?
        </h3>
      </div>
      <p className="mt-1 text-xs text-ink-muted">
        Grounded local glossary only — cites entry IDs and refuses questions outside bundled facts. Zero dosage advice.
      </p>

      <div className="relative mt-3">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
          aria-hidden="true"
        />
        <label htmlFor="glossary-search" className="sr-only">
          Search glossary terms
        </label>
        <input
          id="glossary-search"
          type="text"
          placeholder="Search NSQ, spurious, GS1, no match…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="touch-target w-full rounded-xl border border-border-strong bg-white py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted/60"
        />
      </div>

      {matches.length === 0 ? (
        <p className="mt-3 rounded-xl border border-border bg-cream/70 p-3 text-sm text-ink-muted">
          No bundled glossary entry matched &ldquo;{query}&rdquo;. Ask a licensed pharmacist or doctor for medical questions.
        </p>
      ) : (
        <dl className="mt-3 space-y-2.5">
          {matches.map((entry) => (
            <div
              key={entry.id}
              className="rounded-xl border border-border bg-cream/60 p-3.5 text-sm"
            >
              <dt className="flex flex-wrap items-center justify-between gap-2 font-bold text-ink">
                <span>{entry.term}</span>
                <span className="font-mono text-[11px] font-semibold text-ink-muted">
                  {entry.id}
                </span>
              </dt>
              <dd className="mt-1 text-ink-muted">{entry.definition}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
