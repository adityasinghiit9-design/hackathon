"use client";

import Dexie, { type Table } from "dexie";
import type { CabinetItem, CabinetMember } from "./flags";

export class MedSafeCabinetDB extends Dexie {
  members!: Table<CabinetMember, number>;
  items!: Table<CabinetItem, number>;

  constructor() {
    super("medsafe_cabinet_v1");
    this.version(1).stores({
      members: "++id, name",
      items: "++id, name, batch, expiry, memberId, addedAt",
    });
  }
}

let dbInstance: MedSafeCabinetDB | null = null;

export function getCabinetDB(): MedSafeCabinetDB {
  if (!dbInstance) {
    dbInstance = new MedSafeCabinetDB();
  }
  return dbInstance;
}

export async function exportCabinetJson(): Promise<string> {
  const db = getCabinetDB();
  const [members, items] = await Promise.all([
    db.members.toArray(),
    db.items.toArray(),
  ]);
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      schema: "medsafe-cabinet-v1",
      members,
      items,
    },
    null,
    2
  );
}

export async function importCabinetJson(jsonText: string): Promise<{
  membersAdded: number;
  itemsAdded: number;
}> {
  const parsed = JSON.parse(jsonText) as {
    schema?: string;
    members?: CabinetMember[];
    items?: CabinetItem[];
  };
  if (parsed.schema !== "medsafe-cabinet-v1") {
    throw new Error("File is not a valid MedSafe cabinet backup (medsafe-cabinet-v1).");
  }
  const db = getCabinetDB();
  const memberIdMap = new Map<number, number>();
  let membersAdded = 0;
  let itemsAdded = 0;

  if (Array.isArray(parsed.members)) {
    for (const m of parsed.members) {
      if (!m?.name) continue;
      const oldId = m.id;
      const newId = await db.members.add({
        name: String(m.name),
        allergies: Array.isArray(m.allergies) ? m.allergies.map(String) : [],
        notes: m.notes ? String(m.notes) : undefined,
      });
      if (oldId !== undefined) memberIdMap.set(oldId, newId);
      membersAdded += 1;
    }
  }

  if (Array.isArray(parsed.items)) {
    for (const item of parsed.items) {
      if (!item?.name) continue;
      await db.items.add({
        name: String(item.name),
        manufacturer: item.manufacturer ? String(item.manufacturer) : undefined,
        ingredients: Array.isArray(item.ingredients) ? item.ingredients.map(String) : [],
        strength: item.strength ? String(item.strength) : undefined,
        batch: item.batch ? String(item.batch) : undefined,
        expiry: item.expiry ? String(item.expiry) : undefined,
        memberId: item.memberId !== undefined ? memberIdMap.get(item.memberId) : undefined,
        notes: item.notes ? String(item.notes) : undefined,
        addedAt: item.addedAt ?? new Date().toISOString(),
      });
      itemsAdded += 1;
    }
  }

  return { membersAdded, itemsAdded };
}
