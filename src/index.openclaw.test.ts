import { beforeEach, describe, expect, it, mock } from "bun:test"

const initializeOpenClaw = mock(async () => true)
const stopReplyListener = mock(async () => ({ success: true, message: "stopped" }))
const createTools = mock(async () => {
  throw new Error("createTools failed")
})

mock.module("./cli/config-manager/config-context", () => ({
  initConfigContext: mock(() => {}),
}))

mock.module("./create-hooks", () => ({
  createHooks: mock(() => ({
    disposeHooks: mock(() => {}),
  })),
}))

mock.module("./create-managers", () => ({
  createManagers: mock(() => ({
    backgroundManager: { shutdown: mock(async () => {}) },
    skillMcpManager: { disconnectAll: mock(async () => {}) },
  })),
}))

mock.module("./create-runtime-tmux-config", () => ({
  createRuntimeTmuxConfig: mock(() => ({ enabled: false })),
  isTmuxIntegrationEnabled: mock(() => false),
}))

mock.module("./create-tools", () => ({
  createTools,
}))

mock.module("./openclaw/index", () => ({
  initializeOpenClaw,
  stopReplyListener,
}))

mock.module("./plugin-interface", () => ({
  createPluginInterface: mock(() => ({ event: mock(async () => {}) })),
}))

mock.module("./plugin-dispose", () => ({
  createPluginDispose: mock(() => mock(async () => {})),
}))

mock.module("./plugin-config", () => ({
  loadPluginConfig: mock(() => ({
    openclaw: {
      enabled: true,
      gateways: {},
      hooks: {},
      replyListener: { telegramBotToken: "token" },
    },
    disabled_hooks: [],
    experimental: {},
  })),
}))

mock.module("./plugin-state", () => ({
  createModelCacheState: mock(() => ({})),
}))

mock.module("./shared/first-message-variant", () => ({
  createFirstMessageVariantGate: mock(() => ({
    markSessionCreated: mock(() => {}),
    clear: mock(() => {}),
  })),
}))

mock.module("./shared", () => ({
  injectServerAuthIntoClient: mock(() => {}),
  log: mock(() => {}),
  logLegacyPluginStartupWarning: mock(() => {}),
}))

mock.module("./shared/external-plugin-detector", () => ({
  detectExternalSkillPlugin: mock(() => ({ detected: false, pluginName: undefined })),
  getSkillPluginConflictWarning: mock(() => ""),
}))

mock.module("./tools/lsp/client", () => ({
  lspManager: { stopAll: mock(async () => {}) },
}))

mock.module("./tools", () => ({
  startTmuxCheck: mock(() => {}),
}))

describe("OhMyOpenCodePlugin OpenClaw startup cleanup", () => {
  beforeEach(() => {
    initializeOpenClaw.mockImplementation(async () => true)
    initializeOpenClaw.mockClear()
    stopReplyListener.mockClear()
    createTools.mockClear()
  })

  it("stops the reply listener if startup fails after OpenClaw initialization", async () => {
    const { default: OhMyOpenCodePlugin } = await import("./index")

    return expect(
      OhMyOpenCodePlugin({
        directory: "/tmp/project",
        client: {},
      } as never),
    ).rejects.toThrow("createTools failed")
  })

  it("cleans up the reply listener when startup fails after initialization", async () => {
    const { default: OhMyOpenCodePlugin } = await import("./index")

    try {
      await OhMyOpenCodePlugin({
        directory: "/tmp/project",
        client: {},
      } as never)
      throw new Error("expected startup failure")
    } catch (error) {
      expect(error).toBeInstanceOf(Error)
      expect((error as Error).message).toBe("createTools failed")
    }

    expect(initializeOpenClaw).toHaveBeenCalledTimes(1)
    expect(stopReplyListener).toHaveBeenCalledTimes(1)
  })

  it("does not stop the reply listener when startup fails without starting it", async () => {
    initializeOpenClaw.mockImplementation(async () => false)
    const { default: OhMyOpenCodePlugin } = await import("./index")

    await expect(
      OhMyOpenCodePlugin({
        directory: "/tmp/project",
        client: {},
      } as never),
    ).rejects.toThrow("createTools failed")

    expect(initializeOpenClaw).toHaveBeenCalledTimes(1)
    expect(stopReplyListener).toHaveBeenCalledTimes(0)
  })
})
