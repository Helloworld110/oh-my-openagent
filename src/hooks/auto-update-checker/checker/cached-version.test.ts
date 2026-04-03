import { afterEach, describe, expect, it } from "bun:test"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"

const originalOpencodeConfigDir = process.env.OPENCODE_CONFIG_DIR
const originalXdgCacheHome = process.env.XDG_CACHE_HOME
const temporaryDirectories: string[] = []

function createTemporaryDirectory(prefix: string): string {
  const directory = mkdtempSync(join(tmpdir(), prefix))
  temporaryDirectories.push(directory)
  return directory
}

function writeJson(
  filePath: string,
  value: Record<string, string | Record<string, string>>
): void {
  mkdirSync(dirname(filePath), { recursive: true })
  writeFileSync(filePath, JSON.stringify(value), "utf-8")
}

afterEach(() => {
  if (originalOpencodeConfigDir === undefined) {
    delete process.env.OPENCODE_CONFIG_DIR
  } else {
    process.env.OPENCODE_CONFIG_DIR = originalOpencodeConfigDir
  }

  if (originalXdgCacheHome === undefined) {
    delete process.env.XDG_CACHE_HOME
  } else {
    process.env.XDG_CACHE_HOME = originalXdgCacheHome
  }

  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

describe("getCachedVersion", () => {
  it("returns the canonical config-dir install version when cache metadata is missing", async () => {
    // #given canonical install exists only in the config directory
    const configDir = createTemporaryDirectory("omo-config-version-")
    const cacheHome = createTemporaryDirectory("omo-cache-version-")
    process.env.OPENCODE_CONFIG_DIR = configDir
    process.env.XDG_CACHE_HOME = cacheHome

    writeJson(join(configDir, "node_modules", "oh-my-openagent", "package.json"), {
      name: "oh-my-opencode",
      version: "3.14.0",
    })

    // #when current version is resolved
    const { getCachedVersion } = await import(`./cached-version?config-dir-${Date.now()}`)
    const version = getCachedVersion()

    // #then it uses the config-dir install
    expect(version).toBe("3.14.0")
  })

  it("returns the legacy cache-dir install version when only cache metadata exists", async () => {
    // #given legacy install exists only in the cache directory
    const configDir = createTemporaryDirectory("omo-config-legacy-")
    const cacheHome = createTemporaryDirectory("omo-cache-legacy-")
    const cacheDir = join(cacheHome, "opencode")
    process.env.OPENCODE_CONFIG_DIR = configDir
    process.env.XDG_CACHE_HOME = cacheHome

    writeJson(join(cacheDir, "node_modules", "oh-my-opencode", "package.json"), {
      name: "oh-my-opencode",
      version: "3.13.1",
    })

    // #when current version is resolved
    const { getCachedVersion } = await import(`./cached-version?cache-dir-${Date.now()}`)
    const version = getCachedVersion()

    // #then it falls back to the cache-dir install
    expect(version).toBe("3.13.1")
  })
})
