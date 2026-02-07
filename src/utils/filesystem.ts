/**
 * filesystem.ts — File and directory helpers using Bun APIs.
 *
 * All operations use Bun-native APIs where possible.
 * copyFile uses Bun.file().arrayBuffer() to preserve binary content.
 */

import { existsSync, mkdirSync, readdirSync, statSync } from "fs";
import { join, dirname } from "path";

/** Create directory and all parents if they don't exist. */
export function ensureDir(path: string): void {
  if (!existsSync(path)) {
    mkdirSync(path, { recursive: true });
  }
}

/** Check if a file exists. */
export function fileExists(path: string): boolean {
  return existsSync(path);
}

/** Check if a directory exists. */
export function dirExists(path: string): boolean {
  return existsSync(path) && statSync(path).isDirectory();
}

/** Copy a single file, creating parent directories as needed. */
export async function copyFile(src: string, dest: string): Promise<void> {
  ensureDir(dirname(dest));
  const content = await Bun.file(src).arrayBuffer();
  await Bun.write(dest, content);
}

/** Copy a file only if the destination doesn't already exist. */
export async function copyFileIfNotExists(src: string, dest: string): Promise<boolean> {
  if (fileExists(dest)) {
    return false;
  }
  await copyFile(src, dest);
  return true;
}

/**
 * Recursively copy a directory tree.
 * If skipExisting is true, won't overwrite existing files.
 */
export async function copyDirectory(
  src: string,
  dest: string,
  skipExisting = false
): Promise<string[]> {
  ensureDir(dest);
  const copied: string[] = [];
  const entries = readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = join(src, entry.name);
    const destPath = join(dest, entry.name);

    if (entry.isDirectory()) {
      const subCopied = await copyDirectory(srcPath, destPath, skipExisting);
      copied.push(...subCopied);
    } else {
      if (skipExisting && fileExists(destPath)) {
        continue;
      }
      await copyFile(srcPath, destPath);
      copied.push(destPath);
    }
  }

  return copied;
}

/** Set a file as executable (chmod +x). */
export async function setExecutable(path: string): Promise<void> {
  const proc = Bun.spawn(["chmod", "+x", path]);
  await proc.exited;
}

/** Get file size in bytes, or 0 if not found. */
export function getFileSize(path: string): number {
  try {
    return statSync(path).size;
  } catch {
    return 0;
  }
}

/** Count files matching a glob pattern in a directory. */
export function countFiles(dir: string, extension: string): number {
  if (!dirExists(dir)) return 0;
  try {
    return readdirSync(dir).filter((f) => f.endsWith(extension)).length;
  } catch {
    return 0;
  }
}

/**
 * Check if a directory is "empty" (no user-created content).
 * A directory with only README.md files in it and its subdirs is considered empty.
 */
export function isDirEffectivelyEmpty(dir: string): boolean {
  if (!dirExists(dir)) return true;
  try {
    const entries = readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (!isDirEffectivelyEmpty(join(dir, entry.name))) return false;
      } else if (entry.name !== "README.md") {
        return false;
      }
    }
    return true;
  } catch {
    return true;
  }
}
