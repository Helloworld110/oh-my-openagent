import * as fs from "node:fs"
import * as path from "node:path"
import { fileURLToPath } from "node:url"
import { log } from "../../../shared/logger"
import type { PackageJson } from "../types"
import { INSTALLED_PACKAGE_JSON_CANDIDATES } from "../constants"
import { findPackageJsonUp } from "./package-json-locator"

interface CachedVersionOptions {
  packageJsonCandidates?: readonly string[]
  findPackageJson?: (startPath: string) => string | null
  currentDir?: string | null
  execDir?: string | null
}

function readPackageVersion(packageJsonPath: string): string | null {
  const content = fs.readFileSync(packageJsonPath, "utf-8")
  const pkg = JSON.parse(content) as PackageJson
  return pkg.version ?? null
}

export function getCachedVersion(options: CachedVersionOptions = {}): string | null {
  const packageJsonCandidates = options.packageJsonCandidates ?? INSTALLED_PACKAGE_JSON_CANDIDATES
  const findPackageJson = options.findPackageJson ?? findPackageJsonUp

  for (const candidate of packageJsonCandidates) {
    try {
      if (fs.existsSync(candidate)) {
        return readPackageVersion(candidate)
      }
    } catch {
      // ignore; try next candidate
    }
  }

  try {
    const currentDir = options.currentDir === undefined ? path.dirname(fileURLToPath(import.meta.url)) : options.currentDir
    if (currentDir) {
      const pkgPath = findPackageJson(currentDir)
      if (pkgPath) {
        return readPackageVersion(pkgPath)
      }
    }
  } catch (err) {
    log("[auto-update-checker] Failed to resolve version from current directory:", err)
  }

  try {
    const execDir = options.execDir === undefined ? path.dirname(fs.realpathSync(process.execPath)) : options.execDir
    if (execDir) {
      const pkgPath = findPackageJson(execDir)
      if (pkgPath) {
        return readPackageVersion(pkgPath)
      }
    }
  } catch (err) {
    log("[auto-update-checker] Failed to resolve version from execPath:", err)
  }

  return null
}
