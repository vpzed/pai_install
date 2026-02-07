/**
 * step4-statusline.ts — Step 4: pai-statusline installation.
 *
 * Copies the statusline script with Linux adaptations (stat -f %m → stat -c %Y),
 * sets it executable, registers it in settings.json, and creates required dirs.
 */

import { join } from "path";
import type { InstallConfig, StepResult } from "../types.js";
import { ensureDir, setExecutable, fileExists } from "../utils/filesystem.js";
import { mergeAndWriteSettings } from "../utils/settings.js";
import * as log from "../utils/logger.js";

/**
 * Apply Linux adaptations to the statusline script content.
 * macOS: stat -f %m  →  Linux: stat -c %Y
 */
function adaptForLinux(content: string): string {
  // Replace macOS stat syntax with Linux GNU stat syntax
  return content.replace(/stat -f %m/g, "stat -c %Y");
}

/** Execute Step 4: Install the statusline. */
export async function install(config: InstallConfig): Promise<StepResult> {
  const result: StepResult = { success: true, filesCreated: [], errors: [] };
  const pd = config.paiDir;
  const srcScript = join(
    config.sourceDir,
    "Packs/pai-statusline/src/statusline-command.sh"
  );
  const destScript = join(pd, "statusline-command.sh");

  // Create required MEMORY directories (may already exist from Step 3)
  const memDirs = [
    join(pd, "MEMORY/LEARNING/SIGNALS"),
    join(pd, "MEMORY/WORK"),
    join(pd, "MEMORY/RESEARCH"),
    join(pd, "MEMORY/STATE"),
  ];
  for (const dir of memDirs) {
    ensureDir(dir);
  }

  // Read, adapt, and write the statusline script
  try {
    const original = await Bun.file(srcScript).text();
    const adapted = adaptForLinux(original);
    await Bun.write(destScript, adapted);
    await setExecutable(destScript);
    result.filesCreated.push(destScript);
    log.success("Installed statusline-command.sh (Linux-adapted)");
  } catch (e) {
    const msg = `Failed to install statusline script — ${e}`;
    log.error(msg);
    result.errors.push(msg);
    result.success = false;
    return result;
  }

  // Register statusline in settings.json
  await mergeAndWriteSettings(pd, {
    statusLine: {
      type: "command",
      command: "${PAI_DIR}/statusline-command.sh",
    },
  });
  log.success("Registered statusline in settings.json");

  // Initialize ratings file if not exists
  const ratingsFile = join(pd, "MEMORY/LEARNING/SIGNALS/ratings.jsonl");
  if (!fileExists(ratingsFile)) {
    await Bun.write(ratingsFile, "");
    log.success("Initialized empty ratings.jsonl");
  }

  result.success = result.errors.length === 0;
  return result;
}
