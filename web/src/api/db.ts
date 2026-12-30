import { clear, createStore, del, get, keys, set, values, type UseStore } from 'idb-keyval'

/** Mỗi kho một DB riêng (cách idb-keyval khuyên dùng). */
export const stores = {
  projects: createStore('skyreel-projects', 'kv'),
  assets: createStore('skyreel-assets', 'kv'),
  user: createStore('skyreel-user', 'kv'),
  geocache: createStore('skyreel-geocache', 'kv'),
  media: createStore('skyreel-media', 'kv'),
} satisfies Record<string, UseStore>

export { del, get, keys, set, values }

export function uid(prefix = ''): string {
  return prefix + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
}

/** Dùng trong test. */
export async function resetAll() {
  await Promise.all(Object.values(stores).map((s) => clear(s)))
}
