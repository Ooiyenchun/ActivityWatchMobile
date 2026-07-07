import { createMMKV } from 'react-native-mmkv';
import type { StateStorage } from 'zustand/middleware';

/** Append-only event queue + sync index. Kept separate from settings so a
 * settings wipe can never touch cached events. */
export const eventsStorage = createMMKV({ id: 'events' });

/** Server config, preferences, sync metadata. */
export const settingsStorage = createMMKV({ id: 'settings' });

/** Adapter so zustand's persist middleware can use MMKV synchronously. */
export const zustandMMKVStorage: StateStorage = {
  setItem: (name, value) => settingsStorage.set(name, value),
  getItem: (name) => settingsStorage.getString(name) ?? null,
  removeItem: (name) => {
    settingsStorage.remove(name);
  },
};
