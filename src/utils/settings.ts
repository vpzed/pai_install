/**
 * settings.ts — Read, deep-merge, and write ~/.claude/settings.json.
 *
 * Deep merge preserves existing keys while adding new ones.
 * This is critical because multiple steps add to settings.json.
 */

import { join } from "path";
import { fileExists } from "./filesystem.js";

/** Read settings.json from the PAI directory. Returns {} if not found or invalid. */
export async function readSettings(paiDir: string): Promise<Record<string, unknown>> {
  const path = join(paiDir, "settings.json");
  if (!fileExists(path)) return {};
  try {
    const text = await Bun.file(path).text();
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return {};
  }
}

/**
 * Deep merge two objects. Arrays are replaced, not concatenated.
 * target values are overwritten by source values for matching keys.
 */
export function deepMerge(
  target: Record<string, unknown>,
  source: Record<string, unknown>
): Record<string, unknown> {
  const result = { ...target };
  for (const key of Object.keys(source)) {
    const srcVal = source[key];
    const tgtVal = result[key];
    if (
      srcVal !== null &&
      typeof srcVal === "object" &&
      !Array.isArray(srcVal) &&
      tgtVal !== null &&
      typeof tgtVal === "object" &&
      !Array.isArray(tgtVal)
    ) {
      result[key] = deepMerge(
        tgtVal as Record<string, unknown>,
        srcVal as Record<string, unknown>
      );
    } else {
      result[key] = srcVal;
    }
  }
  return result;
}

/** Write settings.json to the PAI directory with pretty formatting. */
export async function writeSettings(
  paiDir: string,
  settings: Record<string, unknown>
): Promise<void> {
  const path = join(paiDir, "settings.json");
  await Bun.write(path, JSON.stringify(settings, null, 2) + "\n");
}

/**
 * Read existing settings, deep-merge new values, and write back.
 * This is the main function steps should use.
 */
export async function mergeAndWriteSettings(
  paiDir: string,
  newSettings: Record<string, unknown>
): Promise<void> {
  const existing = await readSettings(paiDir);
  const merged = deepMerge(existing, newSettings);
  await writeSettings(paiDir, merged);
}
