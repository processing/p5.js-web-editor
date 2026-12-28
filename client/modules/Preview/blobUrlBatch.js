// Tracks the blob URLs created for one preview render so they can be revoked
// together when the next preview replaces them.
export function createBlobUrlBatch() {
  let urls = [];

  return {
    add(url) {
      urls.push(url);
    },
    takeAll() {
      const taken = urls;
      urls = [];
      return taken;
    }
  };
}
