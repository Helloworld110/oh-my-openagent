import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  unlinkSync,
} from "node:fs";
import { join } from "node:path";

interface SessionStorageOptions<TState, TSerialized = TState> {
  storageDir: string;
  serialize?: (state: TState, sessionID: string) => TSerialized;
  deserialize?: (data: TSerialized) => TState;
}

export function createSessionStorage<TState, TSerialized = TState>(
  options: SessionStorageOptions<TState, TSerialized> & {
    /** Must be structuredClone-compatible (no functions, symbols, or DOM nodes) */
    defaultValue: TState;
  }
): {
  load: (sessionID: string) => TState;
  save: (sessionID: string, state: TState) => void;
  clear: (sessionID: string) => void;
};

export function createSessionStorage<TState, TSerialized = TState>(
  options: SessionStorageOptions<TState, TSerialized>
): {
  load: (sessionID: string) => TState | null;
  save: (sessionID: string, state: TState) => void;
  clear: (sessionID: string) => void;
};

export function createSessionStorage<TState, TSerialized = TState>(
  options: SessionStorageOptions<TState, TSerialized> & {
    defaultValue?: TState;
  }
) {
  const { storageDir, defaultValue, serialize, deserialize } = options;

  const getPath = (sessionID: string) =>
    join(storageDir, `${sessionID}.json`);

  const load = (sessionID: string): TState | null => {
    const filePath = getPath(sessionID);
    if (!existsSync(filePath))
      return defaultValue !== undefined
        ? structuredClone(defaultValue)
        : null;
    try {
      const raw = JSON.parse(
        readFileSync(filePath, "utf-8")
      ) as TSerialized;
      return deserialize ? deserialize(raw) : (raw as unknown as TState);
    } catch {
      return defaultValue !== undefined
        ? structuredClone(defaultValue)
        : null;
    }
  };

  const save = (sessionID: string, state: TState): void => {
    if (!existsSync(storageDir))
      mkdirSync(storageDir, { recursive: true });
    const data = serialize
      ? serialize(state, sessionID)
      : (state as unknown as TSerialized);
    writeFileSync(getPath(sessionID), JSON.stringify(data, null, 2));
  };

  const clear = (sessionID: string): void => {
    const filePath = getPath(sessionID);
    if (existsSync(filePath)) unlinkSync(filePath);
  };

  return { load, save, clear };
}
