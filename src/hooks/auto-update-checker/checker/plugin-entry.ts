import * as fs from "node:fs"
import { LEGACY_PLUGIN_NAME, PLUGIN_NAME } from "../../../shared"
import type { OpencodeConfig } from "../types"
import { getConfigPaths } from "./config-paths"
import { stripJsonComments } from "./jsonc-strip"

export interface PluginEntryInfo {
  entry: string
  isPinned: boolean
  pinnedVersion: string | null
  configPath: string
}

const EXACT_SEMVER_REGEX = /^\d+\.\d+\.\d+(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?(\+[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$/

export function findPluginEntry(directory: string): PluginEntryInfo | null {
  for (const configPath of getConfigPaths(directory)) {
    try {
      if (!fs.existsSync(configPath)) continue
      const content = fs.readFileSync(configPath, "utf-8")
      const config = JSON.parse(stripJsonComments(content)) as OpencodeConfig
      const plugins = config.plugin ?? []

      for (const entry of plugins) {
        if (entry === PLUGIN_NAME || entry === LEGACY_PLUGIN_NAME) {
          return { entry, isPinned: false, pinnedVersion: null, configPath }
        }
        if (entry.startsWith(`${PLUGIN_NAME}@`) || entry.startsWith(`${LEGACY_PLUGIN_NAME}@`)) {
          const prefix = entry.startsWith(`${PLUGIN_NAME}@`) ? PLUGIN_NAME : LEGACY_PLUGIN_NAME
          const pinnedVersion = entry.slice(prefix.length + 1)
          const isPinned = EXACT_SEMVER_REGEX.test(pinnedVersion.trim())
          return { entry, isPinned, pinnedVersion, configPath }
        }
      }
    } catch {
      continue
    }
  }

  return null
}
