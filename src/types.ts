/**
 * types.ts — Shared type definitions for the PAI installer.
 */

/** Configuration gathered from user prompts, passed to every step. */
export interface InstallConfig {
  /** Target PAI directory (e.g. /home/user/.claude) */
  paiDir: string;
  /** User's real name */
  userName: string;
  /** Name for the DA (AI assistant) */
  daName: string;
  /** IANA timezone string */
  timeZone: string;
  /** Optional ElevenLabs API key for voice */
  elevenLabsApiKey?: string;
  /** Optional ElevenLabs voice ID */
  elevenLabsVoiceId?: string;
  /** Root of PAI source tree (e.g. /home/vpz/PAI) */
  sourceDir: string;
  /** Path to user's shell profile (.bashrc / .zshrc) */
  shellProfile: string;
  /** True if updating an existing installation */
  isUpdate: boolean;
}

/** Result returned by each step's install() function. */
export interface StepResult {
  success: boolean;
  filesCreated: string[];
  errors: string[];
}

/** A single verification check result. */
export interface VerifyCheck {
  name: string;
  passed: boolean;
  detail?: string;
}

/** Result returned by each step's verify() function. */
export interface VerifyResult {
  success: boolean;
  checks: VerifyCheck[];
}

/** A dependency to check before installation begins. */
export interface DependencyCheck {
  name: string;
  command: string;
  required: boolean;
  purpose: string;
}
