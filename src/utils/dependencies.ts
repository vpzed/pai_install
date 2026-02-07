/**
 * dependencies.ts — Pre-flight dependency checker.
 *
 * Checks all required and optional dependencies in parallel.
 * Returns missing required (fatal) and missing optional (warnings).
 */

import type { DependencyCheck } from "../types.js";
import * as log from "./logger.js";

/** All dependencies to check. */
const DEPENDENCIES: DependencyCheck[] = [
  // Required runtime
  { name: "bun", command: "bun --version", required: true, purpose: "TypeScript runtime" },

  // Required OS utilities
  { name: "jq", command: "jq --version", required: true, purpose: "JSON parsing (statusline)" },
  { name: "curl", command: "curl --version", required: true, purpose: "API calls (statusline)" },
  { name: "git", command: "git --version", required: true, purpose: "Git status (statusline)" },
  { name: "bash", command: "bash --version", required: true, purpose: "Statusline script execution" },

  // Optional
  { name: "tput", command: "which tput", required: false, purpose: "Terminal width detection" },
];

/** Check if a single command is available by running it. */
async function checkCommand(dep: DependencyCheck): Promise<boolean> {
  try {
    const proc = Bun.spawn(["sh", "-c", dep.command], {
      stdout: "ignore",
      stderr: "ignore",
    });
    const exitCode = await proc.exited;
    return exitCode === 0;
  } catch {
    return false;
  }
}

/** Check environment prerequisites. */
function checkEnvironment(): string[] {
  const errors: string[] = [];
  if (!process.env.HOME) {
    errors.push("$HOME is not set");
  }
  if (!process.env.SHELL) {
    errors.push("$SHELL is not set (will default to /bin/bash)");
  }
  return errors;
}

/**
 * Run all dependency checks. Returns true if all required dependencies are met.
 * Prints results as it goes.
 */
export async function checkAllDependencies(): Promise<boolean> {
  log.sectionHeader("Checking Dependencies");

  // Check environment first
  const envErrors = checkEnvironment();
  if (!process.env.HOME) {
    log.error("$HOME is not set — cannot determine installation directory");
    return false;
  }
  for (const warning of envErrors) {
    log.warn(warning);
  }

  // Check all command dependencies in parallel
  const results = await Promise.all(
    DEPENDENCIES.map(async (dep) => ({
      dep,
      available: await checkCommand(dep),
    }))
  );

  let allRequiredMet = true;
  const missing: DependencyCheck[] = [];
  const warnings: DependencyCheck[] = [];

  for (const { dep, available } of results) {
    if (available) {
      log.success(`${dep.name} — ${dep.purpose}`);
    } else if (dep.required) {
      log.error(`${dep.name} — ${dep.purpose} (REQUIRED)`);
      missing.push(dep);
      allRequiredMet = false;
    } else {
      log.warn(`${dep.name} — ${dep.purpose} (optional)`);
      warnings.push(dep);
    }
  }

  if (!allRequiredMet) {
    console.log(
      `\n  Missing required dependencies: ${missing.map((d) => d.name).join(", ")}`
    );
    console.log("  Please install them and re-run the installer.\n");
  }

  return allRequiredMet;
}
