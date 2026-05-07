import { afterAll, beforeAll, describe, expect, mock, test } from "bun:test"
import { mkdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import * as os from "node:os"
import { tmpdir } from "node:os"
import { join } from "node:path"

const originalHomedir = os.homedir.bind(os)
let mockedHomeDir = ""
let moduleImportCounter = 0
let resolvePromptAppend: typeof import("./resolve-file-uri").resolvePromptAppend

mock.module("node:os", () => ({
  ...os,
  homedir: () => mockedHomeDir || originalHomedir(),
}))

describe("resolvePromptAppend", () => {
  const fixtureRoot = join(tmpdir(), `resolve-file-uri-${Date.now()}`)
  const configDir = join(fixtureRoot, "config")
  const homeFixtureRoot = join(fixtureRoot, "home")
  const homeFixtureDir = join(homeFixtureRoot, "fixture-home")

  const absoluteFilePath = join(fixtureRoot, "absolute.txt")
  const relativeFilePath = join(configDir, "relative.txt")
  const spacedFilePath = join(fixtureRoot, "with space.txt")
  const homeFilePath = join(homeFixtureDir, "home.txt")
  const escapedFilePath = join(fixtureRoot, "escaped.txt")

  beforeAll(async () => {
    mockedHomeDir = homeFixtureRoot
    mkdirSync(fixtureRoot, { recursive: true })
    mkdirSync(configDir, { recursive: true })
    mkdirSync(homeFixtureDir, { recursive: true })

    writeFileSync(absoluteFilePath, "absolute-content", "utf8")
    writeFileSync(relativeFilePath, "relative-content", "utf8")
    writeFileSync(spacedFilePath, "encoded-content", "utf8")
    writeFileSync(homeFilePath, "home-content", "utf8")
    writeFileSync(escapedFilePath, "escaped-content", "utf8")

    moduleImportCounter += 1
    ;({ resolvePromptAppend } = await import(`./resolve-file-uri?test=${moduleImportCounter}`))
  })

  afterAll(() => {
    rmSync(fixtureRoot, { recursive: true, force: true })
    mock.restore()
  })

  test("returns non-file URI strings unchanged", () => {
    expect(resolvePromptAppend("append this text")).toBe("append this text")
  })

  test("resolves absolute file URI to file contents", () => {
    expect(resolvePromptAppend(`file://${absoluteFilePath}`, fixtureRoot))
      .toBe("absolute-content")
  })

  test("resolves absolute file URI regardless of project boundary", () => {
    expect(resolvePromptAppend(`file://${absoluteFilePath}`, configDir))
      .toBe("absolute-content")
  })

  test("resolves relative file URI using configDir", () => {
    expect(resolvePromptAppend("file://./relative.txt", configDir))
      .toBe("relative-content")
  })

  test("resolves home directory URI path", () => {
    expect(resolvePromptAppend(`file://${homeFilePath}`))
      .toBe("home-content")
  })

  test("resolves percent-encoded URI path", () => {
    expect(resolvePromptAppend(`file://${encodeURIComponent(spacedFilePath)}`, fixtureRoot))
      .toBe("encoded-content")
  })

  test("returns warning for malformed percent-encoding", () => {
    expect(resolvePromptAppend("file://%E0%A4%A"))
      .toContain("[WARNING: Malformed file URI")
  })

  test("returns warning when file does not exist", () => {
    expect(resolvePromptAppend("file://./missing.txt", configDir))
      .toContain("[WARNING: Could not resolve file URI")
  })

  test("rejection warning explains the project boundary restriction (issue #3554)", () => {
    //#given
    const input = `file://${absoluteFilePath}`

    //#when
    const resolved = resolvePromptAppend(input, configDir)

    //#then
    expect(resolved).toContain("[WARNING: Path rejected:")
    expect(resolved).toMatch(/outside project root/i)
  })
})
