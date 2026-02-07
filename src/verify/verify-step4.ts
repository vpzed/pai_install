/**
 * verify-step4.ts — Verification for Step 4 (pai-statusline).
 *
 * Checks script exists, is executable, has valid syntax, is registered
 * in settings.json, and has Linux stat syntax.
 */

import { join } from "path";
import { statSync } from "fs";
import type { InstallConfig, VerifyResult, VerifyCheck } from "../types.js";
import { fileExists, dirExists } from "../utils/filesystem.js";
import { readSettings } from "../utils/settings.js";

export async function verify(config: InstallConfig): Promise<VerifyResult> {
  const checks: VerifyCheck[] = [];
  const pd = config.paiDir;
  const scriptPath = join(pd, "statusline-command.sh");

  // Script exists
  checks.push({
    name: "Script exists",
    passed: fileExists(scriptPath),
  });

  // Script is executable
  let isExecutable = false;
  try {
    const mode = statSync(scriptPath).mode;
    isExecutable = (mode & 0o111) !== 0;
  } catch { /* file doesn't exist */ }
  checks.push({
    name: "Script executable",
    passed: isExecutable,
    detail: isExecutable ? "Has execute permission" : "Not executable",
  });

  // Script syntax check (bash -n)
  let syntaxOk = false;
  if (fileExists(scriptPath)) {
    try {
      const proc = Bun.spawn(["bash", "-n", scriptPath], {
        stdout: "ignore",
        stderr: "pipe",
      });
      const exitCode = await proc.exited;
      syntaxOk = exitCode === 0;
    } catch { /* bash not available */ }
  }
  checks.push({
    name: "Script syntax",
    passed: syntaxOk,
    detail: syntaxOk ? "bash -n passed" : "Syntax errors detected",
  });

  // Linux stat syntax (should NOT contain macOS "stat -f %m")
  let linuxAdapted = false;
  if (fileExists(scriptPath)) {
    const content = await Bun.file(scriptPath).text();
    linuxAdapted = !content.includes("stat -f %m");
  }
  checks.push({
    name: "Linux adaptation",
    passed: linuxAdapted,
    detail: linuxAdapted
      ? 'No macOS stat syntax found'
      : 'Still contains "stat -f %m" (macOS syntax)',
  });

  // settings.json has statusLine config
  const settings = await readSettings(pd);
  const sl = settings.statusLine as Record<string, string> | undefined;
  const slOk = sl?.type === "command" && !!sl?.command;
  checks.push({
    name: "settings.json statusLine",
    passed: slOk,
    detail: slOk ? "Registered with command type" : "Missing statusLine config",
  });

  // Required MEMORY directories exist
  const memDirs = [
    "MEMORY/LEARNING/SIGNALS",
    "MEMORY/WORK",
    "MEMORY/RESEARCH",
    "MEMORY/STATE",
  ];
  const memsOk = memDirs.every((d) => dirExists(join(pd, d)));
  checks.push({
    name: "MEMORY directories",
    passed: memsOk,
  });

  return {
    success: checks.every((c) => c.passed),
    checks,
  };
}
