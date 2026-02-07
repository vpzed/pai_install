/**
 * verify-step3.ts — Verification for Step 3 (pai-core-install).
 *
 * Checks SKILL.md (full version), SYSTEM files, USER dirs, MEMORY structure,
 * workflows, tools, and settings.json identity.
 */

import { join } from "path";
import { readdirSync } from "fs";
import type { InstallConfig, VerifyResult, VerifyCheck } from "../types.js";
import { dirExists, fileExists, getFileSize, countFiles } from "../utils/filesystem.js";
import { readSettings } from "../utils/settings.js";

export async function verify(config: InstallConfig): Promise<VerifyResult> {
  const checks: VerifyCheck[] = [];
  const pd = config.paiDir;

  // SKILL.md exists and is the full version (>15KB, not the skeleton)
  const skillSize = getFileSize(join(pd, "skills/CORE/SKILL.md"));
  checks.push({
    name: "SKILL.md (full)",
    passed: skillSize > 15000,
    detail: `${skillSize} bytes (need >15KB for full version)`,
  });

  // SYSTEM directory has 19+ files
  const sysDir = join(pd, "skills/CORE/SYSTEM");
  let sysCount = 0;
  if (dirExists(sysDir)) {
    try {
      // Count recursively
      const countRecursive = (dir: string): number => {
        let count = 0;
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
          if (entry.isDirectory()) {
            count += countRecursive(join(dir, entry.name));
          } else {
            count++;
          }
        }
        return count;
      };
      sysCount = countRecursive(sysDir);
    } catch { /* ignore */ }
  }
  checks.push({
    name: "SYSTEM files",
    passed: sysCount >= 19,
    detail: `${sysCount}/19+ files found`,
  });

  // USER directory with 4 subdirectories
  const userSubdirs = ["PAISECURITYSYSTEM", "SKILLCUSTOMIZATIONS", "BANNER", "TERMINAL"];
  const userDirOk = userSubdirs.every((d) =>
    dirExists(join(pd, "skills/CORE/USER", d))
  );
  checks.push({
    name: "USER directory",
    passed: userDirOk,
    detail: userDirOk ? "All 4 subdirectories exist" : "Missing subdirectories",
  });

  // WORK directory
  checks.push({
    name: "WORK directory",
    passed: fileExists(join(pd, "skills/CORE/WORK/README.md")),
  });

  // Workflows (4 files)
  const wfCount = countFiles(join(pd, "skills/CORE/Workflows"), ".md");
  checks.push({
    name: "Workflows",
    passed: wfCount >= 4,
    detail: `${wfCount}/4 workflow files found`,
  });

  // Tools (at least 4: Inference, SessionProgress, SkillSearch, FeatureRegistry)
  const toolCount = countFiles(join(pd, "skills/CORE/Tools"), ".ts");
  checks.push({
    name: "Tools",
    passed: toolCount >= 4,
    detail: `${toolCount}/4+ tool files found`,
  });

  // MEMORY structure
  const memDirs = [
    "MEMORY/History",
    "MEMORY/LEARNING",
    "MEMORY/LEARNING/SIGNALS",
    "MEMORY/Signals",
    "MEMORY/WORK",
    "MEMORY/PAISYSTEMUPDATES",
    "MEMORY/STATE",
    "MEMORY/RESEARCH",
  ];
  const memOk = memDirs.every((d) => dirExists(join(pd, d)));
  checks.push({
    name: "MEMORY structure",
    passed: memOk,
    detail: memOk ? `All ${memDirs.length} directories exist` : "Missing directories",
  });

  // settings.json has identity
  const settings = await readSettings(pd);
  const dai = settings.daidentity as Record<string, string> | undefined;
  const pri = settings.principal as Record<string, string> | undefined;
  const idOk = !!(dai?.name && pri?.name);
  checks.push({
    name: "Identity in settings.json",
    passed: idOk,
    detail: idOk ? `DA: ${dai?.name}, User: ${pri?.name}` : "Missing identity config",
  });

  return {
    success: checks.every((c) => c.passed),
    checks,
  };
}
