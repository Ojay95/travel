// MOCKED — in-memory, data lost on container sleep
const store = new Map<string, any>();

export const redis = {
  get: async (k: string) => store.get(k) ?? null,
  set: async (k: string, v: any) => {
    store.set(k, v);
    return 'OK';
  },
  del: async (k: string) => store.delete(k),
  incr: async (k: string) => {
    const n = (Number(store.get(k)) || 0) + 1;
    store.set(k, n);
    return n;
  },
};
