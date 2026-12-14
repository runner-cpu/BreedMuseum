function browserStorage(): Storage | undefined {
  return typeof window === 'undefined' ? undefined : window.localStorage;
}

/** Read a validated value from browser storage without making storage a hard dependency. */
export function readStoredEnum<const T extends readonly string[]>(
  key: string,
  allowed: T,
  fallback: T[number],
  storage?: Storage,
): T[number] {
  try {
    // The localStorage getter itself can throw, before getItem is reached.
    const value = (storage ?? browserStorage())?.getItem(key);
    return value && (allowed as readonly string[]).includes(value) ? (value as T[number]) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStoredValue(
  key: string,
  value: string,
  storage?: Storage,
): void {
  try {
    (storage ?? browserStorage())?.setItem(key, value);
  } catch {
    // Private browsing and strict enterprise policies may deny storage.
  }
}
