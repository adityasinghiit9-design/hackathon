"use client";

import React from "react";
import { AlertCircle, ExternalLink, Pill } from "lucide-react";
import type { AlternativeRecord, IngredientEntry } from "@/lib/engine/types";

interface AltListProps {
  profile?: IngredientEntry;
  options: AlternativeRecord[];
}

export function AltList({ profile, options }: AltListProps) {
  if (!profile || options.length === 0) return null;

  const lowest = options[0]!;

  return (
    <section
      id="same-salt-options"
      className="card-paper p-5 sm:p-6"
      aria-label="Cheaper same-salt options"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
        <div>
          <div className="flex items-center gap-2">
            <Pill className="h-5 w-5 text-gold" aria-hidden="true" />
            <h3 className="font-serif text-xl font-semibold text-ink">
              Same-salt options ({profile.salt} {profile.strength} {profile.form})
            </h3>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Strict match required: identical active salt + identical strength + identical dosage form. Sorted by price per unit.
          </p>
        </div>
        <span className="rounded border border-gold/60 bg-gold-soft px-2 py-0.5 text-xs font-bold uppercase text-ink">
          Demo price
        </span>
      </div>

      {/* Mandatory pharmacist confirmation notice */}
      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-gold/70 bg-gold-soft/80 px-4 py-3 text-sm font-semibold text-ink">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
        <span>
          Confirm with a pharmacist before switching. This is not a recommendation to substitute.
        </span>
      </div>

      <div className="mt-4 space-y-2.5">
        {options.map((alt) => {
          const isLowest = alt.id === lowest.id;
          return (
            <div
              key={alt.id}
              className={`flex flex-col gap-2 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                isLowest
                  ? "border-nomatch-border bg-nomatch-bg/50"
                  : "border-border bg-cream/50"
              }`}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-ink">{alt.brand}</p>
                  {isLowest && (
                    <span className="rounded-full bg-nomatch px-2 py-0.5 text-[11px] font-bold uppercase text-white">
                      Lowest per {alt.unitLabel}
                    </span>
                  )}
                  {alt.fictional && (
                    <span className="rounded border border-gold/60 bg-gold-soft px-1.5 py-0.5 text-[11px] font-semibold text-ink">
                      Demo price
                    </span>
                  )}
                </div>
                <p className="text-xs text-ink-muted">
                  {alt.manufacturer} · {alt.salt} {alt.strength} · {alt.form}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Source: {alt.priceSource.name} (as of {alt.priceAsOf}){" "}
                  {alt.priceSource.url && (
                    <a
                      href={alt.priceSource.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-semibold text-ink underline"
                    >
                      Verify
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </p>
              </div>

              <div className="shrink-0 text-left sm:text-right">
                <p className="font-mono text-lg font-bold text-ink">
                  ₹{alt.pricePerUnit.toFixed(2)}
                  <span className="text-xs font-normal text-ink-muted">
                    {" "}
                    / {alt.unitLabel}
                  </span>
                </p>
                <p className="text-xs text-ink-muted">
                  ₹{alt.price.toFixed(2)} for pack of {alt.packSize}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
