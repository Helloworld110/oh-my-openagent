import color from "picocolors"
import { PUBLISHED_PACKAGE_NAME } from "../../shared"

export const SYMBOLS = {
  check: color.green("\u2713"),
  cross: color.red("\u2717"),
  warn: color.yellow("\u26A0"),
  info: color.blue("\u2139"),
  arrow: color.cyan("\u2192"),
  bullet: color.dim("\u2022"),
  skip: color.dim("\u25CB"),
} as const

export const STATUS_COLORS = {
  pass: color.green,
  fail: color.red,
  warn: color.yellow,
  skip: color.dim,
} as const

export const CHECK_IDS = {
  SYSTEM: "system",
  CONFIG: "config",
  TOOLS: "tools",
  MODELS: "models",
} as const

export const CHECK_NAMES: Record<string, string> = {
  [CHECK_IDS.SYSTEM]: "System",
  [CHECK_IDS.CONFIG]: "Configuration",
  [CHECK_IDS.TOOLS]: "Tools",
  [CHECK_IDS.MODELS]: "Models",
} as const

export { EXIT_CODES } from "../../shared/signals"

export const MIN_OPENCODE_VERSION = "1.4.0"

export const PACKAGE_NAME = PUBLISHED_PACKAGE_NAME

export const OPENCODE_BINARIES = ["opencode", "opencode-desktop"] as const
