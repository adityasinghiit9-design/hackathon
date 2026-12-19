"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Download,
  Pin,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
} from "lucide-react";
import { ALERTS, INGREDIENTS, META, PRODUCT_SUGGESTIONS } from "@/lib/data";
import {
  exportCabinetJson,
  getCabinetDB,
  importCabinetJson,
} from "@/lib/cabinet/db";
import {
  evaluateCabinet,
  type CabinetItem,
  type CabinetMember,
} from "@/lib/cabinet/flags";
import { findIngredientProfile } from "@/lib/engine/alternatives";

export default function CabinetPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [members, setMembers] = useState<CabinetMember[]>([]);
  const [items, setItems] = useState<CabinetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setToast] = useState<string | null>(null);

  // New member form
  const [memberName, setMemberName] = useState("");
  const [memberAllergies, setMemberAllergies] = useState("");

  // New item form
  const [itemName, setItemName] = useState("");
  const [itemMfg, setItemMfg] = useState("");
  const [itemIngredients, setItemIngredients] = useState("");
  const [itemBatch, setItemBatch] = useState("");
  const [itemExpiry, setItemExpiry] = useState("");
  const [itemMemberId, setItemMemberId] = useState<string>("");

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const refresh = useCallback(async () => {
    try {
      const db = getCabinetDB();
      const [m, i] = await Promise.all([db.members.toArray(), db.items.toArray()]);
      setMembers(m);
      setItems(i);
    } catch {
      notify("IndexedDB is unavailable in this browser context.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const evaluated = useMemo(
    () => evaluateCabinet(items, members, ALERTS, META, INGREDIENTS),
    [items, members]
  );

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim()) return;
    const allergies = memberAllergies
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const db = getCabinetDB();
    await db.members.add({ name: memberName.trim(), allergies });
    setMemberName("");
    setMemberAllergies("");
    await refresh();
    notify("Family member saved locally.");
  };

  const handleDeleteMember = async (id?: number) => {
    if (id === undefined) return;
    const db = getCabinetDB();
    await db.members.delete(id);
    await refresh();
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    const manualIngs = itemIngredients
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const profile = findIngredientProfile(itemName.trim(), INGREDIENTS);
    const ingredients = manualIngs.length > 0 ? manualIngs : profile?.ingredients ?? [];
    const db = getCabinetDB();
    await db.items.add({
      name: itemName.trim(),
      manufacturer: itemMfg.trim() || undefined,
      ingredients,
      strength: profile?.strength,
      batch: itemBatch.trim() || undefined,
      expiry: itemExpiry.trim() || undefined,
      memberId: itemMemberId ? Number(itemMemberId) : undefined,
      addedAt: new Date().toISOString(),
    });
    setItemName("");
    setItemMfg("");
    setItemIngredients("");
    setItemBatch("");
    setItemExpiry("");
    setItemMemberId("");
    await refresh();
    notify("Medicine saved to your local cabinet.");
  };

  const handleDeleteItem = async (id?: number) => {
    if (id === undefined) return;
    const db = getCabinetDB();
    await db.items.delete(id);
    await refresh();
  };

  // One-tap fictional demo household showcasing ALL flags (flagged pin + duplicate + allergy + expiry)
  const handleLoadDemoHousehold = async () => {
    const db = getCabinetDB();
    const ashaId = await db.members.add({
      name: "Asha (Demo)",
      allergies: ["Penicillin"],
    });
    await db.items.bulkAdd([
      {
        name: "Painrelief 500",
        manufacturer: "HealthPlus",
        ingredients: ["Paracetamol"],
        strength: "500 mg",
        batch: "HP2501",
        expiry: "2027-06",
        memberId: ashaId,
        addedAt: new Date().toISOString(),
      },
      {
        name: "ColdEase Plus",
        manufacturer: "Apex Bio",
        ingredients: ["Paracetamol", "Cetirizine", "Phenylephrine"],
        batch: "AP9900",
        expiry: "2027-01",
        memberId: ashaId,
        addedAt: new Date().toISOString(),
      },
      {
        name: "AmoxiSafe 500",
        manufacturer: "BioShield",
        ingredients: ["Amoxicillin", "Penicillin"],
        strength: "500 mg",
        batch: "BS1000",
        expiry: "2026-07",
        memberId: ashaId,
        addedAt: new Date().toISOString(),
      },
    ]);
    await refresh();
    notify("Loaded demo household with duplicate, allergy, expiry, and FLAGGED alert.");
  };

  const handleExport = async () => {
    const json = await exportCabinetJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `medsafe-cabinet-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Exported local cabinet backup.");
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const stats = await importCabinetJson(text);
      await refresh();
      notify(`Imported ${stats.membersAdded} member(s) and ${stats.itemsAdded} medicine(s).`);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not import JSON file.");
    } finally {
      e.target.value = "";
    }
  };

  const flaggedCount = evaluated.filter((e) => e.isPinnedAlert).length;
  const dupCount = evaluated.filter((e) =>
    e.flags.some((f) => f.kind === "duplicate_ingredient")
  ).length;
  const allergyCount = evaluated.filter((e) =>
    e.flags.some((f) => f.kind === "allergy")
  ).length;
  const expiryCount = evaluated.filter((e) =>
    e.flags.some((f) => f.kind === "expiry")
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-ink sm:text-4xl">
            Family medicine cabinet
          </h1>
          <p className="mt-1 text-base text-ink-muted">
            Stored strictly in your browser (IndexedDB). Automatically re-checks every batch against the dated alert list ({META.asOf}).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleLoadDemoHousehold}
            className="btn-secondary text-sm"
          >
            <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />
            Load demo flags
          </button>
          <button type="button" onClick={handleExport} className="btn-secondary text-sm">
            <Download className="h-4 w-4" aria-hidden="true" />
            Export
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary text-sm"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Import
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
            aria-label="Import cabinet JSON backup"
          />
        </div>
      </div>

      {message && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-gold/70 bg-gold-soft px-4 py-2.5 text-sm font-semibold text-ink"
        >
          {message}
        </div>
      )}

      {/* Summary pills */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-flagged-border bg-flagged-bg/70 p-3.5">
          <p className="text-xs font-bold uppercase text-flagged">Pinned alerts</p>
          <p className="mt-0.5 font-serif text-2xl font-bold text-flagged">{flaggedCount}</p>
        </div>
        <div className="rounded-xl border border-verify-border bg-verify-bg/70 p-3.5">
          <p className="text-xs font-bold uppercase text-verify">Duplicate salts</p>
          <p className="mt-0.5 font-serif text-2xl font-bold text-verify">{dupCount}</p>
        </div>
        <div className="rounded-xl border border-flagged-border bg-flagged-bg/50 p-3.5">
          <p className="text-xs font-bold uppercase text-flagged">Allergy cautions</p>
          <p className="mt-0.5 font-serif text-2xl font-bold text-flagged">{allergyCount}</p>
        </div>
        <div className="rounded-xl border border-border-strong bg-surface p-3.5">
          <p className="text-xs font-bold uppercase text-ink-muted">Expiry notices</p>
          <p className="mt-0.5 font-serif text-2xl font-bold text-ink">{expiryCount}</p>
        </div>
      </div>

      {/* Add forms */}
      <div className="grid gap-5 lg:grid-cols-2">
        <form onSubmit={handleAddMember} className="card-paper space-y-3 p-5">
          <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-ink">
            <UserPlus className="h-5 w-5 text-gold" aria-hidden="true" />
            Family member &amp; allergies
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="member-name" className="mb-1 block text-xs font-semibold text-ink">
                Name
              </label>
              <input
                id="member-name"
                type="text"
                required
                placeholder="e.g. Asha"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                className="touch-target w-full rounded-xl border border-border-strong bg-white px-3 py-2 text-sm text-ink"
              />
            </div>
            <div>
              <label
                htmlFor="member-allergies"
                className="mb-1 block text-xs font-semibold text-ink"
              >
                Allergies (comma-separated)
              </label>
              <input
                id="member-allergies"
                type="text"
                placeholder="e.g. Penicillin, Sulfa"
                value={memberAllergies}
                onChange={(e) => setMemberAllergies(e.target.value)}
                className="touch-target w-full rounded-xl border border-border-strong bg-white px-3 py-2 text-sm text-ink"
              />
            </div>
          </div>
          <button type="submit" className="btn-secondary text-sm">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add member
          </button>

          {members.length > 0 && (
            <ul className="divide-y divide-border/70 pt-2 text-sm">
              {members.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-2 py-2">
                  <div>
                    <p className="font-semibold text-ink">{m.name}</p>
                    <p className="text-xs text-ink-muted">
                      Allergies: {m.allergies.length > 0 ? m.allergies.join(", ") : "None listed"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteMember(m.id)}
                    aria-label={`Remove ${m.name}`}
                    className="touch-target inline-flex items-center justify-center rounded-lg p-2 text-ink-muted hover:bg-flagged-bg hover:text-flagged"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </form>

        <form onSubmit={handleAddItem} className="card-paper space-y-3 p-5">
          <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-ink">
            <Plus className="h-5 w-5 text-gold" aria-hidden="true" />
            Add medicine to cabinet
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="cab-name" className="mb-1 block text-xs font-semibold text-ink">
                Medicine name
              </label>
              <input
                id="cab-name"
                type="text"
                required
                list="cab-product-suggestions"
                placeholder="e.g. ColdEase Plus"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                className="touch-target w-full rounded-xl border border-border-strong bg-white px-3 py-2 text-sm text-ink"
              />
              <datalist id="cab-product-suggestions">
                {PRODUCT_SUGGESTIONS.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>
            <div>
              <label htmlFor="cab-mfg" className="mb-1 block text-xs font-semibold text-ink">
                Manufacturer
              </label>
              <input
                id="cab-mfg"
                type="text"
                placeholder="e.g. HealthPlus"
                value={itemMfg}
                onChange={(e) => setItemMfg(e.target.value)}
                className="touch-target w-full rounded-xl border border-border-strong bg-white px-3 py-2 text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="cab-batch" className="mb-1 block text-xs font-semibold text-ink">
                Batch number
              </label>
              <input
                id="cab-batch"
                type="text"
                placeholder="e.g. HP2501"
                value={itemBatch}
                onChange={(e) => setItemBatch(e.target.value)}
                className="touch-target w-full rounded-xl border border-border-strong bg-white px-3 py-2 font-mono text-sm uppercase text-ink"
              />
            </div>
            <div>
              <label htmlFor="cab-expiry" className="mb-1 block text-xs font-semibold text-ink">
                Expiry (YYYY-MM)
              </label>
              <input
                id="cab-expiry"
                type="text"
                placeholder="e.g. 2027-06"
                value={itemExpiry}
                onChange={(e) => setItemExpiry(e.target.value)}
                className="touch-target w-full rounded-xl border border-border-strong bg-white px-3 py-2 font-mono text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="cab-ing" className="mb-1 block text-xs font-semibold text-ink">
                Active ingredients (auto-filled if known)
              </label>
              <input
                id="cab-ing"
                type="text"
                placeholder="e.g. Paracetamol"
                value={itemIngredients}
                onChange={(e) => setItemIngredients(e.target.value)}
                className="touch-target w-full rounded-xl border border-border-strong bg-white px-3 py-2 text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="cab-member" className="mb-1 block text-xs font-semibold text-ink">
                Assigned member
              </label>
              <select
                id="cab-member"
                value={itemMemberId}
                onChange={(e) => setItemMemberId(e.target.value)}
                className="touch-target w-full rounded-xl border border-border-strong bg-white px-3 py-2 text-sm text-ink"
              >
                <option value="">Whole household</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button type="submit" className="btn-primary text-sm">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Save medicine
          </button>
        </form>
      </div>

      {/* Evaluated items list */}
      <section aria-label="Saved cabinet medicines" className="space-y-3">
        <h2 className="font-serif text-2xl font-semibold text-ink">
          Saved medicines ({evaluated.length})
        </h2>

        {loading ? (
          <p className="text-sm text-ink-muted">Loading local cabinet…</p>
        ) : evaluated.length === 0 ? (
          <div className="card-paper p-8 text-center">
            <p className="font-semibold text-ink">Your cabinet is empty.</p>
            <p className="mt-1 text-sm text-ink-muted">
              Add medicines above, or tap <strong>Load demo flags</strong> to preview duplicate-ingredient, allergy, expiry, and FLAGGED alert checks.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {evaluated.map((entry) => (
              <article
                key={entry.item.id}
                className={`rounded-2xl border-2 p-4 sm:p-5 ${
                  entry.isPinnedAlert
                    ? "border-flagged-border bg-flagged-bg/75"
                    : entry.flags.some((f) => f.severity === "critical")
                    ? "border-flagged-border/70 bg-surface"
                    : entry.flags.some((f) => f.severity === "warning")
                    ? "border-verify-border/70 bg-surface"
                    : "border-border bg-surface"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {entry.isPinnedAlert && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-flagged px-2 py-0.5 text-xs font-bold uppercase text-white">
                          <Pin className="h-3 w-3" aria-hidden="true" />
                          Pinned Alert
                        </span>
                      )}
                      <h3 className="font-serif text-xl font-bold text-ink">
                        {entry.item.name}
                      </h3>
                      {entry.member && (
                        <span className="rounded-full border border-border-strong bg-cream-deep px-2.5 py-0.5 text-xs font-semibold text-ink">
                          {entry.member.name}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {entry.item.manufacturer || "Manufacturer not listed"} · Batch{" "}
                      <span className="font-mono font-semibold text-ink">
                        {entry.item.batch || "—"}
                      </span>{" "}
                      · Expiry{" "}
                      <span className="font-mono font-semibold text-ink">
                        {entry.item.expiry || "—"}
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      Active ingredients:{" "}
                      {entry.resolvedIngredients.length > 0 ? (
                        <span className="font-semibold text-ink">
                          {entry.resolvedIngredients.join(", ")}
                        </span>
                      ) : (
                        "Not mapped in small local catalog"
                      )}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteItem(entry.item.id)}
                    aria-label={`Remove ${entry.item.name} from cabinet`}
                    className="touch-target inline-flex items-center justify-center rounded-lg p-2 text-ink-muted hover:bg-flagged-bg hover:text-flagged"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {entry.flags.length > 0 && (
                  <ul className="mt-3 space-y-1.5">
                    {entry.flags.map((flag, i) => (
                      <li
                        key={i}
                        className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-sm ${
                          flag.severity === "critical"
                            ? "border-flagged-border bg-white/85 font-semibold text-flagged"
                            : flag.severity === "warning"
                            ? "border-verify-border bg-verify-bg/80 font-medium text-verify"
                            : "border-border-strong bg-cream/80 text-ink"
                        }`}
                      >
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          <strong>{flag.title}:</strong> {flag.message}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {entry.flags.length === 0 && (
                  <p className="mt-2 text-xs font-medium text-ink-muted">
                    No local cabinet flags as of {META.asOf}. Alert re-check verdict:{" "}
                    <span className="font-mono font-semibold text-ink">
                      {entry.verdictResult.verdict}
                    </span>
                    . Not proof of safety.
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
