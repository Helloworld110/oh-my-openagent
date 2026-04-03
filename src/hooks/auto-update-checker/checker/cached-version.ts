import * as fs from "node:fs"
import * as path from "node:path"
import { fileURLToPath } from "node:url"
import { getOpenCodeCacheDir, getOpenCodeConfigPaths, LEGACY_PLUGIN_NAME, PLUGIN_NAME } from "../../../shared"
import { log } from "../../../shared/logger"
import type { PackageJson } from "../types"
import { INSTALLED_PACKAGE_JSON } from "../constants"
import { findPackageJsonUp } from "./package-json-locator"

const KNOWN_PACKAGE_NAMES = [PLUGIN_NAME, LEGACY_PLUGIN_NAME] as const

function readVersionFromPackageJson(filePath: string): string | null {
  if (!fs.existsSync(filePath)) return null

  try {
    const content = fs.readFileSync(filePath, "utf-8")
    const pkg = JSON.parse(content) as PackageJson
    return pkg.version ?? null
  } catch {
    return null
  }
}

function getInstalledPackageJsonCandidates(): string[] {
  const configPaths = getOpenCodeConfigPaths({ binary: "opencode" })
  const cacheDir = getOpenCodeCacheDir()

  return [
    INSTALLED_PACKAGE_JSON,
    ...KNOWN_PACKAGE_NAMES.map((packageName) =>
      path.join(configPaths.configDir, "node_modules", packageName, "package.json")
    ),
    ...KNOWN_PACKAGE_NAMES.map((packageName) =>
      path.join(cacheDir, "node_modules", packageName, "package.json")
    ),
  ]
}

export function getCachedVersion(): string | null {
  for (const packageJsonPath of getInstalledPackageJsonCandidates()) {
    const version = readVersionFromPackageJson(packageJsonPath)
    if (version) return version
  }

  try {
    const currentDir = path.dirname(fileURLToPath(import.meta.url))
    const pkgPath = findPackageJsonUp(currentDir)
    if (pkgPath) {
      const content = fs.readFileSync(pkgPath, "utf-8")
      const pkg = JSON.parse(content) as PackageJson
      if (pkg.version) return pkg.version
    }
  } catch (err) {
    log("[auto-update-checker] Failed to resolve version from current directory:", err)
  }

  try {
    const execDir = path.dirname(fs.realpathSync(process.execPath))
    const pkgPath = findPackageJsonUp(execDir)
    if (pkgPath) {
      const content = fs.readFileSync(pkgPath, "utf-8")
      const pkg = JSON.parse(content) as PackageJson
      if (pkg.version) return pkg.version
    }
  } catch (err) {
    log("[auto-update-checker] Failed to resolve version from execPath:", err)
  }

  return null
}
