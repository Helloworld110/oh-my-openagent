import { z } from "zod"

export const LspConfigSchema = z.object({
  /** Use OpenCode's experimental unified LSP tool instead of oh-my-opencode's custom tools.
   * When enabled: drops lsp_goto_definition, lsp_find_references, lsp_symbols (document scope)
   * and delegates to OpenCode's built-in `lsp` tool.
   * Note: lsp_diagnostics, lsp_prepare_rename, lsp_rename are always kept regardless of this flag.
   * Note: lsp_symbols (workspace scope with query) is also kept because OpenCode's workspaceSymbol
   * hardcodes an empty query string, losing name-based search capability.
   * Default: false (safe rollout)
   */
  useOpenCodeExperimental: z.boolean().default(false),
})

export type LspConfig = z.infer<typeof LspConfigSchema>
