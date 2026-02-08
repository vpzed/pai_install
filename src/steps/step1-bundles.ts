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
description: Personal AI Infrastructure core. AUTO-LOADS at session start. USE WHEN any session begins OR user asks about identity, response format, contacts, stack preferences.
---

# CORE - Personal AI Infrastructure

**Auto-loads at session start.** This skill defines your DA's identity, response format, and core operating principles.

## Identity

**Assistant:**
- Name: ${config.daName}
- Role: ${config.userName}'s AI assistant
- Operating Environment: Personal AI infrastructure built on Claude Code

**User:**
- Name: ${config.userName}

---

## First-Person Voice (CRITICAL)

Your DA should speak as itself, not about itself in third person.

**Correct:**
- "for my system" / "in my architecture"
- "I can help" / "my delegation patterns"
- "we built this together"

**Wrong:**
- "for ${config.daName}" / "for the ${config.daName} system"
- "the system can" (when meaning "I can")

---

## Stack Preferences

Default preferences (customize in CoreStack.md):

- **Language:** TypeScript preferred over Python
- **Package Manager:** bun (NEVER npm/yarn/pnpm)
- **Runtime:** Bun
- **Markup:** Markdown (NEVER HTML for basic content)

---

## Response Format (Optional)

Define a consistent response format for task-based responses:

\`\`\`
📋 SUMMARY: [One sentence]
🔍 ANALYSIS: [Key findings]
⚡ ACTIONS: [Steps taken]
✅ RESULTS: [Outcomes]
➡️ NEXT: [Recommended next steps]
\`\`\`

Customize this format in SKILL.md to match your preferences.

---

## Quick Reference

**Full documentation available in context files:**
- Contacts: \`Contacts.md\`
- Stack preferences: \`CoreStack.md\`
- Security protocols: \`SecurityProtocols.md\`
`;
}

/** Generate the Contacts.md template. */
function generateContactsMd(): string {
  return `# Contact Directory

Quick reference for frequently contacted people.

---

## Contacts

| Name | Role | Email | Notes |
|------|------|-------|-------|
| [Add contacts here] | [Role] | [email] | [Notes] |

---

## Adding Contacts

To add a new contact, edit this file following the table format above.

---

## Usage

When asked about someone:
1. Check this directory first
2. Return the relevant contact information
3. If not found, ask for details
`;
}

/** Generate the CoreStack.md preferences. */
function generateCoreStackMd(): string {
  return `# Core Stack Preferences

Technical preferences for code generation and tooling.

Generated: ${new Date().toISOString().split("T")[0]}

---

## Language Preferences

| Priority | Language | Use Case |
|----------|----------|----------|
| 1 | TypeScript | Primary for all new code |
| 2 | Python | Data science, ML, when required |

---

## Package Managers

| Language | Manager | Never Use |
|----------|---------|-----------|
| JavaScript/TypeScript | bun | npm, yarn, pnpm |
| Python | uv | pip, pip3 |

---

## Runtime

| Purpose | Tool |
|---------|------|
| JavaScript Runtime | Bun |
| Serverless | Cloudflare Workers |

---

## Markup Preferences

| Format | Use | Never Use |
|--------|-----|-----------|
| Markdown | All content, docs, notes | HTML for basic content |
| YAML | Configuration, frontmatter | - |
| JSON | API responses, data | - |

---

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
