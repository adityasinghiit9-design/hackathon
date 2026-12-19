"use client";

import type { VerdictResult } from "../engine/types";

export interface SavedCheckSlip {
  id: string;
  createdAt: string;
  result: VerdictResult;
}

const STORAGE_KEY = "medsafe_slips_v1";
const MAX_SLIPS = 30;

function readAll(): SavedCheckSlip[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedCheckSlip[]) : [];
  } catch {
    return [];
  }
}

function writeAll(slips: SavedCheckSlip[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slips.slice(0, MAX_SLIPS)));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function saveCheckSlip(result: VerdictResult): SavedCheckSlip {
  const id = `SLIP-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;
  const entry: SavedCheckSlip = {
    id,
    createdAt: new Date().toISOString(),
    result,
  };
  const all = readAll();
  all.unshift(entry);
  writeAll(all);
  return entry;
}

export function getCheckSlip(id: string): SavedCheckSlip | undefined {
  return readAll().find((s) => s.id === id);
}

export function getRecentSlips(): SavedCheckSlip[] {
  return readAll();
}
