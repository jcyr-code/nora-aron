// Nora & Aron – natural voices.
// Providers: "device" (iPad/Android system voice, free, offline),
//            "google" (Google Cloud Text-to-Speech, Chirp 3 HD voices, 1 million characters free per month),
//            "openai" (OpenAI gpt-4o-mini-tts, can be told to speak warmly and slowly).
// Every sentence is generated once and then kept on the device, so repeated sentences cost nothing and work offline.

const TTS_PRESETS = {
  device: { label: "Gerätestimme (kostenlos, offline)" },
  google: {
    label: "Google Chirp 3 HD (1 Mio. Zeichen/Monat gratis)",
    voices: {
      nora: ["Aoede", "Kore", "Leda", "Zephyr", "Callirrhoe", "Despina", "Gacrux", "Sulafat", "Vindemiatrix"],
      aron: ["Charon", "Puck", "Orus", "Fenrir", "Iapetus", "Enceladus", "Algieba", "Achird", "Sadaltager"]
    }
  },
  openai: {
    label: "OpenAI gpt-4o-mini-tts",
    voices: { nora: ["coral", "nova", "shimmer", "sage"], aron: ["ash", "onyx", "echo", "verse"] }
  }
};

// --- tiny IndexedDB cache for audio blobs ---
const ttsDb = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open("noraaron-tts", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("audio");
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  const tx = async (mode, fn) => {
    const db = await open();
    return new Promise((res, rej) => {
      const t = db.transaction("audio", mode);
      const req = fn(t.objectStore("audio"));
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(t.error);
    });
  };
  return {
    get: key => tx("readonly", s => s.get(key)).catch(() => null),
    put: (key, blob) => tx("readwrite", s => s.put(blob, key)).catch(() => null),
    clear: () => tx("readwrite", s => s.clear()).catch(() => null)
  };
})();

function b64ToBlob(b64, type) {
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type });
}

// Returns an audio Blob for the text, from cache or from the provider.
async function ttsAudio(cfg, text, { persona, langCode, rate }) {
  const voice = (cfg.voices && cfg.voices[persona]) || TTS_PRESETS[cfg.provider].voices[persona][0];
  const key = [cfg.provider, voice, langCode, rate, cfg.instructions || "", text].join("|");
  const cached = await ttsDb.get(key);
  if (cached) return cached;

  let blob;
  if (cfg.provider === "google") {
    const body = {
      input: { text },
      voice: { languageCode: langCode, name: langCode + "-Chirp3-HD-" + voice },
      audioConfig: { audioEncoding: "MP3", speakingRate: Number(rate) || 0.9 }
    };
    const url = "https://texttospeech.googleapis.com/v1/text:synthesize?key=" + encodeURIComponent(cfg.apiKey);
    let res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) { // some voices do not accept a speaking rate: try once without it
      delete body.audioConfig.speakingRate;
      res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    }
    const data = await res.json();
    if (!res.ok) throw new Error((data.error && data.error.message) || "HTTP " + res.status);
    blob = b64ToBlob(data.audioContent, "audio/mpeg");
  } else if (cfg.provider === "openai") {
    const res = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + cfg.apiKey },
      body: JSON.stringify({
        model: cfg.model || "gpt-4o-mini-tts",
        voice,
        input: text,
        instructions: cfg.instructions || "Sprich warm, ruhig, deutlich und etwas langsamer als normal, wie eine vertraute, geduldige Begleitung für einen älteren Menschen.",
        response_format: "mp3"
      })
    });
    if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error((d.error && d.error.message) || "HTTP " + res.status); }
    blob = await res.blob();
  } else throw new Error("no provider");

  ttsDb.put(key, blob);
  return blob;
}
