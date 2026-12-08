// Nora & Aron – "Etwas Schönes": voice messages from the family, photos and music.
// Stored in IndexedDB on this device only (too large for the settings backup file).
const mediaDb = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open("noraaron-media", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("items", { keyPath: "id" });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  const tx = async (mode, fn) => {
    const db = await open();
    return new Promise((res, rej) => {
      const t = db.transaction("items", mode);
      const req = fn(t.objectStore("items"));
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(t.error);
    });
  };
  return {
    all: async kind => ((await tx("readonly", s => s.getAll()).catch(() => [])) || []).filter(x => !kind || x.kind === kind).sort((a, b) => b.created - a.created),
    put: item => tx("readwrite", s => s.put(item)),
    del: id => tx("readwrite", s => s.delete(id)),
    clear: () => tx("readwrite", s => s.clear()).catch(() => null)
  };
})();

// Simple voice recorder (iPad Safari records audio/mp4, others audio/webm).
function createRecorder() {
  let rec = null, chunks = [], stream = null;
  return {
    async start() {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunks = [];
      rec = new MediaRecorder(stream);
      rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      rec.start();
    },
    stop() {
      return new Promise(resolve => {
        if (!rec) return resolve(null);
        rec.onstop = () => {
          stream.getTracks().forEach(t => t.stop());
          const blob = new Blob(chunks, { type: rec.mimeType || "audio/mp4" });
          rec = null; resolve(blob);
        };
        rec.stop();
      });
    },
    get active() { return !!rec; }
  };
}
