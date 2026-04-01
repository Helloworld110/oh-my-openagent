import { describe, expect, test } from "bun:test"
import { LspConfigSchema } from "./lsp-config"
import { createLspTools } from "../../tools"

describe("LspConfigSchema", () => {
  test("defaults useOpenCodeExperimental to false", () => {
    //#given
    const input = {}

    //#when
    const result = LspConfigSchema.parse(input)

    //#then
    expect(result.useOpenCodeExperimental).toBe(false)
  })

  test("accepts useOpenCodeExperimental: true", () => {
    //#given
    const input = { useOpenCodeExperimental: true }

    //#when
    const result = LspConfigSchema.parse(input)

    //#then
    expect(result.useOpenCodeExperimental).toBe(true)
  })

  test("accepts useOpenCodeExperimental: false explicitly", () => {
    //#given
    const input = { useOpenCodeExperimental: false }

    //#when
    const result = LspConfigSchema.parse(input)

    //#then
    expect(result.useOpenCodeExperimental).toBe(false)
  })
})

describe("createLspTools", () => {
  test("returns all 6 tools when flag is false", () => {
    //#given
    const useExperimental = false

    //#when
    const tools = createLspTools(useExperimental)
    const keys = Object.keys(tools)

    //#then
    expect(keys).toContain("lsp_goto_definition")
    expect(keys).toContain("lsp_find_references")
    expect(keys).toContain("lsp_symbols")
    expect(keys).toContain("lsp_diagnostics")
    expect(keys).toContain("lsp_prepare_rename")
    expect(keys).toContain("lsp_rename")
    expect(keys).toHaveLength(6)
  })

  test("omits goto_definition and find_references when flag is true", () => {
    //#given
    const useExperimental = true

    //#when
    const tools = createLspTools(useExperimental)
    const keys = Object.keys(tools)

    //#then
    expect(keys).not.toContain("lsp_goto_definition")
    expect(keys).not.toContain("lsp_find_references")
  })

  test("keeps diagnostics, symbols, prepare_rename, rename when flag is true", () => {
    //#given
    const useExperimental = true

    //#when
    const tools = createLspTools(useExperimental)
    const keys = Object.keys(tools)

    //#then
    expect(keys).toContain("lsp_symbols")
    expect(keys).toContain("lsp_diagnostics")
    expect(keys).toContain("lsp_prepare_rename")
    expect(keys).toContain("lsp_rename")
    expect(keys).toHaveLength(4)
  })
})
