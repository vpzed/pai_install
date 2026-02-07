# PAI Installer - User Guide

A step-by-step guide to installing PAI (Personal AI Infrastructure) v2.5 on Linux using the automated TypeScript installer.

---

## Table of Contents

- [Overview](#overview)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Running the Installer](#running-the-installer)
- [What Gets Installed](#what-gets-installed)
- [Post-Installation](#post-installation)
- [Update Mode](#update-mode)
- [Troubleshooting](#troubleshooting)

---

## Overview

The PAI installer automates the setup of four foundational PAI components onto a Linux system:

1. **Bundles/Official** - Directory skeleton, configuration files, shell profile exports
2. **Hook System** - 15 event hooks, libraries, and handlers for Claude Code
3. **Core Install** - Skills, workflows, tools, MEMORY structure, system docs
4. **Statusline** - Real-time status bar script for Claude Code (adapted for Linux)

The installer runs each step in order, verifying success before proceeding to the next. If any step fails verification, the installer stops and reports what went wrong.

---

## Prerequisites

### Required

| Dependency | Purpose | Install Command |
|-----------|---------|-----------------|
| **bun** | TypeScript runtime (runs the installer itself) | See [bun.sh](https://bun.sh) |
| **jq** | JSON parsing used by the statusline script | `sudo apt install jq` |
| **curl** | API calls used by the statusline script | `sudo apt install curl` |
| **git** | Git status detection in the statusline | `sudo apt install git` |
| **bash** | Executes the statusline shell script | Pre-installed on most Linux systems |

### Optional

| Dependency | Purpose | Install Command |
|-----------|---------|-----------------|
| **tput** | Terminal width detection | `sudo apt install ncurses-bin` |

### Environment Variables

The installer expects these environment variables to be set (they are on most Linux systems):

- `$HOME` - Your home directory (required)
- `$SHELL` - Your login shell (optional, defaults to `/bin/bash`)

### Quick Install (Debian/Ubuntu)

If you only have bun installed, run this to get all remaining dependencies:

```bash
sudo apt update && sudo apt install -y jq curl git
```

For Fedora/RHEL:

```bash
sudo dnf install -y jq curl git
```

For Arch Linux:

```bash
sudo pacman -S jq curl git
```

---

## Getting Started

### 1. Clone the PAI Source Repository

The installer needs the PAI source packs to copy files from. Clone the PAI repository to your home directory:

```bash
git clone https://github.com/danielmiessler/PAI.git ~/PAI
```

Verify the required source directories exist:

```bash
ls ~/PAI/Bundles/Official
ls ~/PAI/Packs/pai-hook-system
ls ~/PAI/Packs/pai-core-install
ls ~/PAI/Packs/pai-statusline
```

### 2. Clone the Installer

```bash
git clone <installer-repo-url> ~/projects/pai_install
cd ~/projects/pai_install
```

### 3. Install Node Module Dependencies

The installer has one dev dependency (`@types/bun` for TypeScript types). Install it:

```bash
bun install
```

This creates `node_modules/` and `bun.lockb`. You only need to do this once.

---

## Running the Installer

### Basic Usage (Fresh Install)

From the installer directory:

```bash
bun run src/main.ts
```

Or using the npm script alias:

```bash
bun run install-pai
```

This will:
1. Use `~/PAI` as the source directory
2. Install to `~/.claude` (the Claude Code configuration directory)
3. Run in fresh install mode

### CLI Flags

| Flag | Default | Description |
|------|---------|-------------|
| `--source /path` | `~/PAI` | Path to the PAI source repository |
| `--target /path` | `~/.claude` | Where to install PAI files |
| `--update` | off | Run in update mode (skips backup, preserves user data) |

### Examples

Install from a custom source location:

```bash
bun run src/main.ts --source /opt/PAI
```

Install to a non-default target:

```bash
bun run src/main.ts --target /home/myuser/.claude
```

Run as an update to an existing installation:

```bash
bun run src/main.ts --update
```

### Interactive Prompts

After dependency checks pass, the installer asks four questions:

1. **What is your name?**
   Your name, used in the AI assistant's identity configuration.

2. **What would you like to name your DA (AI assistant)?**
   The name your AI assistant will use. Default: `Kai`. Press Enter to accept the default.

3. **What's your timezone?**
   Must be a valid IANA timezone string. The installer detects your system timezone and offers it as the default.
   Examples: `America/New_York`, `Europe/London`, `Asia/Tokyo`, `US/Pacific`

4. **Do you want voice notifications?**
   If you answer yes, you will be prompted for:
   - Your ElevenLabs API key
   - Your preferred ElevenLabs voice ID (default provided)

   If you answer no, voice features are skipped.

---

## What Gets Installed

### Step 1: Bundles/Official

Creates the foundation directory structure and generates configuration files.

**Directories created:**
- `skills/CORE/workflows/`, `skills/CORE/tools/`
- `history/sessions/`, `history/learnings/`, `history/research/`, `history/decisions/`
- `hooks/lib/`
- `tools/`, `voice/`

**Files generated:**
- `skills/CORE/SKILL.md` - Skeleton skill definition with your name and DA name
- `skills/CORE/Contacts.md` - Empty contact directory template
- `skills/CORE/CoreStack.md` - Language and tool preferences
- `.env` - Environment variables (DA name, timezone, PAI directory, optional voice keys)
- `settings.json` - Claude Code settings with environment variables

**Shell profile updated:**
- Adds PAI environment exports (`DA`, `TIME_ZONE`, `PAI_DIR`, etc.) to your `.bashrc` or `.zshrc`

### Step 2: Hook System

Installs the PAI hook system that intercepts Claude Code events.

**Files copied:**
- 15 hook files (`.hook.ts`) - Event handlers for session start, tool use, prompts, etc.
- 12 library files (`hooks/lib/*.ts`) - Shared utilities for hooks
- 4 handler files (`hooks/handlers/*.ts`) - Specialized event processors
- 1 tool file (`skills/CORE/Tools/TranscriptParser.ts`)

**Settings updated:**
- Registers all 5 hook event types: `SessionStart`, `PreToolUse`, `UserPromptSubmit`, `Stop`, `SubagentStop`

### Step 3: Core Install

Installs the full PAI skill system, documentation, workflows, and tools.

**Directories created:**
- `skills/CORE/SYSTEM/`, `skills/CORE/USER/` (with 4 subdirectories)
- `skills/CORE/WORK/`, `skills/CORE/Workflows/`, `skills/CORE/Tools/`
- `MEMORY/` structure (History, LEARNING, Signals, WORK, STATE, RESEARCH, PAISYSTEMUPDATES)
- `Plans/`, `Commands/`, `Backups/`

**Files copied:**
- Full `SKILL.md` (replaces the Step 1 skeleton with the complete version, 15KB+)
- All system documentation files (19+ files in SYSTEM/)
- Workflow definitions (4+ files)
- Tool scripts (4+ TypeScript files)
- USER templates (only if the USER directory is empty or doesn't exist)

**Settings updated:**
- Adds `daidentity` section (name and display name)
- Adds `principal` section (your name and timezone)

### Step 4: Statusline

Installs the real-time status bar that displays in Claude Code.

**Key adaptation:** The source script was written for macOS. The installer automatically converts `stat -f %m` (macOS) to `stat -c %Y` (Linux) for file modification time checks.

**Files created:**
- `statusline-command.sh` - The main statusline script (set executable)
- `MEMORY/LEARNING/SIGNALS/ratings.jsonl` - Empty ratings log

**Directories verified:**
- `MEMORY/LEARNING/SIGNALS/`, `MEMORY/WORK/`, `MEMORY/RESEARCH/`, `MEMORY/STATE/`

**Settings updated:**
- Registers `statusLine` with type `command` pointing to the script

---

## Post-Installation

### 1. Reload Your Shell Profile

Apply the new environment variables to your current shell:

```bash
source ~/.bashrc
# or if you use zsh:
source ~/.zshrc
```

### 2. Verify Environment Variables

```bash
echo $DA          # Should print your DA name
echo $TIME_ZONE   # Should print your timezone
echo $PAI_DIR     # Should print ~/.claude (or your custom target)
```

### 3. Restart Claude Code

Close and reopen Claude Code to activate:
- The hook system (event interception)
- The statusline (real-time status bar)
- The skill system (CORE skill auto-loading)

### 4. Personalize Your Setup

After installation, customize the USER directory at:

```
~/.claude/skills/CORE/USER/
```

This contains four subdirectories for your personal configuration:
- `PAISECURITYSYSTEM/` - Security rules
- `SKILLCUSTOMIZATIONS/` - Skill behavior overrides
- `BANNER/` - Session start banner customization
- `TERMINAL/` - Terminal preferences

---

## Update Mode

To update an existing PAI installation (e.g., after pulling new source files):

```bash
bun run src/main.ts --update
```

Update mode differs from fresh install:
- **No backup** is created of the existing installation
- **USER directory is preserved** - your personal customizations are never overwritten
- System files, hooks, and tools are updated to the latest versions
- `settings.json` is deep-merged (your existing settings are preserved, new ones are added)

---

## Troubleshooting

### Dependency Check Failures

**Problem:** Installer exits with "Missing required dependencies"

**Solution:** Install the missing tools listed in the error output:
```bash
# Example for missing jq and curl
sudo apt install jq curl
```

Then re-run the installer.

### Invalid Timezone

**Problem:** Installer rejects your timezone entry

**Solution:** Use a valid IANA timezone string. Common formats:
- `America/New_York` (not `EST` or `Eastern`)
- `Europe/London` (not `GMT` or `BST`)
- `Asia/Tokyo` (not `JST`)

Find your timezone:
```bash
timedatectl show --property=Timezone --value
```

### Step Verification Failure

**Problem:** A step's verification fails and the installer stops

**Solution:** The installer prints which specific checks failed. Common causes:
- **File count mismatch**: Source directory may be incomplete. Verify your PAI source repo is up to date with `cd ~/PAI && git pull`
- **Permission errors**: Ensure you have write access to the target directory
- **Disk space**: Ensure sufficient disk space for the installation

### Shell Profile Not Updated

**Problem:** Environment variables not available after installation

**Solution:**
1. Check which profile was updated: the installer prints the path (e.g., `~/.bashrc`)
2. Source it manually: `source ~/.bashrc`
3. If using a different shell, pass the correct profile via `$SHELL` environment variable or manually copy the exports

### Existing Installation

**Problem:** Running on a system that already has PAI installed

**Solution:** The installer handles this automatically:
- **Fresh install mode** (default): Creates a backup at `~/.claude-BACKUP` before proceeding
- **Update mode** (`--update`): Preserves your customizations and merges settings

If you want to start completely fresh:
```bash
# Back up manually first
cp -r ~/.claude ~/.claude-manual-backup
# Then run a fresh install
bun run src/main.ts
```

### settings.json Conflicts

**Problem:** Settings appear incorrect after installation

**Solution:** The installer uses deep merge for `settings.json` — it adds new keys without removing existing ones. If you have conflicting settings, manually edit:
```bash
# View current settings
cat ~/.claude/settings.json | jq .
```

### Statusline Not Working

**Problem:** No status bar appears in Claude Code after installation

**Solution:**
1. Verify the script exists and is executable:
   ```bash
   ls -la ~/.claude/statusline-command.sh
   ```
2. Test it manually:
   ```bash
   bash ~/.claude/statusline-command.sh
   ```
3. Check `settings.json` has the statusLine config:
   ```bash
   cat ~/.claude/settings.json | jq .statusLine
   ```
   Expected: `{ "type": "command", "command": "..." }`
4. Restart Claude Code

---

## File Summary

After a complete installation, your target directory will contain:

```
~/.claude/
  .env                          # Environment variables
  settings.json                 # Claude Code configuration
  statusline-command.sh         # Statusline script (executable)
  skills/
    CORE/
      SKILL.md                  # Main skill definition (full version)
      Contacts.md               # Contact directory
      CoreStack.md              # Stack preferences
      SYSTEM/                   # System documentation (19+ files)
      USER/                     # Personal customizations (4 subdirs)
      WORK/                     # Work tracking
      Workflows/                # Workflow definitions (4+ files)
      Tools/                    # Tool scripts (4+ files)
      workflows/                # (Step 1 skeleton)
      tools/                    # (Step 1 skeleton)
  hooks/
    *.hook.ts                   # 15 event hooks
    lib/                        # 12 library files
    handlers/                   # 4 handler files
  history/
    sessions/                   # Session history
    learnings/                  # Learning records
    research/                   # Research records
    decisions/                  # Decision records
  tools/                        # Standalone tools
  voice/                        # Voice notification assets
  MEMORY/
    History/
    LEARNING/
      SIGNALS/
        ratings.jsonl           # Rating history
    Signals/
    WORK/
    STATE/
    RESEARCH/
    PAISYSTEMUPDATES/
  Plans/
  Commands/
  Backups/
```
