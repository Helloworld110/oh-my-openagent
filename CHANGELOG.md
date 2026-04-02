# Changelog

All notable changes to oh-my-opencode will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- **Experimental OpenCode LSP Integration**: New `lsp.useOpenCodeExperimental` config option to use OpenCode's built-in unified LSP tool instead of custom implementations
  - When enabled, `lsp_goto_definition` and `lsp_find_references` are replaced by OpenCode's `lsp` tool
  - Gains hover, implementation search, and call hierarchy features
  - `lsp_diagnostics`, `lsp_symbols`, `lsp_prepare_rename`, and `lsp_rename` remain available
  - Default: `false` (safe rollout)
  - See [migration guide](docs/migration/opencode-lsp.md) for details

### Deprecated
- **Custom LSP Tools (Gradual Deprecation)**: `lsp_goto_definition` and `lsp_find_references` will be fully removed in v3.17.0
  - These tools are replaced by OpenCode's unified LSP tool when `lsp.useOpenCodeExperimental: true`
  - **Timeline**:
    - v3.15.0: Feature flag available (default OFF)
    - v3.16.0: Feature flag default changes to ON
    - v3.17.0: Custom implementations fully removed
  - **Action Required**: Test with `lsp.useOpenCodeExperimental: true` and report any issues
  - **Rollback**: Set `lsp.useOpenCodeExperimental: false` to keep using custom tools until v3.17.0
