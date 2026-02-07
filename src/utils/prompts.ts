/**
 * prompts.ts — Interactive user prompts via readline.
 *
 * Provides ask(), askWithDefault(), askYesNo(), and timezone validation.
 */

import { createInterface, type Interface } from "readline";

let rl: Interface | null = null;

/** Get or create the shared readline interface. */
function getRL(): Interface {
  if (!rl) {
    rl = createInterface({
      input: process.stdin,
      output: process.stdout,
    });
  }
  return rl;
}

/** Close the readline interface. Call when done with all prompts. */
export function closePrompts(): void {
  rl?.close();
  rl = null;
}

/** Ask a question and return the user's input. */
export function ask(question: string): Promise<string> {
  return new Promise((resolve) => {
    getRL().question(question, (answer) => resolve(answer.trim()));
  });
}

/** Ask with a default value shown in brackets. */
export async function askWithDefault(question: string, defaultValue: string): Promise<string> {
  const answer = await ask(`${question} [${defaultValue}]: `);
  return answer || defaultValue;
}

/** Ask a yes/no question. Returns boolean. */
export async function askYesNo(question: string, defaultYes = true): Promise<boolean> {
  const hint = defaultYes ? "[Y/n]" : "[y/N]";
  const answer = await ask(`${question} ${hint}: `);
  if (!answer) return defaultYes;
  return answer.toLowerCase().startsWith("y");
}

/** Validate an IANA timezone string. */
export function isValidTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Detect the system timezone. */
export function detectTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}
