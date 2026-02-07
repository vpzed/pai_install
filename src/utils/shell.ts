/**
 * shell.ts — Shell profile detection and environment variable management.
 *
 * Detects .bashrc vs .zshrc, adds PAI exports idempotently.
 */

import { join } from "path";
import { fileExists } from "./filesystem.js";

const PAI_CONFIG_MARKER = "# PAI Configuration (added by PAI installer)";

/** Detect the user's shell profile path. */
export function detectShellProfile(): string {
  const home = process.env.HOME!;
  const shell = process.env.SHELL || "/bin/bash";

  if (shell.includes("zsh")) {
    return join(home, ".zshrc");
  }
  return join(home, ".bashrc");
}

/** Check if the shell profile already has PAI configuration. */
export async function hasExistingPAIConfig(profilePath: string): Promise<boolean> {
  if (!fileExists(profilePath)) return false;
  const content = await Bun.file(profilePath).text();
  return content.includes(PAI_CONFIG_MARKER);
}

/**
 * Add PAI environment exports to the shell profile.
 * Idempotent — won't add if the marker is already present.
 */
export async function addEnvExports(
  profilePath: string,
  exports: Record<string, string>
): Promise<boolean> {
  if (await hasExistingPAIConfig(profilePath)) {
    return false; // Already configured
  }

  const lines = [
    "",
    PAI_CONFIG_MARKER,
    ...Object.entries(exports).map(
      ([key, value]) => `export ${key}="${value}"`
    ),
    "",
  ];

  const existing = fileExists(profilePath)
    ? await Bun.file(profilePath).text()
    : "";

  await Bun.write(profilePath, existing + lines.join("\n"));
  return true;
}
