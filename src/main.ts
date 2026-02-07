/**
 * main.ts — PAI v2.5 Foundation Installer orchestrator.
 *
 * Execution flow:
 * 1. Check all dependencies
 * 2. Gather user configuration
 * 3. Run Steps 1-4 in order, verifying each before proceeding
 *
 * Usage: bun run src/main.ts [--source /path/to/PAI] [--target /path/to/.claude] [--update]
 */

import { join } from "path";
import { existsSync } from "fs";
import type { InstallConfig, VerifyResult } from "./types.js";
import { checkAllDependencies } from "./utils/dependencies.js";
import { detectShellProfile } from "./utils/shell.js";
import {
  ask,
  askWithDefault,
  askYesNo,
  isValidTimezone,
  detectTimezone,
  closePrompts,
} from "./utils/prompts.js";
import * as log from "./utils/logger.js";

// Step modules
import { install as installStep1 } from "./steps/step1-bundles.js";
import { install as installStep2 } from "./steps/step2-hooks.js";
import { install as installStep3 } from "./steps/step3-core.js";
import { install as installStep4 } from "./steps/step4-statusline.js";

// Verification modules
import { verify as verifyStep1 } from "./verify/verify-step1.js";
import { verify as verifyStep2 } from "./verify/verify-step2.js";
import { verify as verifyStep3 } from "./verify/verify-step3.js";
import { verify as verifyStep4 } from "./verify/verify-step4.js";

/** Parse CLI arguments for optional overrides. */
function parseArgs(): { sourceDir?: string; targetDir?: string; isUpdate: boolean } {
  const args = process.argv.slice(2);
  let sourceDir: string | undefined;
  let targetDir: string | undefined;
  let isUpdate = false;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--source" && args[i + 1]) {
      sourceDir = args[++i];
    } else if (args[i] === "--target" && args[i + 1]) {
      targetDir = args[++i];
    } else if (args[i] === "--update") {
      isUpdate = true;
    }
  }

  return { sourceDir, targetDir, isUpdate };
}

/** Print verification results and return pass/fail. */
function printVerifyResults(result: VerifyResult): boolean {
  log.sectionHeader("Verification");
  for (const check of result.checks) {
    if (check.passed) {
      log.success(`${check.name}${check.detail ? ` — ${check.detail}` : ""}`);
    } else {
      log.error(`${check.name}${check.detail ? ` — ${check.detail}` : ""}`);
    }
  }
  return result.success;
}

/** Gather all configuration from user prompts. */
async function gatherConfig(
  sourceDir: string,
  targetDir: string,
  isUpdate: boolean
): Promise<InstallConfig> {
  log.sectionHeader("Configuration");

  const userName = await ask("What is your name? ");

  const daName = await askWithDefault(
    "What would you like to name your DA (AI assistant)?",
    "Kai"
  );

  const defaultTz = detectTimezone();
  let timeZone = await askWithDefault("What's your timezone?", defaultTz);
  while (!isValidTimezone(timeZone)) {
    log.warn(`"${timeZone}" is not a valid IANA timezone.`);
    log.info("Examples: America/New_York, Europe/London, Asia/Tokyo");
    timeZone = await askWithDefault("What's your timezone?", defaultTz);
  }

  const wantsVoice = await askYesNo(
    "Do you want voice notifications? (requires ElevenLabs API key)",
    false
  );

  let elevenLabsApiKey: string | undefined;
  let elevenLabsVoiceId: string | undefined;

  if (wantsVoice) {
    elevenLabsApiKey = await ask("Enter your ElevenLabs API key: ");
    elevenLabsVoiceId = await askWithDefault(
      "Enter your preferred voice ID",
      "s3TPKV1kjDlVtZbl4Ksh"
    );
  }

  return {
    paiDir: targetDir,
    userName,
    daName,
    timeZone,
    elevenLabsApiKey,
    elevenLabsVoiceId,
    sourceDir,
    shellProfile: detectShellProfile(),
    isUpdate,
  };
}

/** Main entry point. */
async function main(): Promise<void> {
  log.banner();

  const cliArgs = parseArgs();
  const home = process.env.HOME;

  if (!home) {
    log.error("$HOME is not set. Cannot proceed.");
    process.exit(1);
  }

  // Resolve source and target directories
  const sourceDir = cliArgs.sourceDir || join(home, "PAI");
  const targetDir = cliArgs.targetDir || join(home, ".claude");

  // Validate source directory exists
  if (!existsSync(sourceDir)) {
    log.error(`Source directory not found: ${sourceDir}`);
    log.info("Use --source /path/to/PAI to specify the PAI source directory.");
    process.exit(1);
  }

  // Validate required source subdirectories
  const requiredSrcDirs = [
    "Bundles/Official",
    "Packs/pai-hook-system",
    "Packs/pai-core-install",
    "Packs/pai-statusline",
  ];
  for (const dir of requiredSrcDirs) {
    if (!existsSync(join(sourceDir, dir))) {
      log.error(`Required source not found: ${join(sourceDir, dir)}`);
      process.exit(1);
    }
  }

  console.log(`  Source:  ${sourceDir}`);
  console.log(`  Target:  ${targetDir}`);
  console.log(`  Mode:    ${cliArgs.isUpdate ? "Update" : "Fresh Install"}\n`);

  // ── Phase 1: Check dependencies ──
  const depsOk = await checkAllDependencies();
  if (!depsOk) {
    process.exit(1);
  }

  // ── Phase 2: Gather configuration ──
  const config = await gatherConfig(sourceDir, targetDir, cliArgs.isUpdate);
  closePrompts();

  console.log(`\n  DA Name:     ${config.daName}`);
  console.log(`  User:        ${config.userName}`);
  console.log(`  Timezone:    ${config.timeZone}`);
  console.log(`  Voice:       ${config.elevenLabsApiKey ? "Enabled" : "Disabled"}`);
  console.log(`  Target:      ${config.paiDir}\n`);

  // ── Step 1: Bundles/Official ──
  log.stepHeader(1, "BUNDLES / OFFICIAL");
  const step1Result = await installStep1(config);
  if (!printVerifyResults(await verifyStep1(config))) {
    log.error("Step 1 verification failed. Stopping.");
    process.exit(1);
  }

  // ── Step 2: Hook System ──
  log.stepHeader(2, "PAI HOOK SYSTEM");
  const step2Result = await installStep2(config);
  if (!printVerifyResults(await verifyStep2(config))) {
    log.error("Step 2 verification failed. Stopping.");
    process.exit(1);
  }

  // ── Step 3: Core Install ──
  log.stepHeader(3, "PAI CORE INSTALL");
  const step3Result = await installStep3(config);
  if (!printVerifyResults(await verifyStep3(config))) {
    log.error("Step 3 verification failed. Stopping.");
    process.exit(1);
  }

  // ── Step 4: Statusline ──
  log.stepHeader(4, "PAI STATUSLINE");
  const step4Result = await installStep4(config);
  if (!printVerifyResults(await verifyStep4(config))) {
    log.error("Step 4 verification failed. Stopping.");
    process.exit(1);
  }

  // ── Summary ──
  const totalFiles =
    step1Result.filesCreated.length +
    step2Result.filesCreated.length +
    step3Result.filesCreated.length +
    step4Result.filesCreated.length;

  log.sectionHeader("INSTALLATION COMPLETE");
  console.log(`
  Installation:   ${config.paiDir}
  DA Name:        ${config.daName}
  User:           ${config.userName}
  Timezone:       ${config.timeZone}
  Voice:          ${config.elevenLabsApiKey ? "Enabled" : "Disabled"}
  Files created:  ${totalFiles}

  Next steps:
    1. Restart Claude Code to activate hooks and statusline
    2. Personalize your USER directory in skills/CORE/USER/
    3. Run: source ${config.shellProfile}
`);
}

main().catch((e) => {
  log.error(`Installer failed: ${e}`);
  closePrompts();
  process.exit(1);
});
