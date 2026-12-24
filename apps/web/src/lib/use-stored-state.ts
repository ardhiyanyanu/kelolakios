import { useState } from 'react';

/**
 * State for how the screen looks, remembered on this device. Only for
 * preferences: business data belongs in the API.
 */
export function useStoredState<T>(
  key: string,
  initial: T,
  isValid: (value: unknown) => value is T,
) {
  const [value, setValue] = useState(() => read(key, initial, isValid));

  function store(next: T) {
    setValue(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Storage is full or blocked: the choice lasts until the page closes.
    }
  }

  return [value, store] as const;
}

function read<T>(
  key: string,
  initial: T,
  isValid: (value: unknown) => value is T,
): T {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    return isValid(stored) ? stored : initial;
  } catch {
    return initial;
  }
}
