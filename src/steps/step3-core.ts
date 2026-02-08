/**
 * step3-core.ts — Step 3: pai-core-install.
 *
 * Installs the full CORE skill: SKILL.md (overwrites skeleton),
 * 19 SYSTEM docs, 4 workflows, 4 tools, USER/WORK templates,
 * and the complete MEMORY directory structure.
 */

import { join } from "path";
import { readdirSync } from "fs";
import type { InstallConfig, StepResult } from "../types.js";
import {
  ensureDir,
  copyFile,
  copyDirectory,
  copyFileIfNotExists,
  isDirEffectivelyEmpty,
  dirExists,
} from "../utils/filesystem.js";
import { mergeAndWriteSettings } from "../utils/settings.js";
import * as log from "../utils/logger.js";

/** Execute Step 3: Install CORE skill and MEMORY system. */
export async function install(config: InstallConfig): Promise<StepResult> {
  const result: StepResult = { success: true, filesCreated: [], errors: [] };
  const pd = config.paiDir;
  const coreSrc = join(config.sourceDir, "Packs/pai-core-install/src/skills/CORE");

  // Create all directories
  const dirs = [
    join(pd, "skills/CORE/SYSTEM/UPDATES"),
    join(pd, "skills/CORE/USER/PAISECURITYSYSTEM"),
    join(pd, "skills/CORE/USER/SKILLCUSTOMIZATIONS"),
    join(pd, "skills/CORE/USER/BANNER"),
    join(pd, "skills/CORE/USER/TERMINAL"),
    join(pd, "skills/CORE/WORK"),
    join(pd, "skills/CORE/Workflows"),
    join(pd, "skills/CORE/Tools"),
    join(pd, "MEMORY/History"),
    join(pd, "MEMORY/LEARNING/SIGNALS"),
    join(pd, "MEMORY/Signals"),
    join(pd, "MEMORY/WORK"),
    join(pd, "MEMORY/PAISYSTEMUPDATES"),
    join(pd, "MEMORY/STATE/progress"),
    join(pd, "MEMORY/RESEARCH"),
    join(pd, "Plans"),
    join(pd, "Commands"),
    join(pd, "Backups"),
  ];
  for (const dir of dirs) {
    ensureDir(dir);
  }
  log.success("Created directory structure (CORE + MEMORY)");

  // Copy SKILL.md (overwrites Step 1 skeleton with full version)
  try {
    await copyFile(join(coreSrc, "SKILL.md"), join(pd, "skills/CORE/SKILL.md"));
    result.filesCreated.push(join(pd, "skills/CORE/SKILL.md"));
    log.success("Installed full SKILL.md (overwrites skeleton)");
  } catch (e) {
    const msg = `Failed to copy SKILL.md — ${e}`;
    log.error(msg);
    result.errors.push(msg);
  }

  // Copy all SYSTEM files (always safe to overwrite)
  log.info("Copying SYSTEM documentation files...");
  try {
    const copied = await copyDirectory(
      join(coreSrc, "SYSTEM"),
      join(pd, "skills/CORE/SYSTEM")
    );
    result.filesCreated.push(...copied);
    log.success(`Copied ${copied.length} SYSTEM files`);
  } catch (e) {
    const msg = `Failed to copy SYSTEM directory — ${e}`;
    log.error(msg);
    result.errors.push(msg);
  }

  // Copy Workflows
  log.info("Copying workflow files...");
  const workflowFiles = ["Delegation.md", "SessionContinuity.md", "ImageProcessing.md", "Transcription.md"];
  for (const file of workflowFiles) {
    try {
      await copyFile(
        join(coreSrc, "Workflows", file),
        join(pd, "skills/CORE/Workflows", file)
      );
      result.filesCreated.push(join(pd, "skills/CORE/Workflows", file));
    } catch (e) {
      const msg = `Failed to copy workflow: ${file} — ${e}`;
      log.error(msg);
      result.errors.push(msg);
    }
  }
  log.success(`Copied ${workflowFiles.length} workflow files`);

  // Copy Tools (skip TranscriptParser — already copied in Step 2)
  log.info("Copying CLI tools...");
  const toolFiles = ["Inference.ts", "SessionProgress.ts", "SkillSearch.ts", "FeatureRegistry.ts"];
  for (const file of toolFiles) {
    try {
      await copyFile(
        join(coreSrc, "Tools", file),
        join(pd, "skills/CORE/Tools", file)
      );
      result.filesCreated.push(join(pd, "skills/CORE/Tools", file));
    } catch (e) {
      const msg = `Failed to copy tool: ${file} — ${e}`;
      log.error(msg);
      result.errors.push(msg);
    }
  }
  log.success(`Copied ${toolFiles.length} CLI tools`);

  // Copy USER templates only if USER directory is effectively empty
  const userDir = join(pd, "skills/CORE/USER");
  if (isDirEffectivelyEmpty(userDir)) {
    log.info("USER directory is empty — copying templates...");
    try {
      const copied = await copyDirectory(join(coreSrc, "USER"), userDir);
      result.filesCreated.push(...copied);
      log.success("Copied USER templates");
    } catch (e) {
      log.warn(`Could not copy USER templates: ${e}`);
    }
  } else {
    log.info("USER directory has content — preserving existing files");
  }

  // Copy WORK README template
  try {
    await copyFileIfNotExists(
      join(coreSrc, "WORK/README.md"),
      join(pd, "skills/CORE/WORK/README.md")
    );
    log.success("WORK directory template in place");
  } catch (e) {
    log.warn(`Could not copy WORK template: ${e}`);
  }

  // Update settings.json with identity
  await mergeAndWriteSettings(pd, {
    daidentity: {
      name: config.daName,
      fullName: config.daName,
      displayName: config.daName,
    },
    principal: {
      name: config.userName,
      timezone: config.timeZone,
    },
  });
  log.success("Updated settings.json with identity configuration");

  result.success = result.errors.length === 0;
  return result;
}
