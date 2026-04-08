export type OpenClawEventInput = {
  event: {
    type: string
    properties?: unknown
  }
}

export function getOpenClawSessionID(input: OpenClawEventInput): string | undefined {
  const properties = input.event.properties
  if (properties && typeof properties === "object") {
    const directSessionID = (properties as Record<string, unknown>).sessionID
    if (typeof directSessionID === "string") return directSessionID

    const info = (properties as Record<string, unknown>).info
    if (info && typeof info === "object") {
      const infoRecord = info as Record<string, unknown>
      if (typeof infoRecord.sessionID === "string") return infoRecord.sessionID
      if (typeof infoRecord.id === "string") return infoRecord.id
    }
  }

  return undefined
}

export function getOpenClawEventNames(eventType: string): string[] {
  if (eventType === "session.deleted") {
    return ["session.deleted", "session-end"]
  }

  return [eventType]
}
