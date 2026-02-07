/**
 * verify-step2.ts — Verification for Step 2 (pai-hook-system).
 *
 * Checks file counts, settings.json hook registration, and file integrity.
 */

import { join } from "path";
import type { InstallConfig, VerifyResult, VerifyCheck } from "../types.js";
import { countFiles, fileExists, getFileSize } from "../utils/filesystem.js";
import { readSettings } from "../utils/settings.js";

export async function verify(config: InstallConfig): Promise<VerifyResult> {
  const checks: VerifyCheck[] = [];
  const pd = config.paiDir;

  // Check hook file count (15 expected)
  const hookCount = countFiles(join(pd, "hooks"), ".hook.ts");
  checks.push({
    name: "Hook files",
    passed: hookCount >= 15,
    detail: `${hookCount}/15 hook files found`,
  });

  // Check library file count (12 expected)
  const libCount = countFiles(join(pd, "hooks/lib"), ".ts");
  checks.push({
    name: "Library files",
    passed: libCount >= 12,
    detail: `${libCount}/12 library files found`,
  });

  // Check handler file count (4 expected)
  const handlerCount = countFiles(join(pd, "hooks/handlers"), ".ts");
  checks.push({
    name: "Handler files",
    passed: handlerCount >= 4,
    detail: `${handlerCount}/4 handler files found`,
  });

  // Check TranscriptParser
  const parserExists = fileExists(join(pd, "skills/CORE/Tools/TranscriptParser.ts"));
  checks.push({
    name: "TranscriptParser.ts",
    passed: parserExists,
  });

  // Check settings.json has all 5 hook event types
  const settings = await readSettings(pd);
  const hooks = settings.hooks as Record<string, unknown> | undefined;
  const requiredEvents = [
    "SessionStart",
    "PreToolUse",
    "UserPromptSubmit",
    "Stop",
    "SubagentStop",
  ];
  const missingEvents = requiredEvents.filter((e) => !hooks?.[e]);
  checks.push({
    name: "Hook registration",
    passed: missingEvents.length === 0,
    detail:
      missingEvents.length === 0
        ? "All 5 event types registered"
        : `Missing: ${missingEvents.join(", ")}`,
  });

  // Check key files are not truncated (SecurityValidator should be >1KB)
  const secValSize = getFileSize(join(pd, "hooks/SecurityValidator.hook.ts"));
  checks.push({
    name: "File integrity",
    passed: secValSize > 1024,
    detail: `SecurityValidator.hook.ts: ${secValSize} bytes`,
  });

  return {
    success: checks.every((c) => c.passed),
    checks,
  };
}
