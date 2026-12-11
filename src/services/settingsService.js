import { db } from "./database.js";

export const DEFAULT_SETTINGS = {
  theme: "system", // "light" | "dark" | "system"
  defaultZoom: "fit-width", // "fit-width" | 0.75 | 1 | 1.25 | 1.5
  rememberLastPage: true,
  readingLayout: "continuous",
};

export async function getAllSettings() {
  const rows = await db.setting.toArray();
  const merged = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    if (row.key && row.value !== undefined) {
      merged[row.key] = row.value;
    }
  }
  return merged;
}

export async function getSetting(key) {
  const row = await db.setting.get(key);
  if (row && row.value !== undefined) return row.value;
  return DEFAULT_SETTINGS[key];
}

export async function setSetting(key, value) {
  await db.setting.put({ key, value, updatedAt: new Date().toISOString() });
  return value;
}

export async function saveSettings(partial) {
  const now = new Date().toISOString();
  const entries = Object.entries(partial).map(([key, value]) => ({
    key,
    value,
    updatedAt: now,
  }));
  await db.setting.bulkPut(entries);
  return await getAllSettings();
}
