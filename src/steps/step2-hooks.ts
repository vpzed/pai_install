/**
 * step2-hooks.ts — Step 2: pai-hook-system installation.
 *
 * Copies 15 hooks, 12 libraries, 4 handlers, and 1 tool (TranscriptParser).
 * Registers all hooks in settings.json under the correct event types.
 */

import { join } from "path";
import type { InstallConfig, StepResult } from "../types.js";
import { ensureDir, copyFile } from "../utils/filesystem.js";
import { mergeAndWriteSettings } from "../utils/settings.js";
import * as log from "../utils/logger.js";

/** The 15 hook files to copy. */
const HOOK_FILES = [
  "SecurityValidator.hook.ts",
  "LoadContext.hook.ts",
  "StartupGreeting.hook.ts",
  "CheckVersion.hook.ts",
  "UpdateTabTitle.hook.ts",
  "SetQuestionTab.hook.ts",
  "ExplicitRatingCapture.hook.ts",
  "FormatEnforcer.hook.ts",
  "StopOrchestrator.hook.ts",
  "SessionSummary.hook.ts",
  "QuestionAnswered.hook.ts",
  "AutoWorkCreation.hook.ts",
  "WorkCompletionLearning.hook.ts",
  "ImplicitSentimentCapture.hook.ts",
  "AgentOutputCapture.hook.ts",
];

/** The 12 library files to copy. */
const LIB_FILES = [
  "observability.ts",
  "notifications.ts",
  "identity.ts",
  "paths.ts",
  "time.ts",
  "change-detection.ts",
  "learning-utils.ts",
  "metadata-extraction.ts",
  "recovery-types.ts",
  "response-format.ts",
  "IdealState.ts",
  "TraceEmitter.ts",
];

/** The 4 handler files to copy. */
const HANDLER_FILES = [
  "capture.ts",
  "voice.ts",
  "tab-state.ts",
  "SystemIntegrity.ts",
];

/** Build a hook command string. */
function hookCmd(paiDir: string, filename: string): string {
  // Use ${PAI_DIR} so it resolves at runtime
  return `bun run \${PAI_DIR}/hooks/${filename}`;
}

/** Build the hooks configuration for settings.json. */
function buildHooksConfig(): Record<string, unknown> {
  return {
    hooks: {
      SessionStart: [
        {
          hooks: [
            { type: "command", command: "bun run ${PAI_DIR}/hooks/StartupGreeting.hook.ts" },
            { type: "command", command: "bun run ${PAI_DIR}/hooks/LoadContext.hook.ts" },
            { type: "command", command: "bun run ${PAI_DIR}/hooks/CheckVersion.hook.ts" },
          ],
        },
      ],
      PreToolUse: [
        {
          matcher: "Bash",
          hooks: [
            { type: "command", command: "bun run ${PAI_DIR}/hooks/SecurityValidator.hook.ts" },
          ],
        },
      ],
      UserPromptSubmit: [
        {
          hooks: [
            { type: "command", command: "bun run ${PAI_DIR}/hooks/UpdateTabTitle.hook.ts" },
            { type: "command", command: "bun run ${PAI_DIR}/hooks/SetQuestionTab.hook.ts" },
            { type: "command", command: "bun run ${PAI_DIR}/hooks/ExplicitRatingCapture.hook.ts" },
          ],
        },
      ],
      Stop: [
        {
          hooks: [
            { type: "command", command: "bun run ${PAI_DIR}/hooks/FormatEnforcer.hook.ts" },
            { type: "command", command: "bun run ${PAI_DIR}/hooks/StopOrchestrator.hook.ts" },
            { type: "command", command: "bun run ${PAI_DIR}/hooks/SessionSummary.hook.ts" },
            { type: "command", command: "bun run ${PAI_DIR}/hooks/QuestionAnswered.hook.ts" },
            { type: "command", command: "bun run ${PAI_DIR}/hooks/AutoWorkCreation.hook.ts" },
            { type: "command", command: "bun run ${PAI_DIR}/hooks/WorkCompletionLearning.hook.ts" },
            { type: "command", command: "bun run ${PAI_DIR}/hooks/ImplicitSentimentCapture.hook.ts" },
          ],
        },
      ],
      SubagentStop: [
        {
          hooks: [
            { type: "command", command: "bun run ${PAI_DIR}/hooks/AgentOutputCapture.hook.ts" },
          ],
        },
      ],
    },
  };
}

/** Execute Step 2: Install the hook system. */
export async function install(config: InstallConfig): Promise<StepResult> {
  const result: StepResult = { success: true, filesCreated: [], errors: [] };
  const pd = config.paiDir;
  const hookSrc = join(config.sourceDir, "Packs/pai-hook-system/src");

  // Create directories
  ensureDir(join(pd, "hooks"));
  ensureDir(join(pd, "hooks/lib"));
  ensureDir(join(pd, "hooks/handlers"));
  ensureDir(join(pd, "skills/CORE/Tools"));

  // Copy 15 hook files
  log.info(`Copying ${HOOK_FILES.length} hook files...`);
  for (const file of HOOK_FILES) {
    try {
      await copyFile(join(hookSrc, "hooks", file), join(pd, "hooks", file));
      result.filesCreated.push(join(pd, "hooks", file));
    } catch (e) {
      const msg = `Failed to copy hook: ${file} — ${e}`;
      log.error(msg);
      result.errors.push(msg);
    }
  }
  log.success(`Copied ${HOOK_FILES.length} hook files`);

  // Copy 12 library files
  log.info(`Copying ${LIB_FILES.length} library files...`);
  for (const file of LIB_FILES) {
    try {
      await copyFile(join(hookSrc, "hooks/lib", file), join(pd, "hooks/lib", file));
      result.filesCreated.push(join(pd, "hooks/lib", file));
    } catch (e) {
      const msg = `Failed to copy lib: ${file} — ${e}`;
      log.error(msg);
      result.errors.push(msg);
    }
  }
  log.success(`Copied ${LIB_FILES.length} library files`);

  // Copy 4 handler files
  log.info(`Copying ${HANDLER_FILES.length} handler files...`);
  for (const file of HANDLER_FILES) {
    try {
      await copyFile(
        join(hookSrc, "hooks/handlers", file),
        join(pd, "hooks/handlers", file)
      );
      result.filesCreated.push(join(pd, "hooks/handlers", file));
    } catch (e) {
      const msg = `Failed to copy handler: ${file} — ${e}`;
      log.error(msg);
      result.errors.push(msg);
    }
  }
  log.success(`Copied ${HANDLER_FILES.length} handler files`);

  // Copy TranscriptParser tool
  try {
    await copyFile(
      join(hookSrc, "skills/CORE/Tools/TranscriptParser.ts"),
      join(pd, "skills/CORE/Tools/TranscriptParser.ts")
    );
    result.filesCreated.push(join(pd, "skills/CORE/Tools/TranscriptParser.ts"));
    log.success("Copied TranscriptParser.ts");
  } catch (e) {
    const msg = `Failed to copy TranscriptParser.ts — ${e}`;
    log.error(msg);
    result.errors.push(msg);
  }

  // Register hooks in settings.json
  await mergeAndWriteSettings(pd, buildHooksConfig());
  log.success("Registered hooks in settings.json");

  result.success = result.errors.length === 0;
  return result;
}
