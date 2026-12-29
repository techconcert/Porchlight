// Saves live in localStorage, which a phone may clear when it runs short of space. The app copies every `porchlight.` key to native storage
// (UserDefaults / SharedPreferences, which only an uninstall or "clear data" empties) and puts them back at start. Native wins: it is the copy that survives.

export interface NativeStore {
  keys(): Promise<{ keys: string[] }>;
  get(o: { key: string }): Promise<{ value: string | null }>;
  set(o: { key: string; value: string }): Promise<void>;
  remove(o: { key: string }): Promise<void>;
}
type Proto = Pick<Storage, 'setItem' | 'removeItem'>;

const ours = (k: string) => k.startsWith('porchlight.');

/** Restore `store` from `native`, then mirror every later write. `proto` is where the store's methods live (Storage.prototype: assigning to localStorage itself would save a key). */
export async function mirrorStorage(proto: Proto, store: Storage, native: NativeStore): Promise<void> {
  const { setItem, removeItem } = proto;
  const lost = () => { /* (never break the game) */ };
  try {
    const saved = new Set((await native.keys()).keys.filter(ours));
    for (const key of saved) {
      const { value } = await native.get({ key });
      if (value !== null) try { setItem.call(store, key, value); } catch { lost(); }
    }
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i)!;
      if (ours(key) && !saved.has(key)) await native.set({ key, value: store.getItem(key)! });
    }
  } catch { lost(); }
  // Each write is sent at once, not queued behind the last one: a page reload must not drop it. The page's store goes first: a write it refuses (full) must not reach the native copy.
  proto.setItem = function (this: Storage, key: string, value: string) {
    setItem.call(this, key, value);
    if (this === store && ours(key)) void native.set({ key, value: String(value) }).catch(lost);
  };
  proto.removeItem = function (this: Storage, key: string) {
    if (this === store && ours(key)) void native.remove({ key }).catch(lost);
    removeItem.call(this, key);
  };
}
