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

// --- Google Drive folder sync ---
// The family puts photos and music into one shared Drive folder ("anyone with the link can view").
// The tablet copies new files to itself and removes the ones deleted from the folder.
function driveFolderId(url) {
  const m = String(url || "").match(/folders\/([\w-]+)/) || String(url || "").match(/[?&]id=([\w-]+)/) || String(url || "").match(/^([\w-]{20,})$/);
  return m ? m[1] : "";
}
async function driveSync(folderUrl, apiKey, makePhoto, onProgress) {
  const id = driveFolderId(folderUrl);
  if (!id) throw new Error("Ordner-Link nicht erkannt");
  if (!apiKey) throw new Error("API-Schlüssel fehlt");
  const base = "https://www.googleapis.com/drive/v3/files";
  let files = [], pageToken = "";
  do {
    const q = new URLSearchParams({ q: "'" + id + "' in parents and trashed = false", fields: "nextPageToken, files(id,name,mimeType,description)", pageSize: "200", supportsAllDrives: "true", includeItemsFromAllDrives: "true", key: apiKey });
    if (pageToken) q.set("pageToken", pageToken);
    const res = await fetch(base + "?" + q);
    const d = await res.json();
    if (!res.ok) throw new Error((d.error && d.error.message) || "HTTP " + res.status);
    files = files.concat(d.files || []); pageToken = d.nextPageToken || "";
  } while (pageToken);

  const wanted = files.filter(f => /^(image|audio)\//.test(f.mimeType));
  const have = (await mediaDb.all()).filter(x => x.driveId);
  const haveIds = new Set(have.map(x => x.driveId)), wantIds = new Set(wanted.map(f => f.id));
  let added = 0, removed = 0, failed = 0;
  for (const it of have) if (!wantIds.has(it.driveId)) { await mediaDb.del(it.id); removed++; }
  const todo = wanted.filter(f => !haveIds.has(f.id));
  for (let i = 0; i < todo.length; i++) {
    const f = todo[i];
    if (onProgress) onProgress(i + 1, todo.length);
    try {
      const res = await fetch(base + "/" + f.id + "?alt=media&supportsAllDrives=true&key=" + encodeURIComponent(apiKey));
      if (!res.ok) throw new Error("HTTP " + res.status);
      const blob = await res.blob();
      const plain = f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
      const cameraName = /^(img|dsc|pxl|photo|image|whatsapp|signal|screenshot|\d)/i.test(plain);
      const rid = "d" + f.id;
      if (f.mimeType.startsWith("image/")) {
        const dataUrl = await makePhoto(blob);
        await mediaDb.put({ id: rid, driveId: f.id, kind: "photo", title: f.description || (cameraName ? "" : plain), dataUrl, created: Date.now() + i });
      } else {
        await mediaDb.put({ id: rid, driveId: f.id, kind: "music", title: f.description || plain, blob, created: Date.now() + i });
      }
      added++;
    } catch (e) { failed++; }
  }
  return { added, removed, failed, total: wanted.length };
}
