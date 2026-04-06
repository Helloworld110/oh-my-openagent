import { describe, expect, it } from "bun:test"

import { getOpenClawEventNames, getOpenClawSessionID } from "./openclaw-event"

describe("openclaw event helpers", () => {
  it("extracts the session id from session.created info", () => {
    expect(
      getOpenClawSessionID({
        event: {
          type: "session.created",
          properties: {
            info: {
              id: "ses_created",
            },
          },
        },
      }),
    ).toBe("ses_created")
  })

  it("extracts the direct session id when present on properties", () => {
    expect(
      getOpenClawSessionID({
        event: {
          type: "session.status",
          properties: {
            sessionID: "ses_status",
          },
        },
      }),
    ).toBe("ses_status")
  })

  it("adds the session-end alias for session.deleted", () => {
    expect(getOpenClawEventNames("session.deleted")).toEqual([
      "session.deleted",
      "session-end",
    ])
  })

  it("preserves non-deletion event names as-is", () => {
    expect(getOpenClawEventNames("session.idle")).toEqual(["session.idle"])
  })
})
