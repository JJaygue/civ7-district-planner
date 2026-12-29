export function createDomRefs(root = document) {
  const cache = new Map();
  return {
    get(id) {
      if (!cache.has(id)) cache.set(id, root.getElementById(id));
      return cache.get(id);
    }
  };
}
