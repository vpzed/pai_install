/**
 * step1-bundles.ts — Step 1: Bundles/Official skeleton installation.
 *
 * Creates the initial directory structure and generates configuration
 * files (SKILL.md, Contacts.md, CoreStack.md, .env, settings.json).
 * Replicates what the original install.ts wizard does, adapted for Linux.
 */

import { join } from "path";
import { existsSync } from "fs";
import type { InstallConfig, StepResult } from "../types.js";
import { ensureDir } from "../utils/filesystem.js";
import { mergeAndWriteSettings } from "../utils/settings.js";
import { addEnvExports } from "../utils/shell.js";
import * as log from "../utils/logger.js";

/** Detect existing AI system directories. */
function detectAISystems(home: string): string[] {
  const systems = [
    { name: "Claude Code", dir: ".claude" },
    { name: "Cursor", dir: ".cursor" },
    { name: "Windsurf", dir: ".windsurf" },
    { name: "Cline", dir: ".cline" },
    { name: "Aider", dir: ".aider" },
    { name: "Continue", dir: ".continue" },
  ];
  return systems
    .filter((s) => existsSync(join(home, s.dir)))
    .map((s) => s.name);
}

/** Generate the skeleton SKILL.md content. */
function generateSkillMd(config: InstallConfig): string {
  return `---
name: CORE
description: Personal AI Infrastructure core. AUTO-LOADS at session start.
---

# CORE - Personal AI Infrastructure

**Auto-loads at session start.**

## Identity

**Assistant:**
- Name: ${config.daName}
- Role: ${config.userName}'s AI assistant
- Operating Environment: Personal AI infrastructure built on Claude Code

**User:**
- Name: ${config.userName}

---

## First-Person Voice (CRITICAL)

**Correct:**
- "for my system" / "in my architecture"
- "I can help" / "my delegation patterns"

**Wrong:**
- "for ${config.daName}" / "for the ${config.daName} system"

---

## Stack Preferences

- **Language:** TypeScript preferred over Python
- **Package Manager:** bun (NEVER npm/yarn/pnpm)
- **Runtime:** Bun
- **Markup:** Markdown (NEVER HTML for basic content)
`;
}

/** Generate the Contacts.md template. */
function generateContactsMd(): string {
  return `# Contact Directory

Quick reference for frequently contacted people.

| Name | Role | Email | Notes |
|------|------|-------|-------|
| [Add contacts here] | [Role] | [email] | [Notes] |
`;
}

/** Generate the CoreStack.md preferences. */
function generateCoreStackMd(): string {
  return `# Core Stack Preferences

Generated: ${new Date().toISOString().split("T")[0]}

## Language Preferences

| Priority | Language | Use Case |
|----------|----------|----------|
| 1 | TypeScript | Primary for all new code |
| 2 | Python | Data science, ML, when required |

## Package Managers

| Language | Manager | Never Use |
|----------|---------|-----------|
| JavaScript/TypeScript | bun | npm, yarn, pnpm |
| Python | uv | pip, pip3 |

## Runtime

| Purpose | Tool |
|---------|------|
| JavaScript Runtime | Bun |

## Code Style

- Prefer explicit over clever
- No unnecessary abstractions
- Comments only where logic isn't self-evident
- Error messages should be actionable
`;
}

/** Generate .env file content. */
function generateEnvContent(config: InstallConfig): string {
  const lines = [
    "# PAI Environment Configuration",
    `# Created by PAI installer - ${new Date().toISOString().split("T")[0]}`,
    "",
    `DA=${config.daName}`,
    `TIME_ZONE=${config.timeZone}`,
    `PAI_DIR=${config.paiDir}`,
  ];

  if (config.elevenLabsApiKey) {
    lines.push(`ELEVENLABS_API_KEY=${config.elevenLabsApiKey}`);
  }
  if (config.elevenLabsVoiceId) {
    lines.push(`ELEVENLABS_VOICE_ID=${config.elevenLabsVoiceId}`);
  }
  lines.push("");
  return lines.join("\n");
}

/** Execute Step 1: Create skeleton and generate config files. */
export async function install(config: InstallConfig): Promise<StepResult> {
  const result: StepResult = { success: true, filesCreated: [], errors: [] };
  const home = process.env.HOME!;
  const pd = config.paiDir;

  // Report detected AI systems
  const detected = detectAISystems(home);
  if (detected.length > 0) {
    log.info(`Detected AI systems: ${detected.join(", ")}`);
  }

  // Backup if existing installation and not in update mode
  if (existsSync(pd) && !config.isUpdate) {
    const backupDir = `${pd}-BACKUP`;
    if (existsSync(backupDir)) {
      log.warn(`Existing backup found at ${backupDir} — preserving it`);
    } else {
      log.info(`Backing up ${pd} to ${backupDir}...`);
      const proc = Bun.spawn(["cp", "-r", pd, backupDir]);
      await proc.exited;
      log.success("Backup complete");
    }
  }

  // Create directory structure
  const dirs = [
    join(pd, "skills/CORE/workflows"),
    join(pd, "skills/CORE/tools"),
    join(pd, "history/sessions"),
    join(pd, "history/learnings"),
    join(pd, "history/research"),
    join(pd, "history/decisions"),
    join(pd, "hooks/lib"),
    join(pd, "tools"),
    join(pd, "voice"),
  ];

  for (const dir of dirs) {
    ensureDir(dir);
  }
  log.success("Created directory structure");

  // Generate SKILL.md
  const skillPath = join(pd, "skills/CORE/SKILL.md");
  await Bun.write(skillPath, generateSkillMd(config));
  result.filesCreated.push(skillPath);
  log.success("Generated SKILL.md (skeleton)");

  // Generate Contacts.md
  const contactsPath = join(pd, "skills/CORE/Contacts.md");
  await Bun.write(contactsPath, generateContactsMd());
  result.filesCreated.push(contactsPath);
  log.success("Generated Contacts.md");

  // Generate CoreStack.md
  const stackPath = join(pd, "skills/CORE/CoreStack.md");
  await Bun.write(stackPath, generateCoreStackMd());
  result.filesCreated.push(stackPath);
  log.success("Generated CoreStack.md");

  // Generate .env
  const envPath = join(pd, ".env");
  await Bun.write(envPath, generateEnvContent(config));
  result.filesCreated.push(envPath);
  log.success("Generated .env");

  // Merge settings.json with env vars
  const envSettings: Record<string, string> = {
    DA: config.daName,
    TIME_ZONE: config.timeZone,
    PAI_DIR: config.paiDir,
    PAI_SOURCE_APP: config.daName,
  };
  if (config.elevenLabsApiKey) {
    envSettings.ELEVENLABS_API_KEY = config.elevenLabsApiKey;
  }
  if (config.elevenLabsVoiceId) {
    envSettings.ELEVENLABS_VOICE_ID = config.elevenLabsVoiceId;
  }

  await mergeAndWriteSettings(pd, { env: envSettings });
  result.filesCreated.push(join(pd, "settings.json"));
  log.success("Updated settings.json with environment variables");

  // Update shell profile
  const shellExports: Record<string, string> = {
    DA: config.daName,
    TIME_ZONE: config.timeZone,
    PAI_DIR: config.paiDir,
    PAI_SOURCE_APP: config.daName,
  };
  if (config.elevenLabsApiKey) {
    shellExports.ELEVENLABS_API_KEY = config.elevenLabsApiKey;
  }
  if (config.elevenLabsVoiceId) {
    shellExports.ELEVENLABS_VOICE_ID = config.elevenLabsVoiceId;
  }

  const added = await addEnvExports(config.shellProfile, shellExports);
  if (added) {
    log.success(`Added PAI exports to ${config.shellProfile}`);
  } else {
    log.info(`PAI exports already in ${config.shellProfile}`);
  }

  return result;
}
