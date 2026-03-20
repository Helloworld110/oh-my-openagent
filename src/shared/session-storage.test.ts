import { describe, it, expect, beforeAll, afterAll } from "bun:test"
import { mkdirSync, writeFileSync, rmSync, existsSync } from "node:fs"
import { join } from "node:path"
import { tmpdir } from "node:os"
import { createSessionStorage } from "./session-storage"

const testDir = join(tmpdir(), "session-storage-test-" + Date.now())

beforeAll(() => {
	mkdirSync(testDir, { recursive: true })
})

afterAll(() => {
	rmSync(testDir, { recursive: true, force: true })
})

describe("createSessionStorage", () => {
	describe("#given plain JSON state (no serialize/deserialize)", () => {
		interface SimpleState {
			sessionID: string
			value: number
		}

		const storageDir = join(testDir, "simple")
		const storage = createSessionStorage<SimpleState>({
			storageDir,
		})

		it("#then round-trips write and read correctly", () => {
			const state: SimpleState = { sessionID: "s1", value: 42 }
			storage.save("s1", state)
			const loaded = storage.load("s1")
			expect(loaded).toEqual(state)
		})

		it("#then returns null when file does not exist", () => {
			const loaded = storage.load("nonexistent")
			expect(loaded).toBeNull()
		})

		it("#then clears the file", () => {
			storage.save("s2", { sessionID: "s2", value: 1 })
			storage.clear("s2")
			expect(storage.load("s2")).toBeNull()
		})

		it("#then returns null on corrupted JSON", () => {
			mkdirSync(join(testDir, "corrupted"), { recursive: true })
			const corruptedStorage = createSessionStorage<SimpleState>({
				storageDir: join(testDir, "corrupted"),
			})
			writeFileSync(
				join(testDir, "corrupted", "bad.json"),
				"not valid json{{{",
			)
			expect(corruptedStorage.load("bad")).toBeNull()
		})
	})

	describe("#given defaultValue provided", () => {
		const storageDir = join(testDir, "with-default")

		it("#then returns cloned defaultValue when file does not exist", () => {
			const storage = createSessionStorage<Set<string>, string[]>({
				storageDir,
				defaultValue: new Set(),
				serialize: (state) => [...state],
				deserialize: (data) => new Set(data),
			})

			const result1 = storage.load("missing1")
			const result2 = storage.load("missing2")

			expect(result1).toEqual(new Set())
			expect(result2).toEqual(new Set())
			// Must be different instances (structuredClone)
			result1.add("mutated")
			expect(result2.has("mutated")).toBe(false)
		})

		it("#then returns cloned defaultValue on corrupted JSON", () => {
			mkdirSync(join(testDir, "default-corrupted"), { recursive: true })
			const storage = createSessionStorage<Set<string>, string[]>({
				storageDir: join(testDir, "default-corrupted"),
				defaultValue: new Set(),
				serialize: (state) => [...state],
				deserialize: (data) => new Set(data),
			})
			writeFileSync(
				join(testDir, "default-corrupted", "bad.json"),
				"<<<invalid>>>",
			)
			expect(storage.load("bad")).toEqual(new Set())
		})
	})

	describe("#given custom serialize/deserialize (Set↔Array)", () => {
		const storageDir = join(testDir, "set-array")

		interface SerializedData {
			sessionID: string
			items: string[]
			updatedAt: number
		}

		const storage = createSessionStorage<Set<string>, SerializedData>({
			storageDir,
			defaultValue: new Set(),
			serialize: (state, sessionID) => ({
				sessionID,
				items: [...state],
				updatedAt: Date.now(),
			}),
			deserialize: (data) => new Set(data.items),
		})

		it("#then round-trips Set through Array serialization", () => {
			const original = new Set(["a", "b", "c"])
			storage.save("s1", original)
			const loaded = storage.load("s1")
			expect(loaded).toEqual(original)
		})

		it("#then writes valid JSON with expected shape", () => {
			const { readFileSync } = require("node:fs")
			storage.save("shape-check", new Set(["x"]))
			const raw = JSON.parse(
				readFileSync(join(storageDir, "shape-check.json"), "utf-8"),
			)
			expect(raw.sessionID).toBe("shape-check")
			expect(raw.items).toEqual(["x"])
			expect(typeof raw.updatedAt).toBe("number")
		})
	})

	describe("#given backward compatibility fixtures", () => {
		it("#then reads agent-usage-reminder format", () => {
			const dir = join(testDir, "compat-agent-usage")
			mkdirSync(dir, { recursive: true })
			writeFileSync(
				join(dir, "sess1.json"),
				JSON.stringify({
					sessionID: "sess1",
					agentUsed: true,
					reminderCount: 3,
					updatedAt: 1700000000000,
				}),
			)

			interface AgentUsageState {
				sessionID: string
				agentUsed: boolean
				reminderCount: number
				updatedAt: number
			}

			const storage = createSessionStorage<AgentUsageState>({
				storageDir: dir,
			})
			const loaded = storage.load("sess1")
			expect(loaded).toEqual({
				sessionID: "sess1",
				agentUsed: true,
				reminderCount: 3,
				updatedAt: 1700000000000,
			})
		})

		it("#then reads interactive-bash-session format", () => {
			const dir = join(testDir, "compat-bash")
			mkdirSync(dir, { recursive: true })
			writeFileSync(
				join(dir, "sess1.json"),
				JSON.stringify({
					sessionID: "sess1",
					tmuxSessions: ["tmux-1", "tmux-2"],
					updatedAt: 1700000000000,
				}),
			)

			interface SerializedState {
				sessionID: string
				tmuxSessions: string[]
				updatedAt: number
			}

			interface State {
				sessionID: string
				tmuxSessions: Set<string>
				updatedAt: number
			}

			const storage = createSessionStorage<State, SerializedState>({
				storageDir: dir,
				deserialize: (data) => ({
					sessionID: data.sessionID,
					tmuxSessions: new Set(data.tmuxSessions),
					updatedAt: data.updatedAt,
				}),
				serialize: (state, _sessionID) => ({
					sessionID: state.sessionID,
					tmuxSessions: Array.from(state.tmuxSessions),
					updatedAt: state.updatedAt,
				}),
			})

			const loaded = storage.load("sess1")
			expect(loaded).toEqual({
				sessionID: "sess1",
				tmuxSessions: new Set(["tmux-1", "tmux-2"]),
				updatedAt: 1700000000000,
			})
		})

		it("#then reads rules-injector format without injectedRealPaths (backward compat)", () => {
			const dir = join(testDir, "compat-rules")
			mkdirSync(dir, { recursive: true })
			// Old format: no injectedRealPaths field
			writeFileSync(
				join(dir, "sess1.json"),
				JSON.stringify({
					sessionID: "sess1",
					injectedHashes: ["hash1", "hash2"],
					updatedAt: 1700000000000,
				}),
			)

			interface InjectedRulesData {
				sessionID: string
				injectedHashes: string[]
				injectedRealPaths?: string[]
				updatedAt: number
			}

			type RulesState = {
				contentHashes: Set<string>
				realPaths: Set<string>
			}

			const storage = createSessionStorage<RulesState, InjectedRulesData>({
				storageDir: dir,
				defaultValue: { contentHashes: new Set(), realPaths: new Set() },
				deserialize: (data) => ({
					contentHashes: new Set(data.injectedHashes),
					realPaths: new Set(data.injectedRealPaths ?? []),
				}),
				serialize: (state, sessionID) => ({
					sessionID,
					injectedHashes: [...state.contentHashes],
					injectedRealPaths: [...state.realPaths],
					updatedAt: Date.now(),
				}),
			})

			const loaded = storage.load("sess1")
			expect(loaded).toEqual({
				contentHashes: new Set(["hash1", "hash2"]),
				realPaths: new Set(),
			})
		})

		it("#then reads rules-injector format with injectedRealPaths", () => {
			const dir = join(testDir, "compat-rules-full")
			mkdirSync(dir, { recursive: true })
			writeFileSync(
				join(dir, "sess1.json"),
				JSON.stringify({
					sessionID: "sess1",
					injectedHashes: ["h1"],
					injectedRealPaths: ["/path/a", "/path/b"],
					updatedAt: 1700000000000,
				}),
			)

			interface InjectedRulesData {
				sessionID: string
				injectedHashes: string[]
				injectedRealPaths?: string[]
				updatedAt: number
			}

			type RulesState = {
				contentHashes: Set<string>
				realPaths: Set<string>
			}

			const storage = createSessionStorage<RulesState, InjectedRulesData>({
				storageDir: dir,
				defaultValue: { contentHashes: new Set(), realPaths: new Set() },
				deserialize: (data) => ({
					contentHashes: new Set(data.injectedHashes),
					realPaths: new Set(data.injectedRealPaths ?? []),
				}),
				serialize: (state, sessionID) => ({
					sessionID,
					injectedHashes: [...state.contentHashes],
					injectedRealPaths: [...state.realPaths],
					updatedAt: Date.now(),
				}),
			})

			const loaded = storage.load("sess1")
			expect(loaded).toEqual({
				contentHashes: new Set(["h1"]),
				realPaths: new Set(["/path/a", "/path/b"]),
			})
		})
	})

	describe("#given clear on nonexistent file", () => {
		it("#then does not throw", () => {
			const storage = createSessionStorage<{ id: string }>({
				storageDir: join(testDir, "clear-noop"),
			})
			expect(() => storage.clear("nonexistent")).not.toThrow()
		})
	})

	describe("#given storageDir does not exist", () => {
		it("#then save creates the directory", () => {
			const dir = join(testDir, "auto-create", "nested")
			const storage = createSessionStorage<{ id: string }>({
				storageDir: dir,
			})
			storage.save("s1", { id: "test" })
			expect(existsSync(dir)).toBe(true)
			expect(storage.load("s1")).toEqual({ id: "test" })
		})
	})
})
