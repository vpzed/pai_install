/**
 * logger.ts — Colored console output helpers for the installer.
 *
 * Uses ANSI escape codes for color. No external dependencies.
 */

const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";
const GREEN = "\x1b[32m";
const RED = "\x1b[31m";
const YELLOW = "\x1b[33m";
const CYAN = "\x1b[36m";
const DIM = "\x1b[2m";

/** Print a prominent step header. */
export function stepHeader(step: number, name: string): void {
  const line = "═".repeat(60);
  console.log(`\n${CYAN}${BOLD}${line}${RESET}`);
  console.log(`${CYAN}${BOLD}  STEP ${step}: ${name}${RESET}`);
  console.log(`${CYAN}${BOLD}${line}${RESET}\n`);
}

/** Print a section header within a step. */
export function sectionHeader(title: string): void {
  console.log(`\n${BOLD}── ${title} ──${RESET}\n`);
}

/** Print a success message with green checkmark. */
export function success(msg: string): void {
  console.log(`  ${GREEN}✓${RESET} ${msg}`);
}

/** Print an error message with red X. */
export function error(msg: string): void {
  console.log(`  ${RED}✗${RESET} ${msg}`);
}

/** Print a warning message with yellow triangle. */
export function warn(msg: string): void {
  console.log(`  ${YELLOW}⚠${RESET} ${msg}`);
}

/** Print an informational message. */
export function info(msg: string): void {
  console.log(`  ${DIM}${msg}${RESET}`);
}

/** Print the installer banner. */
export function banner(): void {
  console.log(`
${CYAN}${BOLD}╔═══════════════════════════════════════════════════════╗
║                                                       ║
║   ██████╗  █████╗ ██╗    ██╗███╗   ██╗███████╗████████╗║
║   ██╔══██╗██╔══██╗██║    ██║████╗  ██║██╔════╝╚══██╔══╝║
║   ██████╔╝███████║██║    ██║██╔██╗ ██║███████╗   ██║   ║
║   ██╔═══╝ ██╔══██║██║    ██║██║╚██╗██║╚════██║   ██║   ║
║   ██║     ██║  ██║██║    ██║██║ ╚████║███████║   ██║   ║
║   ╚═╝     ╚═╝  ╚═╝╚═╝    ╚═╝╚═╝  ╚═══╝╚══════╝   ╚═╝   ║
║                                                       ║
║          PAI v2.5 Foundation Installer (Linux)        ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝${RESET}
`);
}
