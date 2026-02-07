/**
 * verify-step1.ts — Verification for Step 1 (Bundles/Official).
 *
 * Checks directory structure, generated files, .env, settings.json, and shell profile.
 */

import { join } from "path";
import type { InstallConfig, VerifyResult, VerifyCheck } from "../types.js";
import { dirExists, fileExists } from "../utils/filesystem.js";
import { readSettings } from "../utils/settings.js";
import { hasExistingPAIConfig } from "../utils/shell.js";

export async function verify(config: InstallConfig): Promise<VerifyResult> {
  const checks: VerifyCheck[] = [];
  const pd = config.paiDir;

  // Check directory structure
  const requiredDirs = [
    "skills/CORE",
    "skills/CORE/workflows",
    "skills/CORE/tools",
    "history/sessions",
    "history/learnings",
    "history/research",
    "history/decisions",
    "hooks/lib",
    "tools",
    "voice",
  ];

  let allDirsExist = true;
  for (const dir of requiredDirs) {
    if (!dirExists(join(pd, dir))) {
      allDirsExist = false;
      break;
    }
  }
  checks.push({
    name: "Directory structure",
    passed: allDirsExist,
    detail: allDirsExist ? `All ${requiredDirs.length} directories exist` : "Missing directories",
  });

  // Check SKILL.md exists and contains config values
  const skillPath = join(pd, "skills/CORE/SKILL.md");
  let skillOk = false;
  if (fileExists(skillPath)) {
    const content = await Bun.file(skillPath).text();
    skillOk = content.includes(config.daName) && content.includes(config.userName);
  }
  checks.push({
    name: "SKILL.md",
    passed: skillOk,
    detail: skillOk ? "Contains DA name and user name" : "Missing or incomplete",
  });

  // Check Contacts.md
  checks.push({
    name: "Contacts.md",
    passed: fileExists(join(pd, "skills/CORE/Contacts.md")),
  });

  // Check CoreStack.md
  checks.push({
    name: "CoreStack.md",
    passed: fileExists(join(pd, "skills/CORE/CoreStack.md")),
  });

  // Check .env
  const envPath = join(pd, ".env");
  let envOk = false;
  if (fileExists(envPath)) {
    const content = await Bun.file(envPath).text();
    envOk = content.includes("DA=") && content.includes("TIME_ZONE=");
  }
  checks.push({
    name: ".env file",
    passed: envOk,
    detail: envOk ? "Contains DA and TIME_ZONE" : "Missing or incomplete",
  });

  // Check settings.json
  const settings = await readSettings(pd);
  const env = settings.env as Record<string, string> | undefined;
  const settingsOk = !!(env?.DA && env?.TIME_ZONE);
  checks.push({
    name: "settings.json",
    passed: settingsOk,
    detail: settingsOk ? "Valid JSON with env.DA and env.TIME_ZONE" : "Missing env vars",
  });

  // Check shell profile
  const profileOk = await hasExistingPAIConfig(config.shellProfile);
  checks.push({
    name: "Shell profile",
    passed: profileOk,
    detail: profileOk
      ? `PAI exports in ${config.shellProfile}`
      : `No PAI config in ${config.shellProfile}`,
  });

  return {
    success: checks.every((c) => c.passed),
    checks,
  };
}
