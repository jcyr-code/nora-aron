// Nora & Aron – a calm companion for people with dementia.
// Everything is stored on this device (localStorage). No server needed.
"use strict";

/* ---------- Data ---------- */

const STORE_KEY = "noraaron.data.v1";
const uid = () => Math.random().toString(36).slice(2, 10);

const DEFAULT_DATA = {
  lang: "de",
  persona: "nora",
  personaName: "",
  personaPhoto: "",
  voices: { nora: "", aron: "" },
  pin: "1234",
  profile: { name: "", callName: "", birthYear: "", city: "", address: "", about: "" },
  family: [],
  schedule: [],
  worries: [],
  settings: {
    camera: false,
    sensitivity: 12,
    greetEveryMin: 60,
    askEveryMin: 120,
    sleepAfterMin: 2,
    nightFrom: "22:00",
    nightTo: "06:30",
    nightMessage: "Es ist mitten in der Nacht. Du kannst dich wieder hinlegen und weiterschlafen.",
    speechRate: 0.9,
    fontScale: 1
  },
  checkin: { on: false, everyMin: 60, from: "09:00", to: "19:00", onlyPresent: true },
  log: [],
  setupNotes: {},
  ai: { provider: "", model: "", apiKey: "", baseUrl: "" },
  tts: { provider: "none", allowDevice: false, apiKey: "", model: "", instructions: "", voices: { nora: "", aron: "" } },
  drive: { folderUrl: "", apiKey: "", lastSync: 0, lastResult: "" },
  customPacks: {}
};

let data = load();
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY));
    if (!raw) return structuredClone(DEFAULT_DATA);
    return fixVoice(deepMerge(structuredClone(DEFAULT_DATA), raw));
  } catch (e) { return structuredClone(DEFAULT_DATA); }
}
// The tablet's own computer voice only ever speaks if relatives chose it on purpose.
function fixVoice(d) { if (d.tts.provider === "device" && !d.tts.allowDevice) d.tts.provider = "none"; return d; }
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); }
  catch (e) { toast("Speicher voll: bitte weniger oder kleinere Fotos verwenden"); }
}
function deepMerge(a, b) {
  for (const k of Object.keys(b || {})) {
    if (b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k])) deepMerge(a[k], b[k]);
    else a[k] = b[k];
  }
  return a;
}

/* ---------- Language packs ---------- */

let pack = null, fallbackPack = null;
async function loadPack(code) {
  const get = async c => data.customPacks[c] || (await fetch("lang/" + c + ".json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null).catch(() => null));
  fallbackPack = fallbackPack || await get("de");
  pack = (await get(code)) || fallbackPack;
  document.documentElement.lang = pack.code;
  document.querySelectorAll("[data-t]").forEach(el => el.textContent = t(el.dataset.t));
}
function t(key, vars = {}) {
  let s = (pack && pack.texts[key]) || (fallbackPack && fallbackPack.texts[key]) || key;
  for (const [k, v] of Object.entries(vars)) s = s.split("{" + k + "}").join(v);
  return s;
}
const locale = () => (pack && pack.speechLang) || "de-DE";
const personaName = () => data.personaName || (data.persona === "aron" ? "Aron" : "Nora");

/* ---------- Avatar ---------- */

function avatarSvg() {
  if (data.personaPhoto) return '<img alt="" src="' + data.personaPhoto + '">';
  const aron = data.persona === "aron";
  const hair = aron ? "#5b4a3c" : "#8a4f38";
  const [c1, c2] = aron ? ["#d7e9f7", "#a9cbe6"] : ["#ffe6d6", "#f6bfa6"];
  const id = aron ? "avA" : "avN";
  return '<svg viewBox="0 0 120 120"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs>' +
    '<rect width="120" height="120" fill="url(#' + id + ')"/>' +
    (aron ? "" : '<path d="M27 98C17 52 33 21 60 21s43 31 33 77z" fill="' + hair + '"/>') +
    '<path d="M16 120c3-21 21-31 44-31s41 10 44 31z" fill="' + (aron ? "#2b6f8f" : "#1f6b5c") + '"/>' +
    '<path d="M50 76h20v15c-6 7-14 7-20 0z" fill="#e6b48e"/>' +
    '<path d="M45 91c9 9 21 9 30 0l5 3c-11 14-29 14-40 0z" fill="#fff" opacity=".9"/>' +
    '<circle cx="36" cy="60" r="5" fill="#f0c6a2"/><circle cx="84" cy="60" r="5" fill="#f0c6a2"/>' +
    '<ellipse cx="60" cy="57" rx="24" ry="27" fill="#f7d3b3"/>' +
    (aron ? '<path d="M35 53c-3-19 10-31 25-31s28 12 25 31c-5-10-13-14-25-14s-20 4-25 14z" fill="' + hair + '"/>'
          : '<path d="M35 58c-3-21 10-35 25-35s28 14 25 35c-5-13-15-19-29-20-9 4-17 11-21 20z" fill="' + hair + '"/>') +
    '<path d="M45 51q5-3 10 0M65 51q5-3 10 0" stroke="' + hair + '" stroke-width="2.200" fill="none" stroke-linecap="round"/>' +
    '<circle cx="50" cy="59" r="3" fill="#33261f"/><circle cx="70" cy="59" r="3" fill="#33261f"/><circle cx="51" cy="58" r="1" fill="#fff"/><circle cx="71" cy="58" r="1" fill="#fff"/>' +
    '<circle cx="44" cy="68" r="5" fill="#f08f7a" opacity=".4"/><circle cx="76" cy="68" r="5" fill="#f08f7a" opacity=".4"/>' +
    '<path d="M51 70q9 8 18 0" stroke="#7a3b2e" stroke-width="2.800" fill="none" stroke-linecap="round"/></svg>';
}
function renderAvatars() { document.querySelectorAll("[data-avatar]").forEach(el => el.innerHTML = avatarSvg()); }

/* ---------- Time helpers ---------- */

const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, "0");
const toMin = hhmm => { if (!hhmm) return null; const [h, m] = hhmm.split(":").map(Number); return h * 60 + (m || 0); };
const nowMin = (d = new Date()) => d.getHours() * 60 + d.getMinutes();
const dayIdx = (d = new Date()) => (d.getDay() + 6) % 7; // Monday = 0
const todayKey = (d = new Date()) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
function inRange(min, from, to) { return from <= to ? (min >= from && min < to) : (min >= from || min < to); }
function isNight() { return inRange(nowMin(), toMin(data.settings.nightFrom), toMin(data.settings.nightTo)); }
function daypart(h) { return h < 5 ? "night" : h < 10 ? "morning" : h < 12 ? "forenoon" : h < 14 ? "noon" : h < 18 ? "afternoon" : h < 22 ? "evening" : "night"; }
function greetingWord(h) { return h < 5 ? "goodNight" : h < 11 ? "goodMorning" : h < 18 ? "goodDay" : h < 22 ? "goodEvening" : "goodNight"; }
function fmtWeekday(d) { return new Intl.DateTimeFormat(locale(), { weekday: "long" }).format(d); }
function fmtDate(d) { return new Intl.DateTimeFormat(locale(), { day: "numeric", month: "long", year: "numeric" }).format(d); }
function fmtTime(d) { return pad(d.getHours()) + ":" + pad(d.getMinutes()); }
function callName() { return data.profile.callName || (data.profile.name || "").split(" ")[0]; }

// Spoken text: SEP marks where one sentence ends, so every sentence is voiced and stored on its own.
// A sentence with the date or the time then no longer makes the whole greeting new every minute.
const SEP = " ";
const display = s => String(s ?? "").split(SEP).join(" ");
const hasText = key => !!(pack && pack.texts && pack.texts[key]);

// German clock as people say it, to the nearest five minutes: "Viertel nach zwei", "fünf vor halb drei".
const DE_HOURS = ["zwölf", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf"];
function roundedTime(d) {
  const total = (Math.round(nowMin(d) / 5) * 5) % 1440;
  const r = new Date(d); r.setHours(Math.floor(total / 60), total % 60, 0, 0);
  return r;
}
function spokenClock(d) {
  const r = roundedTime(d), h = r.getHours(), m = r.getMinutes();
  if (!pack || pack.code !== "de") return fmtTime(r);
  const hr = x => DE_HOURS[x % 12], next = hr(h + 1);
  return {
    0: (h % 12 === 1 ? "ein" : hr(h)) + " Uhr", 5: "fünf nach " + hr(h), 10: "zehn nach " + hr(h), 15: "Viertel nach " + hr(h),
    20: "zwanzig nach " + hr(h), 25: "fünf vor halb " + next, 30: "halb " + next, 35: "fünf nach halb " + next,
    40: "zwanzig vor " + next, 45: "Viertel vor " + next, 50: "zehn vor " + next, 55: "fünf vor " + next
  }[m];
}
function timeSentence(d = new Date(), key = "timeIs") {
  const r = roundedTime(d);
  return t(key, { time: spokenClock(d), daypart: t("in_" + daypart(r.getHours())) });
}
function dateSentence(d = new Date()) { return t("dateIs", { weekday: fmtWeekday(d), date: fmtDate(d) }); }
function orientationSentence(d = new Date()) {
  if (hasText("timeIs") && hasText("dateIs")) return dateSentence(d) + SEP + timeSentence(d);
  return t("itIs", { weekday: fmtWeekday(d), date: fmtDate(d), time: fmtTime(d), daypart: t(daypart(d.getHours())) });
}
function nowSentence(d = new Date()) { return hasText("nowIsTime") ? timeSentence(d, "nowIsTime") : t("nowIs", { time: fmtTime(d) }); }
function homeSentence() { return t("youAreHome", { place: data.profile.city ? t("inPlace", { city: data.profile.city }) : "" }); }

/* ---------- Schedule ---------- */

function todaysEntries(d = new Date()) {
  return data.schedule.filter(e => e.from && (e.title || e.say) && (e.days || []).includes(dayIdx(d))).sort((a, b) => toMin(a.from) - toMin(b.from));
}
function timeText(e) { return e.to ? t("between", { from: e.from, to: e.to }) : t("at", { from: e.from }); }
function nextEntry() {
  const m = nowMin();
  return todaysEntries().find(e => (toMin(e.to) ?? toMin(e.from) + 1) > m && e.kind !== "hint");
}
// "Is the AWO still coming? Has it been here?" answered from the plan and the clock.
function visitTitles() {
  return [...new Set(data.schedule.filter(e => e.kind === "visit" && e.title).map(e => e.title))];
}
function visitStatus(title, d = new Date()) {
  const m = nowMin(d);
  const list = todaysEntries(d).filter(e => e.title === title);
  const parts = [nowSentence(d)];
  const endOf = e => toMin(e.to) ?? toMin(e.from) + 1;
  const current = list.find(e => toMin(e.from) <= m && m < endOf(e));
  const later = list.find(e => toMin(e.from) > m);
  const done = list.filter(e => endOf(e) <= m).pop();
  if (current) parts.push(t("visitNow", { title, to: current.to || current.from }));
  else if (later) { if (done) parts.push(t("visitDone", { title, when: timeText(done) })); parts.push(t("visitLater", { title, when: timeText(later) })); }
  else if (done) {
    parts.push(t("visitDone", { title, when: timeText(done) }));
    const tomorrow = new Date(d.getTime() + 86400000);
    const next = todaysEntries(tomorrow).find(e => e.title === title);
    if (next) parts.push(t("visitTomorrow", { title, when: timeText(next) }));
  } else {
    parts.push(t("visitNotToday", { title }));
    const tomorrow = new Date(d.getTime() + 86400000);
    const next = todaysEntries(tomorrow).find(e => e.title === title);
    if (next) parts.push(t("visitTomorrow", { title, when: timeText(next) }).replace(/^[^.]*\.\s*/, ""));
  }
  return parts.map(cap).join(SEP);
}
const cap = x => x ? x.charAt(0).toUpperCase() + x.slice(1) : x;
const entryTitle = e => e.title || e.say;
function entrySpeech(e) { return e.say || (e.title + ", " + timeText(e) + "."); }

const announced = {}; // id -> last announce timestamp (ms)
function checkReminders() {
  const m = nowMin(), now = Date.now();
  for (const e of todaysEntries()) {
    const from = toMin(e.from);
    const end = toMin(e.to) ?? from + 1;
    const start = from - (Number(e.remindBefore) || 0);
    if (m < start || m >= end) continue;
    const key = e.id + "@" + todayKey();
    const last = announced[key];
    const repeat = (Number(e.repeatEvery) || 0) * 60000;
    if (!last || (repeat && now - last >= repeat)) {
      if (setupOpen()) return; // relatives are in the settings: remind afterwards
      announced[key] = now;
      wake();
      if (!$("panel").classList.contains("hidden")) closePanel(); // the reminder must be visible
      $("ask").classList.add("hidden"); checkinEnd("none");
      say(entrySpeech(e));
    }
  }
}

/* ---------- Speech ---------- */

let speechReady = false;
function pickVoice() {
  const voices = speechSynthesis.getVoices();
  const wanted = data.voices[data.persona];
  if (wanted) { const v = voices.find(v => v.name === wanted); if (v) return v; }
  const lang = locale().slice(0, 2);
  const mine = voices.filter(v => v.lang && v.lang.toLowerCase().startsWith(lang));
  const female = /anna|petra|helena|marlene|vicki|katja|sara|serena|kate|samantha|karen|female|frau/i;
  const male = /markus|yannick|hans|martin|conrad|stefan|daniel|thomas|alex|male|mann/i;
  const re = data.persona === "aron" ? male : female;
  // Prefer the better downloadable iPad voices ("Premium", "Erweitert"/"Enhanced") over the small built-in ones.
  const quality = v => /premium/i.test(v.name + v.voiceURI) ? 2 : /enhanced|erweitert/i.test(v.name + v.voiceURI) ? 1 : 0;
  const best = list => list.slice().sort((a, b) => quality(b) - quality(a))[0];
  return best(mine.filter(v => re.test(v.name))) || best(mine) || null;
}
// One shared audio element, unlocked by the first tap (needed on iPad).
const player = new Audio();
let speakSeq = 0;
function silentWav() {
  const n = 800, buf = new ArrayBuffer(44 + n), v = new DataView(buf);
  const w = (o, str) => [...str].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, "data"); v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}
function unlockAudio() {
  player.src = silentWav();
  player.play().catch(() => {});
  if (deviceVoiceChosen() && "speechSynthesis" in window) speechSynthesis.speak(new SpeechSynthesisUtterance(" "));
}
function cloudVoiceReady() { return (data.tts.provider === "google" || data.tts.provider === "openai") && !!data.tts.apiKey; }
function deviceVoiceChosen() { return data.tts.provider === "device" && data.tts.allowDevice === true; }
function voiceReady() { return cloudVoiceReady() || deviceVoiceChosen() || !!voicePack || recs.size > 0; }

function speakDevice(text) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = pickVoice();
  if (v) u.voice = v;
  u.lang = locale();
  u.rate = Number(data.settings.speechRate) || 0.9;
  u.volume = isNight() ? 0.6 : 1;
  speechSynthesis.speak(u);
}
// Splits spoken text into sentences: at SEP, and after a word that ends a sentence
// (not after a number, so "der 9. Dezember" stays together).
function speechChunks(text) {
  return String(text || "").split(SEP).flatMap(p => p.split(/(?<=\p{L}[.!?…])\s+(?=[\p{Lu}„"»])/u)).map(s => s.trim()).filter(Boolean);
}
const ttsOpts = () => ({ persona: data.persona, langCode: locale(), rate: data.settings.speechRate });
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);

// Plays one clip on the shared player; resolves when it ends or is stopped.
// Late events of the clip before ("pause"/"ended" arrive in one go) are ignored by checking the player's state.
function playClip(blob) {
  return new Promise(res => {
    const url = URL.createObjectURL(blob);
    let over = false;
    const done = ev => {
      if (ev && ev.type === "pause" && !player.paused) return;
      if (ev && ev.type === "ended" && !player.ended) return;
      if (ev && ev.type === "error" && !player.error) return;
      if (over) return; over = true;
      ["ended", "pause", "error"].forEach(ev => player.removeEventListener(ev, done));
      URL.revokeObjectURL(url); res();
    };
    player.src = url;
    player.volume = isNight() ? 0.6 : 1;
    ["ended", "pause", "error"].forEach(ev => player.addEventListener(ev, done));
    player.play().catch(done);
  });
}

async function speak(text) {
  if (!speechReady || !text) return;
  const seq = ++speakSeq;
  player.pause();
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  if (deviceVoiceChosen()) return speakDevice(display(text));
  // Order: a relative's own recording, then the chosen natural voice, then the voice pack that ships with the app.
  // What has no voice stays silent (the text is on the screen). The computer voice never steps in.
  let clips;
  const own = recordingFor(text);
  if (own) clips = [own];
  else {
    try { clips = (await withTimeout(Promise.all(speechChunks(text).map(c => clipsFor(c))), 8000)).flat(); }
    catch (e) { console.warn("No voice for this text, staying silent", e); return; }
  }
  for (const clip of clips) {
    if (seq !== speakSeq) return; // something newer is being said
    await playClip(clip);
  }
}

/* ---------- Voice pack (ships with the app, no key needed) and relatives' own recordings ---------- */

let voicePack = null, voicePackDir = "", voicePackLoading = Promise.resolve();
const recs = new Map(); // "worry:<id>" | "family:<id>" | "schedule:<id>" -> recorded audio
const packDir = (persona = data.persona) => (pack ? pack.code : data.lang) + "-" + persona;
function loadVoicePack() {
  const dir = packDir();
  voicePackLoading = fetch("voice/" + dir + "/index.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null).catch(() => null)
    .then(async idx => {
      if (!idx) { // offline: the index kept from last time
        const kept = await ttsDb.get("packindex|" + dir);
        if (kept) idx = JSON.parse(await kept.text());
      } else ttsDb.put("packindex|" + dir, new Blob([JSON.stringify(idx)]));
      voicePack = idx && idx.clips ? idx : null; voicePackDir = dir;
    });
  return voicePackLoading;
}
async function packClip(text) {
  await voicePackLoading;
  const file = voicePack && voicePack.clips[text];
  if (!file) return null;
  const key = "pack|" + voicePackDir + "|" + file;
  const kept = await ttsDb.get(key);
  if (kept) return kept;
  const res = await fetch("voice/" + voicePackDir + "/" + file).catch(() => null);
  if (!res || !res.ok) return null;
  const blob = await res.blob();
  ttsDb.put(key, blob);
  return blob;
}
// Keeps the whole pack on the device, so it also speaks without internet.
let packKeeping = false;
async function keepVoicePack() {
  await voicePackLoading;
  if (packKeeping || !voicePack || !navigator.onLine) return;
  const mark = voicePackDir + "|" + (voicePack.version || "");
  if (data.tts.packKept === mark) return;
  packKeeping = true;
  const list = Object.keys(voicePack.clips); let i = 0, failed = 0;
  const worker = async () => { while (i < list.length) { const c = await packClip(list[i++]).catch(() => null); if (!c) failed++; } };
  await Promise.all([worker(), worker(), worker(), worker()]);
  if (!failed) { data.tts.packKept = mark; save(); }
  packKeeping = false;
}
// A personal sentence has no clip in the pack: say the general form instead ("Guten Morgen." for "Guten Morgen, Elvira.").
const fmtDayMonth = d => new Intl.DateTimeFormat(locale(), { day: "numeric", month: "long" }).format(d);
function generalForm(chunk) {
  const d = new Date(), name = callName();
  if (name) for (const h of [3, 8, 12, 19]) { const g = t(greetingWord(h)); if (chunk === g + ", " + name + ".") return [g + "."]; }
  if (chunk === dateSentence(d) || chunk === t("todayIs", { weekday: fmtWeekday(d), date: fmtDate(d) })) return [t("weekdayIs", { weekday: fmtWeekday(d) }), t("dayIs", { date: fmtDayMonth(d) })];
  if (hasText("nowIsTime") && chunk === nowSentence(d)) return [timeSentence(d)];
  if (data.profile.city && chunk === homeSentence()) return [t("youAreHome", { place: "" })];
  return null;
}
async function clipsFor(chunk) {
  if (cloudVoiceReady()) { try { return [await ttsAudio(data.tts, chunk, ttsOpts())]; } catch (e) { /* offline or key problem: try the pack */ } }
  const direct = await packClip(chunk);
  if (direct) return [direct];
  const general = generalForm(chunk);
  if (!general) return [];
  return (await Promise.all(general.map(packClip))).filter(Boolean);
}
// Every sentence that is the same for all families: this is what the voice pack holds.
function packCatalog() {
  const set = new Set();
  const add = s => speechChunks(s).forEach(c => set.add(c));
  [3, 8, 12, 19].forEach(h => add(t(greetingWord(h)) + "."));
  for (let i = 0; i < 7; i++) add(t("weekdayIs", { weekday: fmtWeekday(new Date(2024, 0, 1 + i)) }));
  for (let i = 0; i < 366; i++) add(t("dayIs", { date: fmtDayMonth(new Date(2024, 0, 1 + i)) }));
  if (hasText("timeIs")) for (let m = 0; m < 1440; m += 5) add(timeSentence(new Date(2024, 0, 1, Math.floor(m / 60), m % 60)));
  add(t("youAreHome", { place: "" })); add(DEFAULT_DATA.settings.nightMessage);
  FIXED_SPEECH.forEach(k => add(t(k)));
  return [...set];
}
const FIXED_SPEECH = ["allGood", "needSomething", "checkinQ", "checkinWhat", "worryIntro", "talkIntro", "familyIntro", "familyEmpty",
  "niceIntro", "niceEmpty", "nothingToday", "noContacts", "noAi", "micError", "tapForVoice"];

const personSentence = p => (p.relation ? t("isYour", { name: p.name, relation: p.relation }) : p.name) + (p.note ? ". " + p.note : "");
function recordingFor(text) {
  if (!recs.size) return null;
  const s = display(text);
  const w = data.worries.find(w => w.answer === s && recs.has("worry:" + w.id));
  if (w) return recs.get("worry:" + w.id);
  const p = data.family.find(p => p.name && recs.has("family:" + p.id) && personSentence(p) === s);
  if (p) return recs.get("family:" + p.id);
  const e = data.schedule.find(e => recs.has("schedule:" + e.id) && entrySpeech(e) === s);
  return e ? recs.get("schedule:" + e.id) : null;
}
function dropRec(id) { ["worry:", "family:", "schedule:"].forEach(k => { if (recs.has(k + id)) { recs.delete(k + id); mediaDb.del(k + id).catch(() => {}); } }); }
async function loadRecordings() { recs.clear(); (await mediaDb.all("rec")).forEach(r => recs.set(r.id, r.blob)); }
// "Record it yourself" for one entry: a familiar voice calms more than any other.
function recordField(key, label) {
  const wrap = document.createElement("div"); wrap.className = "recfield";
  wrap.innerHTML = "<label>" + esc(label) + "</label>";
  const status = document.createElement("p"); status.className = "hint";
  const rec = createRecorder();
  const row = buttons(
    ["🎤 Selbst einsprechen", async function () {
      if (!rec.active) {
        try { await rec.start(); this.textContent = "■ Aufnahme beenden und speichern"; this.classList.add("recording"); status.textContent = "Aufnahme läuft … sprich jetzt ruhig und deutlich."; }
        catch (e) { status.textContent = "Mikrofon nicht verfügbar: " + e.message; }
      } else {
        const blob = await rec.stop(); this.textContent = "🎤 Selbst einsprechen"; this.classList.remove("recording");
        if (blob && blob.size) { try { await mediaDb.put({ id: key, kind: "rec", blob, created: Date.now() }); recs.set(key, blob); toast(t("saved")); } catch (e) { toast("Speichern hat nicht geklappt"); } }
        draw();
      }
    }],
    ["Anhören", () => { speechReady = true; speakSeq++; player.pause(); playClip(recs.get(key)); }],
    ["Aufnahme löschen", async () => { await mediaDb.del(key); recs.delete(key); draw(); }, "danger"]
  );
  const [, play, del] = row.children;
  const draw = () => {
    const has = recs.has(key);
    status.textContent = has ? "Eigene Aufnahme vorhanden. Sie wird an dieser Stelle abgespielt." : "Noch keine eigene Aufnahme.";
    play.classList.toggle("hidden", !has); del.classList.toggle("hidden", !has);
  };
  draw();
  wrap.append(row, status);
  return wrap;
}

// Minimal zip writer (no compression: mp3 is already compressed) for the voice pack download.
function makeZip(files) {
  const crcTable = makeZip.t || (makeZip.t = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }));
  const crc = u8 => { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = crcTable[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const enc = new TextEncoder(), parts = [], central = [];
  let offset = 0;
  for (const { name, bytes } of files) {
    const n = enc.encode(name), c = crc(bytes);
    const head = new DataView(new ArrayBuffer(30));
    head.setUint32(0, 0x04034b50, true); head.setUint16(4, 20, true); head.setUint16(6, 0x0800, true); head.setUint32(14, c, true);
    head.setUint32(18, bytes.length, true); head.setUint32(22, bytes.length, true); head.setUint16(26, n.length, true);
    parts.push(head.buffer, n, bytes);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true); cen.setUint32(16, c, true);
    cen.setUint32(20, bytes.length, true); cen.setUint32(24, bytes.length, true); cen.setUint16(28, n.length, true); cen.setUint32(42, offset, true);
    central.push(cen.buffer, n);
    offset += 30 + n.length + bytes.length;
  }
  const size = central.reduce((a, x) => a + (x.byteLength ?? x.length), 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, end.buffer], { type: "application/zip" });
}
// Makes the voice pack for the current language with the chosen natural voices of Nora and Aron and downloads it as one file.
async function buildVoicePack(onProgress) {
  const list = packCatalog(), files = [];
  let done = 0, failed = 0;
  const total = list.length * 2;
  for (const persona of ["nora", "aron"]) {
    const clips = {}; let next = 0;
    const opts = { persona, langCode: locale(), rate: data.settings.speechRate };
    const worker = async () => {
      while (next < list.length) {
        const n = next++, text = list[n];
        try {
          let blob;
          try { blob = await ttsAudio(data.tts, text, opts); } catch (e) { await new Promise(r => setTimeout(r, 4000)); blob = await ttsAudio(data.tts, text, opts); }
          const file = String(n).padStart(4, "0") + ".mp3";
          files.push({ name: "voice/" + packDir(persona) + "/" + file, bytes: new Uint8Array(await blob.arrayBuffer()) });
          clips[text] = file;
        } catch (e) { failed++; }
        done++; if (onProgress) onProgress(done, total, failed);
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    const voice = (data.tts.voices && data.tts.voices[persona]) || TTS_PRESETS[data.tts.provider].voices[persona][0];
    const index = { version: todayKey(), lang: pack.code, persona, provider: data.tts.provider, voice, rate: data.settings.speechRate, clips };
    files.push({ name: "voice/" + packDir(persona) + "/index.json", bytes: new TextEncoder().encode(JSON.stringify(index)) });
  }
  if (failed < total / 20) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(makeZip(files)); a.download = "nora-aron-sprachpaket-" + pack.code + ".zip"; a.click();
  }
  return { total, failed };
}

/* ---------- Voicing ahead: every sentence the helper can say, made once while there is internet ---------- */

// All sentences for the coming days: greetings, date and time (every five minutes), plan, visits, worries, family, fixed texts.
function speechCatalog(days = 7) {
  const set = new Set();
  const add = s => speechChunks(s).forEach(c => set.add(c));
  const nightFrom = toMin(data.settings.nightFrom), nightTo = toMin(data.settings.nightTo);
  [3, 8, 12, 19].forEach(h => add(greetingSentence(new Date(2000, 0, 1, h))));
  for (let i = 0; i < days; i++) {
    const day = new Date(Date.now() + i * 86400000);
    if (hasText("dateIs")) add(dateSentence(day));
    add(t("todayIs", { weekday: fmtWeekday(day), date: fmtDate(day) }));
    add(todaySpeech(day));
    todaysEntries(day).forEach(e => { add(entrySpeech(e)); if (e.kind !== "hint") add(nextSentence(e)); });
    for (let m = 0; m < 1440; m += 5) {
      if (inRange(m, nightFrom, nightTo)) continue; // at night the helper says the night message instead
      const d = new Date(day); d.setHours(Math.floor(m / 60), m % 60, 0, 0);
      if (i === 0 && hasText("timeIs")) { add(timeSentence(d)); add(nowSentence(d)); }
      for (const v of visitTitles()) add(visitStatus(v, d));
    }
  }
  add(homeSentence()); add(data.settings.nightMessage);
  ["allGood", "needSomething", "checkinQ", "checkinWhat", "worryIntro", "talkIntro", "familyIntro", "familyEmpty",
   "niceIntro", "niceEmpty", "nothingToday", "noContacts", "noAi", "micError"].forEach(k => add(t(k)));
  data.worries.filter(w => w.question && w.answer).forEach(w => add(w.answer));
  data.family.filter(p => p.name).forEach(p => add((p.relation ? t("isYour", { name: p.name, relation: p.relation }) : p.name) + (p.note ? ". " + p.note : "")));
  const help = emergencyContacts()[0];
  if (help) add(t("helpIntro") + " " + help.name + (help.relation ? ", " + help.relation : "") + ": " + help.phone.split("").join(" ") + ".");
  return [...set];
}
const voiceSignature = () => [data.tts.provider, (data.tts.voices || {})[data.persona], data.persona, data.settings.speechRate, data.tts.instructions, data.lang].join("|");

let prefetching = null;
function prefetchSpeech(onProgress) {
  if (prefetching) return prefetching;
  if (!cloudVoiceReady()) return Promise.resolve({ total: 0, failed: 0 });
  prefetching = (async () => {
    const list = speechCatalog();
    let next = 0, done = 0, failed = 0;
    const one = async s => {
      try { await ttsAudio(data.tts, s, ttsOpts()); }
      catch (e) { await new Promise(r => setTimeout(r, 3000)); await ttsAudio(data.tts, s, ttsOpts()); } // one more try, e.g. after a rate limit
    };
    const worker = async () => {
      while (next < list.length) {
        const s = list[next++];
        try { await one(s); } catch (e) { failed++; }
        done++;
        if (onProgress) onProgress(done, list.length, failed);
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    if (!failed || failed < list.length / 10) { data.tts.prefetchedAt = Date.now(); data.tts.prefetchedFor = voiceSignature(); save(); }
    return { total: list.length, failed };
  })().finally(() => { prefetching = null; });
  return prefetching;
}
// Once a day (and after the voice was changed) new days and entries are voiced in the background.
function prefetchDue() {
  return cloudVoiceReady() && navigator.onLine && !setupOpen() &&
    (data.tts.prefetchedFor !== voiceSignature() || Date.now() - (data.tts.prefetchedAt || 0) > 20 * 3600000);
}

let lastSaid = "";
function say(text) { lastSaid = text; $("bubble").textContent = display(text); speak(text); }

/* ---------- Home ---------- */

function applyFontScale() {
  const base = window.innerWidth <= 700 ? 16 : 20;
  document.documentElement.style.fontSize = (base * (Number(data.settings.fontScale) || 1)) + "px";
}
window.addEventListener("resize", applyFontScale);

function renderHome() {
  const d = new Date();
  $("weekday").textContent = fmtWeekday(d);
  $("date").textContent = fmtDate(d);
  $("time").textContent = fmtTime(d);
  $("greeting").textContent = t(greetingWord(d.getHours())) + (callName() ? ", " + callName() : "");
  $("place").textContent = homeSentence();
  $("sleepTime").textContent = fmtTime(d);
  $("sleepDay").textContent = fmtWeekday(d) + ", " + fmtDate(d);
  const n = nextEntry();
  $("nextBox").innerHTML = n ? "<b>" + esc(t("next")) + "</b>" + esc(cap(entryTitle(n))) + ", " + esc(timeText(n)) : "";
  $("btnTalk").querySelector(".lbl").textContent = t("btnTalk", { persona: personaName() });
  const h = d.getHours();
  document.body.dataset.dp = isNight() || h < 5 || h >= 22 ? "night" : h < 10 ? "morning" : h < 17 ? "day" : "evening";
  $("btnWorry").classList.toggle("hidden", !data.worries.length && !visitTitles().length);
}
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

function greetingSentence(d = new Date()) { return t(greetingWord(d.getHours())) + (callName() ? ", " + callName() : "") + "."; }
function nextSentence(e) { return t("next") + ": " + entryTitle(e) + ", " + timeText(e) + "."; }

function greet() {
  const d = new Date();
  let text;
  if (isNight()) text = data.settings.nightMessage;
  else {
    text = [greetingSentence(d), orientationSentence(d), homeSentence()].join(SEP);
    const n = nextEntry();
    if (n) text += SEP + nextSentence(n);
  }
  say(text);
}

/* ---------- Presence, sleep, wake ---------- */

let lastActivity = Date.now(), lastGreet = 0, lastAsk = Date.now(), sleeping = false;

function wake() {
  lastActivity = Date.now();
  if (sleeping) { sleeping = false; $("sleep").classList.add("hidden"); }
}
const setupOpen = () => ["admin", "wizard", "pin"].some(id => !$(id).classList.contains("hidden"));
function goSleep() {
  if (sleeping || setupOpen()) return;
  sleeping = true;
  closePanel();
  checkinEnd("none");
  $("ask").classList.add("hidden");
  $("bubble").textContent = "";
  $("sleep").classList.remove("hidden");
}
function onPresence() {
  const wasSleeping = sleeping;
  wake();
  const now = Date.now();
  if (checkinPending && checkinDue() && screenFree()) { lastGreet = now; startCheckin(); return; }
  const greetGap = (Number(data.settings.greetEveryMin) || 0) * 60000;
  if (wasSleeping && now - lastGreet >= greetGap) {
    lastGreet = now;
    greet();
    const askGap = (Number(data.settings.askEveryMin) || 0) * 60000;
    if (askGap && !isNight() && now - lastAsk >= askGap) { lastAsk = now; setTimeout(showAsk, 9000); }
  }
}

// Camera motion detection: compares tiny grey frames, nothing is recorded or stored.
let camStream = null, camTimer = null, prevFrame = null, hits = 0;
async function startCamera() {
  stopCamera();
  if (!data.settings.camera || !navigator.mediaDevices) return;
  try {
    camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 320, height: 240 }, audio: false });
    const v = $("cam"); v.srcObject = camStream; await v.play();
    const c = $("camCanvas"), ctx = c.getContext("2d", { willReadFrequently: true });
    camTimer = setInterval(() => {
      ctx.drawImage(v, 0, 0, c.width, c.height);
      const px = ctx.getImageData(0, 0, c.width, c.height).data;
      const grey = new Uint8Array(c.width * c.height);
      for (let i = 0; i < grey.length; i++) grey[i] = (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2]) / 3;
      if (prevFrame) {
        let diff = 0;
        for (let i = 0; i < grey.length; i++) diff += Math.abs(grey[i] - prevFrame[i]);
        diff /= grey.length;
        hits = diff > (31 - Number(data.settings.sensitivity || 12)) ? hits + 1 : 0;
        if (hits >= 2) { hits = 0; onPresence(); }
      }
      prevFrame = grey;
    }, 500);
  } catch (e) { toast("Kamera nicht verfügbar: " + e.message); }
}
function stopCamera() {
  clearInterval(camTimer); camTimer = null; prevFrame = null;
  if (camStream) camStream.getTracks().forEach(tr => tr.stop());
  camStream = null;
}

let wakeLock = null;
async function keepScreenOn() {
  try { if ("wakeLock" in navigator) wakeLock = await navigator.wakeLock.request("screen"); } catch (e) { /* not supported */ }
}

/* ---------- "Do you need anything?" ---------- */

function askScreen(question, options, spoken) {
  const b = $("askButtons");
  b.innerHTML = "";
  for (const [label, fn, accent] of options) {
    const btn = document.createElement("button");
    btn.className = "big" + (accent ? " accent" : "");
    btn.textContent = label;
    btn.onclick = () => { $("ask").classList.add("hidden"); fn(); };
    b.appendChild(btn);
  }
  document.querySelector("#ask .ask-q").textContent = question;
  $("ask").classList.remove("hidden");
  if (spoken) say(spoken); else speak(question);
}
function showAsk() {
  if (sleeping) return;
  const o = [[t("btnToday"), openToday], [t("btnFamily"), openFamily]];
  if (data.worries.length || visitTitles().length) o.push([t("btnWorry"), openWorries]);
  o.push([t("btnNice"), openNice], [t("btnHelp"), openHelp], [t("noThanks"), () => say(t("allGood")), true]);
  askScreen(t("needSomething"), o);
}

/* ---------- Check-in: "Is everything all right?" at a set interval, answers are logged ---------- */

let lastCheckin = Date.now(), checkinPending = false, checkinOpen = false;

function logEvent(type, text) {
  data.log.push({ ts: Date.now(), type, text: text || "" });
  if (data.log.length > 1500) data.log.splice(0, data.log.length - 1500);
  save();
}
function checkinDue() {
  const c = data.checkin;
  if (!c.on || isNight() || !inRange(nowMin(), toMin(c.from), toMin(c.to))) return false;
  return Date.now() - lastCheckin >= Math.max(5, Number(c.everyMin) || 60) * 60000;
}
// Nothing else is open, so a question does not interrupt anything.
function screenFree() {
  return ["admin", "wizard", "panel", "ask", "pin", "start"].every(id => !$(id) || $(id).classList.contains("hidden"));
}
function checkinEnd(type) {
  if (!checkinOpen) return;
  checkinOpen = false;
  logEvent("checkin-" + type);
}
function startCheckin() {
  checkinPending = false;
  lastCheckin = Date.now();
  wake();
  checkinOpen = true;
  const d = new Date();
  const spoken = [greetingSentence(d), t("todayIs", { weekday: fmtWeekday(d), date: fmtDate(d) }), t("checkinQ")].join(SEP);
  askScreen(t("checkinQ"), [
    [t("checkinOk"), () => { checkinEnd("ok"); say(t("allGood")); }, true],
    [t("checkinSomething"), checkinWhat]
  ], spoken);
}
function checkinWhat() {
  checkinEnd("something");
  wake();
  const o = [];
  for (const v of visitTitles()) o.push([t("visitAsk", { title: v }), () => { logEvent("worry", t("visitAsk", { title: v })); say(visitStatus(v)); }]);
  for (const w of data.worries.filter(w => w.question && w.answer).slice(0, 6)) o.push([w.question, () => { logEvent("worry", w.question); say(w.answer); }]);
  o.push([t("checkinOther"), openTalk], [t("checkinBack"), () => say(t("allGood")), true]);
  askScreen(t("checkinWhat"), o);
}
function checkinTick() {
  if (!checkinDue() || !screenFree()) return;
  if (data.checkin.onlyPresent && data.settings.camera && camStream && sleeping) checkinPending = true;
  else startCheckin();
}

/* ---------- Panels ---------- */

function openPanel(title, html) {
  $("panelTitle").textContent = title;
  $("panelBody").innerHTML = html;
  $("panel").classList.remove("hidden");
  $("home").classList.add("hidden");
}
function closePanel() {
  $("panel").classList.add("hidden");
  $("home").classList.remove("hidden");
  if (recognition) try { recognition.stop(); } catch (e) {}
  listening = false;
  if (mediaPlaying) { player.pause(); mediaPlaying = false; }
}

/* ---------- Etwas Schönes: messages, photos, music ---------- */

let mediaPlaying = false;
function playBlob(blob, onEnd) {
  speakSeq++; if ("speechSynthesis" in window) speechSynthesis.cancel();
  player.pause();
  player.src = URL.createObjectURL(blob);
  player.volume = 1;
  mediaPlaying = true;
  player.onended = () => { mediaPlaying = false; player.onended = null; if (onEnd) onEnd(); };
  player.play().catch(() => { mediaPlaying = false; });
}
function stopMedia() { player.pause(); mediaPlaying = false; document.querySelectorAll(".playing").forEach(e => e.classList.remove("playing")); }

async function openNice() {
  const [msgs, photos, music, links] = await Promise.all([mediaDb.all("message"), mediaDb.all("photo"), mediaDb.all("music"), mediaDb.all("link")]);
  if (!msgs.length && !photos.length && !music.length && !links.length) { openPanel(t("btnNice"), '<p class="answer">' + esc(t("niceEmpty")) + "</p>"); say(t("niceEmpty")); return; }
  const tiles = [];
  if (msgs.length) tiles.push(["m", t("niceMessages")]);
  if (photos.length) tiles.push(["p", t("nicePhotos")]);
  if (music.length) tiles.push(["s", t("niceMusic")]);
  if (links.length) tiles.push(["l", t("niceLinks")]);
  const show = { m: () => niceMessages(msgs), p: () => nicePhotos(photos, 0), s: () => niceMusic(music), l: () => niceLinks(links) };
  if (tiles.length === 1) return show[tiles[0][0]]();
  openPanel(t("btnNice"), '<div class="tiles">' + tiles.map(([k, l]) => '<button class="big" data-k="' + k + '">' + esc(l) + "</button>").join("") + "</div>");
  $("panelBody").querySelectorAll("[data-k]").forEach(b => b.onclick = () => show[b.dataset.k]());
  say(t("niceIntro"));
}
function niceMessages(msgs) {
  openPanel(t("niceMessages"), '<div class="list">' + msgs.map(m => {
    const p = data.family.find(f => f.id === m.personId);
    return '<button class="item msg" data-id="' + m.id + '">' + (p && p.photo ? '<img alt="" src="' + p.photo + '">' : '<div class="noimg"></div>') +
      "<span>" + esc(m.title || (p ? p.name : "")) + (p ? "<small>" + esc(p.relation || "") + "</small>" : "") + "</span></button>";
  }).join("") + '</div><button class="big" id="mediaStop">' + esc(t("stop")) + "</button>");
  $("mediaStop").onclick = stopMedia;
  $("panelBody").querySelectorAll("[data-id]").forEach(el => el.onclick = () => {
    stopMedia(); el.classList.add("playing");
    playBlob(msgs.find(x => x.id === el.dataset.id).blob, () => el.classList.remove("playing"));
  });
}
function nicePhotos(photos, i) {
  const ph = photos[i];
  openPanel(t("nicePhotos"), '<div class="photo-view"><img alt="" src="' + ph.dataUrl + '"><div class="cap">' + esc(ph.title || "") + "</div>" +
    (photos.length > 1 ? '<button class="big accent" id="photoNext">' + esc(t("nextPhoto")) + "</button>" : "") + "</div>");
  if ($("photoNext")) $("photoNext").onclick = () => nicePhotos(photos, (i + 1) % photos.length);
  if (ph.title) say(ph.title); else { $("bubble").textContent = ""; }
}
function niceMusic(music) {
  openPanel(t("niceMusic"), '<div class="list">' + music.map(m => '<button class="item msg" data-id="' + m.id + '"><span>' + esc(m.title) + "</span></button>").join("") +
    '</div><button class="big" id="mediaStop">' + esc(t("stop")) + "</button>");
  $("mediaStop").onclick = stopMedia;
  $("panelBody").querySelectorAll("[data-id]").forEach(el => el.onclick = () => {
    stopMedia(); el.classList.add("playing");
    playBlob(music.find(x => x.id === el.dataset.id).blob, () => el.classList.remove("playing"));
  });
}

function niceLinks(links) {
  openPanel(t("niceLinks"), '<div class="list">' + links.map(l => '<a class="item msg linkitem" target="_blank" rel="noopener" href="' + esc(l.url) + '"><span>' + esc(l.title) + "</span></a>").join("") + "</div>");
}

// Sort dropped or chosen files by type: pictures become photos, audio becomes music.
async function addMediaFiles(files) {
  let n = 0;
  for (const f of files) {
    const name = f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
    if (f.type.startsWith("image/")) {
      const dataUrl = await resizeImage(f, 1400).catch(() => null);
      if (dataUrl) { await mediaDb.put({ id: uid(), kind: "photo", title: "", dataUrl, created: Date.now() + n }); n++; }
    } else if (f.type.startsWith("audio/") || /\.(mp3|m4a|wav|aac|ogg)$/i.test(f.name)) {
      await mediaDb.put({ id: uid(), kind: "music", title: name, blob: f, created: Date.now() + n }); n++;
    }
  }
  return n;
}

function driveKey() { return data.drive.apiKey || (data.tts.provider === "google" ? data.tts.apiKey : ""); }
let driveBusy = false;
async function syncDrive(report) {
  if (driveBusy || !data.drive.folderUrl) return;
  driveBusy = true;
  const say = m => { data.drive.lastResult = m; if (report) report(m); };
  try {
    say("Gleiche ab …");
    const r = await driveSync(data.drive.folderUrl, driveKey(), blob => resizeImage(blob, 1400), (i, n) => { if (report) report("Lade " + i + " von " + n + " …"); });
    data.drive.lastSync = Date.now();
    say("Abgeglichen am " + new Date().toLocaleString(locale()) + ": " + r.total + " Dateien im Ordner, " + r.added + " neu, " + r.removed + " entfernt" + (r.failed ? ", " + r.failed + " fehlgeschlagen" : "") + ".");
  } catch (e) { say("Fehler: " + e.message); }
  save();
  driveBusy = false;
}

function adminNice(el) {
  el.insertAdjacentHTML("beforeend", '<p class="hint">Sprachnachrichten der Familie, Fotos von früher, Lieblingsmusik und Links. Eine vertraute Stimme beruhigt oft mehr als alles andere. Diese Inhalte liegen nur auf diesem Gerät und sind nicht in der Sicherungsdatei.</p>');
  const lists = document.createElement("div");
  const refresh = async () => {
    lists.innerHTML = "";
    const items = (await mediaDb.all()).filter(it => it.kind !== "rec");
    for (const it of items) {
      const c = document.createElement("div"); c.className = "card";
      if (it.kind === "photo") c.insertAdjacentHTML("beforeend", '<img class="thumb" src="' + it.dataUrl + '">');
      else if (it.kind === "link") c.insertAdjacentHTML("beforeend", '<p class="hint">Link: ' + esc(it.url) + "</p>");
      else { const a = document.createElement("audio"); a.controls = true; a.src = URL.createObjectURL(it.blob); c.appendChild(a); }
      const upd = async patch => { Object.assign(it, patch); await mediaDb.put(it); };
      c.appendChild(field(it.kind === "photo" ? "Was ist zu sehen? (wird vorgelesen)" : "Titel", it.title, v => upd({ title: v }),
        { placeholder: it.kind === "photo" ? "z. B. Das ist euer Garten im Sommer 1985" : "" }));
      if (it.kind === "music" || it.kind === "message") {
        c.appendChild(field("Art", it.kind === "music" ? "music" : "msg:" + (it.personId || ""), async v => {
          if (v === "music") await upd({ kind: "music", personId: "" });
          else { const pid = v.slice(4), p = data.family.find(f => f.id === pid); await upd({ kind: "message", personId: pid, title: it.title || (p ? t("messageFrom", { name: p.name }) : "Nachricht") }); }
          refresh();
        }, { options: [["music", "Musik"], ...data.family.map(f => ["msg:" + f.id, "Nachricht von " + f.name]), ["msg:", "Nachricht von jemand anderem"]] }));
      }
      c.appendChild(buttons([t("remove"), async () => { await mediaDb.del(it.id); refresh(); }, "danger"]));
      lists.appendChild(c);
    }
  };

  // Voice message
  const m = document.createElement("div"); m.className = "card";
  m.innerHTML = "<h3>Sprachnachricht aufnehmen</h3>";
  let who = (data.family[0] || {}).id || "", title = "";
  m.append(
    field("Von wem?", who, v => who = v, { options: [...data.family.map(f => [f.id, f.name]), ["", "Jemand anderes"]] }),
    field("Titel (optional)", "", v => title = v, { placeholder: "z. B. Gruß von Jobby" })
  );
  const recorder = createRecorder();
  const status = document.createElement("p"); status.className = "hint";
  const saveMsg = async blob => {
    const p = data.family.find(f => f.id === who);
    await mediaDb.put({ id: uid(), kind: "message", personId: who, title: title || (p ? t("messageFrom", { name: p.name }) : "Nachricht"), blob, created: Date.now() });
    toast(t("saved")); refresh();
  };
  m.append(buttons(["Aufnahme starten", async function () {
    if (!recorder.active) {
      try { await recorder.start(); this.textContent = "Aufnahme beenden und speichern"; this.classList.add("recording"); status.textContent = "Aufnahme läuft … sprich jetzt."; }
      catch (e) { status.textContent = "Mikrofon nicht verfügbar: " + e.message; }
    } else {
      const blob = await recorder.stop(); this.textContent = "Aufnahme starten"; this.classList.remove("recording"); status.textContent = "";
      if (blob && blob.size) saveMsg(blob);
    }
  }]), status);

  // One drop zone for everything
  const dz = document.createElement("label"); dz.className = "dropzone";
  dz.innerHTML = '<b>Fotos, Musik oder Sprachaufnahmen hier ablegen</b><span>oder antippen und auswählen, gern viele auf einmal</span><input type="file" accept="image/*,audio/*" multiple hidden>';
  const take = async files => {
    dz.classList.add("busy");
    try { const n = await addMediaFiles([...files]); toast(n ? n + " hinzugefügt" : "Keine passenden Dateien"); }
    catch (e) { toast("Speichern hat nicht geklappt. Ist die App zum Home-Bildschirm hinzugefügt?"); }
    dz.classList.remove("busy"); refresh();
  };
  dz.querySelector("input").onchange = ev => { take(ev.target.files); ev.target.value = ""; };
  ["dragenter", "dragover"].forEach(e => dz.addEventListener(e, ev => { ev.preventDefault(); dz.classList.add("over"); }));
  ["dragleave", "drop"].forEach(e => dz.addEventListener(e, ev => { ev.preventDefault(); dz.classList.remove("over"); }));
  dz.addEventListener("drop", ev => take(ev.dataTransfer.files));

  // Link
  const lk = document.createElement("div"); lk.className = "card";
  lk.innerHTML = '<h3>Link hinzufügen</h3><p class="hint">Zum Beispiel ein YouTube-Video, eine Playlist oder ein geteiltes Fotoalbum. Der Link öffnet sich im Browser und braucht Internet.</p>' +
    '<label>Titel</label><input id="niceLinkTitle" placeholder="z. B. Schlager von früher"><label>Link</label><input id="niceLinkUrl" type="url" placeholder="https://…">';
  lk.appendChild(buttons([t("add"), async () => {
    let url = lk.querySelector("#niceLinkUrl").value.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) url = "https://" + url;
    await mediaDb.put({ id: uid(), kind: "link", title: lk.querySelector("#niceLinkTitle").value.trim() || url, url, created: Date.now() });
    lk.querySelector("#niceLinkTitle").value = ""; lk.querySelector("#niceLinkUrl").value = ""; toast(t("saved")); refresh();
  }]));

  // Google Drive folder
  const dr = document.createElement("div"); dr.className = "card";
  dr.innerHTML = '<h3>Google-Drive-Ordner verbinden</h3><p class="hint">Die Familie legt Fotos und Musik in einen gemeinsamen Drive-Ordner, das Tablet holt sie sich von selbst (beim Start und alle paar Stunden). Was im Ordner gelöscht wird, verschwindet auch hier. ' +
    'Der Ordner muss freigegeben sein für „Jeder, der über den Link verfügt“ (Betrachter). Die Beschreibung einer Datei in Drive wird als Bildtext vorgelesen.</p>';
  const drStatus = document.createElement("p"); drStatus.className = "hint"; drStatus.textContent = data.drive.lastResult || "";
  dr.append(
    field("Link zum Ordner", data.drive.folderUrl, v => data.drive.folderUrl = v.trim(), { type: "url", placeholder: "https://drive.google.com/drive/folders/…" }),
    field("Google API-Schlüssel", data.drive.apiKey, v => data.drive.apiKey = v.trim(), { type: "password", placeholder: data.tts.provider === "google" && data.tts.apiKey ? "Leer lassen = Schlüssel der Stimme verwenden" : "",
      hint: "Derselbe Schlüssel wie für die Google-Stimme funktioniert, wenn im Google-Projekt zusätzlich die „Google Drive API“ aktiviert und beim Schlüssel erlaubt ist." }),
    buttons(["Jetzt abgleichen", async () => { await syncDrive(msg => drStatus.textContent = msg); refresh(); }]),
    drStatus
  );

  el.append(dz, dr, m, lk, lists);
  refresh();
}

// What today brings, one sentence per entry.
function todaySpeech(d = new Date()) {
  const upcoming = todaysEntries(d).filter(e => e.kind !== "hint");
  if (!upcoming.length) return t("nothingToday");
  return upcoming.map((e, i) => (i ? cap(entryTitle(e)) : t("today") + ": " + entryTitle(e)) + " " + timeText(e) + ".").join(SEP);
}
function openToday() {
  const list = todaysEntries();
  const html = '<p class="answer">' + esc(display(orientationSentence())) + "</p>" +
    (list.length ? '<div class="list">' + list.map(e => '<div class="item">' + esc(cap(entryTitle(e))) + "<small>" + esc(timeText(e)) + "</small></div>").join("") + "</div>"
      : '<p class="answer">' + esc(t("nothingToday")) + "</p>");
  openPanel(t("today"), html);
  say(orientationSentence() + SEP + todaySpeech());
}

function openFamily() {
  const people = data.family.filter(p => p.name);
  if (!people.length) { openPanel(t("btnFamily"), '<p class="answer">' + esc(t("familyEmpty")) + "</p>"); say(t("familyEmpty")); return; }
  const html = '<p class="answer" id="famAnswer"></p><div class="family">' + people.map(p =>
    '<button class="person" data-id="' + p.id + '">' +
    (p.photo ? '<img alt="" src="' + p.photo + '">' : '<div class="noimg"></div>') +
    '<div class="n">' + esc(p.name) + '</div><div class="r">' + esc(p.relation) + "</div></button>").join("") + "</div>";
  openPanel(t("familyIntro"), html);
  $("panelBody").querySelectorAll(".person").forEach(el => el.onclick = () => {
    const p = data.family.find(x => x.id === el.dataset.id);
    const text = personSentence(p);
    $("famAnswer").textContent = text;
    $("panel").scrollTop = 0;
    say(text);
  });
  say(t("familyIntro"));
}

function openWorries() {
  const html = '<div class="list">' + visitTitles().map(v => '<button class="item" data-visit="' + esc(v) + '">' + esc(t("visitAsk", { title: v })) + "</button>").join("") +
    data.worries.filter(w => w.question && w.answer).map(w => '<button class="item" data-id="' + w.id + '">' + esc(w.question) + "</button>").join("") + "</div>" +
    '<p class="answer" id="worryAnswer"></p>';
  openPanel(t("worryIntro"), html);
  $("panelBody").querySelectorAll("[data-visit]").forEach(el => el.onclick = () => {
    const a = visitStatus(el.dataset.visit);
    logEvent("worry", t("visitAsk", { title: el.dataset.visit }));
    $("worryAnswer").textContent = display(a);
    say(a);
  });
  $("panelBody").querySelectorAll("[data-id]").forEach(el => el.onclick = () => {
    const w = data.worries.find(x => x.id === el.dataset.id);
    logEvent("worry", w.question);
    $("worryAnswer").textContent = w.answer;
    say(w.answer);
  });
  speak(t("worryIntro"));
}

function emergencyContacts() {
  const marked = data.family.filter(p => p.prio > 0 && p.phone).sort((a, b) => a.prio - b.prio);
  return marked.length ? marked : data.family.filter(p => p.phone).slice(0, 3); // nobody marked: better someone than no one
}
function openHelp() {
  const list = emergencyContacts();
  const html = (list.length ? '<div class="list">' + list.map(p =>
    '<div class="contact">' + (p.photo ? '<img alt="" src="' + p.photo + '">' : '<div class="noimg"></div>') +
    '<div class="who">' + esc(p.name) + (p.relation ? ", " + esc(p.relation) : "") + "<small>" + esc(p.phone) + "</small></div>" +
    '<a class="callbtn" href="tel:' + esc(p.phone.replace(/[^+\d]/g, "")) + '">' + esc(t("call")) + "</a></div>").join("") + "</div>" : "") +
    '<p class="sos">' + esc(t("emergency")) + "</p>";
  openPanel(t("btnHelp"), html);
  if (list.length) {
    const p = list[0];
    say(t("helpIntro") + " " + p.name + (p.relation ? ", " + p.relation : "") + ": " + p.phone.split("").join(" ") + ".");
  } else say(t("noContacts"));
}

let recognition = null, talkHistory = [], listening = false;
function openTalk() {
  talkHistory = [];
  const html = '<div class="talk-row"><input id="talkInput" placeholder="' + esc(t("typeHere")) + '">' +
    '<button class="big" id="talkMic" aria-label="Mikrofon">🎤</button><button class="big accent" id="talkSend">' + esc(t("send")) + "</button></div>" +
    '<p class="answer" id="talkAnswer">' + esc(t("talkIntro")) + "</p>";
  openPanel(t("btnTalk", { persona: personaName() }), html);
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Rec) $("talkMic").classList.add("hidden");
  $("talkMic").onclick = () => {
    recognition = new Rec();
    recognition.lang = locale();
    recognition.interimResults = false;
    let heard = false;
    recognition.onresult = ev => { heard = true; $("talkInput").value = ev.results[0][0].transcript; ask(); };
    recognition.onerror = () => { listening = false; if ($("talkAnswer")) $("talkAnswer").textContent = t("micError"); };
    recognition.onend = () => { listening = false; if (!heard && $("talkAnswer") && $("talkAnswer").textContent === t("listening")) $("talkAnswer").textContent = t("micError"); };
    $("talkAnswer").textContent = t("listening");
    try { recognition.start(); listening = true; wake(); } catch (e) { $("talkAnswer").textContent = t("micError"); }
  };
  $("talkSend").onclick = ask;
  $("talkInput").onkeydown = e => { if (e.key === "Enter") ask(); };
  speak(t("talkIntro"));

  async function ask() {
    const q = $("talkInput").value.trim();
    if (!q) return;
    $("talkInput").value = "";
    logEvent("said", q);
    $("talkAnswer").textContent = t("thinking");
    const answer = await answerQuestion(q);
    $("talkAnswer").textContent = display(answer);
    say(answer);
  }
}

function localAnswer(q) {
  const s = q.toLowerCase();
  const words = s.split(/\W+/u).filter(w => w.length > 3);
  let best = null, bestScore = 0;
  for (const w of data.worries) {
    const score = words.filter(x => w.question.toLowerCase().includes(x)).length;
    if (score > bestScore) { best = w; bestScore = score; }
  }
  const visit = visitTitles().find(v => v.split(/\s+/).some(x => (x.length > 3 || /^[A-ZÄÖÜ]{2,}$/.test(x)) && s.includes(x.toLowerCase())));
  if (visit && (bestScore < 2)) return visitStatus(visit);
  if (best) return best.answer;
  if (/(tag|datum|uhr|zeit|heute|day|date|time|today)/.test(s)) return orientationSentence() + SEP + homeSentence();
  if (/(wo bin|zuhause|zu hause|where am i|home)/.test(s)) return homeSentence();
  const p = data.family.find(f => s.includes(f.name.toLowerCase().split(" ")[0]));
  if (p) return t("isYour", { name: p.name, relation: p.relation }) + (p.note ? ". " + p.note : "");
  return null;
}

function contextForAi() {
  const d = new Date();
  return [
    "Person: " + JSON.stringify(data.profile),
    "Jetzt: " + display(orientationSentence(d)) + " (genau " + fmtTime(d) + " Uhr)",
    "Familie: " + JSON.stringify(data.family.map(({ name, relation, note, phone, prio }) => ({ name, relation, note, phone, notfallPrio: prio || null }))),
    "Besuche jetzt: " + visitTitles().map(v => display(visitStatus(v, d))).join(" | "),
    "Heute: " + JSON.stringify(todaysEntries(d).map(({ title, from, to, say }) => ({ title, from, to, say }))),
    "Notizen der Familie aus der Einrichtung: " + JSON.stringify(SETUP_QUESTIONS.filter(([k]) => data.setupNotes[k]).map(([k, q]) => ({ frage: q, antwort: data.setupNotes[k] }))),
    "Wiederkehrende Sorgen und die Antworten, die die Familie dafür festgelegt hat: " + JSON.stringify(data.worries.map(({ question, answer }) => ({ question, answer })))
  ].join("\n");
}

async function answerQuestion(q) {
  const local = localAnswer(q);
  if (!aiConfigured(data.ai)) return local || t("noAi");
  const system =
    "Du bist " + personaName() + ", ein ruhiger, warmherziger Begleiter auf einem Tablet für einen Menschen mit Demenz. " +
    "Antworte in der Sprache " + (pack ? pack.name : "Deutsch") + ", in höchstens drei kurzen, einfachen Sätzen. " +
    "Duze die Person und sprich sie mit ihrem Rufnamen an, wenn es passt. Widersprich nie schroff, beruhige, gib Orientierung. " +
    "Wenn eine Frage zu einer hinterlegten Sorge passt, verwende genau die festgelegte Antwort der Familie. " +
    "Fragt die Person, ob jemand schon da war oder noch kommt, nenne die aktuelle Uhrzeit und das Zeitfenster aus dem Tagesplan. " +
    "Erfinde keine Fakten über Familie, Termine oder Gesundheit. Wenn du etwas nicht weißt, sag freundlich, dass ein Angehöriger helfen kann. " +
    "Gib keine medizinischen Ratschläge. Bei Anzeichen eines Notfalls nenne den ersten Notfallkontakt mit Nummer und die 112.\n\n" + contextForAi();
  talkHistory.push({ role: "user", content: q });
  try {
    const a = await aiChat(data.ai, system, talkHistory.slice(-8), { effort: "low", maxTokens: 2000 });
    talkHistory.push({ role: "assistant", content: a });
    return a || local || t("noAi");
  } catch (e) {
    talkHistory.pop();
    return local || t("noAi");
  }
}

/* ---------- PIN + Admin ---------- */

function askPin() {
  $("pinInput").value = ""; $("pinErr").textContent = "";
  $("pinReset").classList.add("hidden"); $("pinNew").classList.add("hidden"); $("pinForgot").classList.remove("hidden");
  $("pin").classList.remove("hidden");
  setTimeout(() => $("pinInput").focus(), 50);
}
$("pinOk").onclick = () => {
  if ($("pinInput").value === String(data.pin)) { $("pin").classList.add("hidden"); openAdmin(); }
  else $("pinErr").textContent = t("wrongPin");
};
$("pinCancel").onclick = () => $("pin").classList.add("hidden");

// Forgotten PIN: a sum that relatives solve easily but that protects against accidental changes.
let pinSum = 0;
function newPinTask() {
  const x = 12 + Math.floor(Math.random() * 30), y = 13 + Math.floor(Math.random() * 30);
  pinSum = x + y;
  $("pinTask").textContent = x + " + " + y + " = ?";
  $("pinTaskInput").value = "";
}
$("pinForgot").onclick = () => { $("pinForgot").classList.add("hidden"); $("pinReset").classList.remove("hidden"); newPinTask(); $("pinTaskInput").focus(); };
$("pinTaskOk").onclick = () => {
  if (Number($("pinTaskInput").value) === pinSum) { $("pinErr").textContent = ""; $("pinReset").classList.add("hidden"); $("pinNew").classList.remove("hidden"); $("pinNewInput").value = ""; $("pinNewInput").focus(); }
  else { $("pinErr").textContent = "Das stimmt leider nicht. Bitte nochmal."; newPinTask(); }
};
$("pinNewOk").onclick = () => {
  const v = $("pinNewInput").value.trim();
  if (v.length < 4) { $("pinErr").textContent = "Bitte mindestens 4 Ziffern"; return; }
  data.pin = v; save(); $("pin").classList.add("hidden"); toast("Neue PIN gespeichert"); openAdmin();
};
$("pinInput").onkeydown = e => { if (e.key === "Enter") $("pinOk").click(); };

$("gearBtn").onclick = askPin;

// Long-press the avatar (1.5 s) to open settings
(() => {
  let timer = null;
  const el = $("avatarBtn");
  const start = () => { timer = setTimeout(askPin, 1500); };
  const end = () => clearTimeout(timer);
  el.addEventListener("touchstart", start, { passive: true }); el.addEventListener("touchend", end);
  el.addEventListener("mousedown", start); el.addEventListener("mouseup", end); el.addEventListener("mouseleave", end);
})();

const ADMIN_TABS = [
  ["family", "Familie"], ["schedule", "Tagesplan"], ["worries", "Sorgen"], ["nice", "Schönes"], ["person", "Person"], ["helper", "Helfer & Stimme"],
  ["interview", "Im Gespräch einrichten"], ["behaviour", "Verhalten"], ["log", "Verlauf"], ["ai", "KI"], ["backup", "Sichern & Zurücksetzen"]
];
let adminTab = "family", updateReady = false;

function openAdmin() {
  $("admin").classList.remove("hidden");
  $("home").classList.add("hidden");
  $("panel").classList.add("hidden");
  renderAdmin();
}
$("adminClose").onclick = () => {
  $("admin").classList.add("hidden");
  $("home").classList.remove("hidden");
  renderAvatars(); renderHome(); startCamera();
};

function renderAdmin() {
  $("adminTabs").innerHTML = ADMIN_TABS.map(([k, l]) => '<button data-k="' + k + '" class="' + (k === adminTab ? "on" : "") + '">' + l + "</button>").join("");
  $("adminTabs").querySelectorAll("button").forEach(b => b.onclick = () => { adminTab = b.dataset.k; renderAdmin(); });
  const body = $("adminBody");
  $("updateBar").classList.toggle("hidden", !updateReady);
  $("voiceBar").classList.toggle("hidden", voiceReady() || adminTab === "helper");
  const keep = renderAdmin.last === adminTab ? $("admin").scrollTop : 0; // stay where you are, do not jump to the top
  renderAdmin.last = adminTab;
  body.innerHTML = "";
  ({ person: adminPerson, helper: adminHelper, family: adminFamily, schedule: adminSchedule, worries: adminWorries,
     nice: adminNice, behaviour: adminBehaviour, log: adminLog, ai: adminAi, interview: adminInterview, backup: adminBackup })[adminTab](body);
  // Rarely needed settings go under "Mehr Optionen"
  const adv = [...body.children].filter(c => c.dataset && c.dataset.adv);
  if (adv.length) {
    const d = document.createElement("details");
    d.innerHTML = "<summary>Mehr Optionen</summary>";
    adv.forEach(a => d.appendChild(a));
    body.appendChild(d);
  }
  $("admin").scrollTop = keep;
}
// After "add": show the new entry and put the cursor in it.
function showNewCard() {
  renderAdmin();
  const cards = $("adminBody").querySelectorAll(".card");
  const c = cards[cards.length - 1];
  if (!c) return;
  c.scrollIntoView({ block: "center" });
  const i = c.querySelector("input, textarea"); if (i) i.focus();
}

function field(label, value, onChange, opts = {}) {
  const wrap = document.createElement("div");
  const id = "f" + uid();
  let input;
  if (opts.type === "textarea") input = document.createElement("textarea");
  else if (opts.options) {
    input = document.createElement("select");
    input.innerHTML = opts.options.map(([v, l]) => '<option value="' + esc(v) + '">' + esc(l) + "</option>").join("");
  } else { input = document.createElement("input"); input.type = opts.type || "text"; }
  input.id = id;
  if (opts.type === "checkbox") input.checked = !!value; else input.value = value ?? "";
  if (opts.placeholder) input.placeholder = opts.placeholder;
  input.onchange = () => { onChange(opts.type === "checkbox" ? input.checked : input.value); save(); toast(t("saved")); };
  wrap.innerHTML = '<label for="' + id + '">' + esc(label) + "</label>";
  wrap.appendChild(input);
  if (opts.hint) wrap.insertAdjacentHTML("beforeend", '<p class="hint">' + esc(opts.hint) + "</p>");
  if (opts.advanced) wrap.dataset.adv = "1";
  if (opts.type === "checkbox") wrap.className = "check";
  return wrap;
}
function buttons(...list) {
  const d = document.createElement("div"); d.className = "btns";
  for (const [label, fn, cls] of list) { const b = document.createElement("button"); b.textContent = label; if (cls) b.className = cls; b.onclick = cls === "danger" ? function () {
      if (!b.classList.contains("confirm")) {
        b.classList.add("confirm"); b.textContent = "Wirklich? Zum Bestätigen nochmal tippen";
        setTimeout(() => { b.classList.remove("confirm"); b.textContent = label; }, 5000);
        return;
      }
      fn.call(b);
    } : fn.bind(b);
    d.appendChild(b); }
  return d;
}
function card(...children) { const c = document.createElement("div"); c.className = "card"; children.forEach(ch => c.appendChild(ch)); return c; }

function adminPerson(el) {
  const p = data.profile;
  el.append(
    field("Vollständiger Name", p.name, v => p.name = v),
    field("Rufname (so wird die Person angesprochen)", p.callName, v => p.callName = v),
    field("Geburtsjahr", p.birthYear, v => p.birthYear = v, { type: "number", advanced: true }),
    field("Ort", p.city, v => p.city = v, { hint: "Wird gesagt: „Du bist zu Hause in …“" }),
    field("Adresse", p.address, v => p.address = v, { advanced: true }),
    field("Über die Person (Beruf früher, Hobbys, Lieblingsthemen)", p.about, v => p.about = v, { type: "textarea", hint: "Hilft der KI, persönlich und passend zu antworten." }),
    field("PIN für die Einstellungen", data.pin, v => { if (v.trim().length >= 4) data.pin = v.trim(); else { toast("Die PIN braucht mindestens 4 Ziffern"); setTimeout(renderAdmin, 0); } }, { hint: "Mindestens 4 Ziffern. Die Einstellungen öffnest du über das Zahnrad oben rechts." })
  );
}

function adminHelper(el) {
  el.append(
    field("Helfer", data.persona, async v => { data.persona = v; renderAvatars(); await loadVoicePack(); renderAdmin(); }, { options: [["nora", "Nora (weiblich)"], ["aron", "Aron (männlich)"]] }),
    field("Eigener Name für den Helfer (optional)", data.personaName, v => data.personaName = v, { placeholder: personaName(), advanced: true })
  );
  const photo = document.createElement("div");
  photo.dataset.adv = "1";
  photo.innerHTML = '<label>Eigenes Bild für den Helfer (optional)</label><input type="file" accept="image/*">';
  photo.querySelector("input").onchange = async ev => { data.personaPhoto = await resizeImage(ev.target.files[0], 300); save(); renderAvatars(); toast(t("saved")); };
  const rmPhoto = buttons(["Bild entfernen", () => { data.personaPhoto = ""; save(); renderAvatars(); }]); rmPhoto.dataset.adv = "1";
  el.append(photo, rmPhoto);

  const langs = [["de", "Deutsch"], ["en", "English"], ...Object.values(data.customPacks).map(p => [p.code, p.name + " (geladen)"])];
  el.append(field("Sprache", data.lang, async v => { data.lang = v; await loadPack(v); await loadVoicePack(); renderAdmin(); }, { options: langs }));

  const tts = data.tts;
  el.insertAdjacentHTML("beforeend", '<h3>Stimme</h3><p class="hint">Nora und Aron sprechen nur mit einer natürlichen Stimme. Dafür braucht es einmalig einen Schlüssel von Google (empfohlen, im Normalfall kostenlos) oder OpenAI. Jeder Satz wird nur einmal erzeugt und dann auf dem Gerät gespeichert. Am besten einmal alles vorab vertonen: dann antwortet der Helfer sofort, auch ohne Internet. Was keine Stimme hat, bleibt still und steht als Text auf dem Bildschirm. Die Computerstimme des Tablets springt nie von selbst ein.</p>' +
    '<p class="hint"><b>' + (voicePack ? "Sprachpaket vorhanden:" : "Noch kein Sprachpaket für diese Sprache:") + "</b> " +
    (voicePack ? personaName() + " spricht Tag, Uhrzeit, Begrüßung und Standardsätze auch ohne Schlüssel." : "Ohne Schlüssel sind nur eigene Aufnahmen zu hören.") +
    " Persönliche Sätze könnt ihr bei Sorgen, Familie und Tagesplan selbst einsprechen.</p>");
  el.append(field("Stimme", tts.provider, v => { tts.provider = v; tts.allowDevice = v === "device"; tts.voices = { nora: "", aron: "" }; save(); renderAdmin(); },
    { options: [["none", "Keine Stimme (nur Text auf dem Bildschirm)"], ["google", "Google Chirp 3 HD, natürlich (empfohlen)"], ["openai", "OpenAI, natürlich"], ["device", "Computerstimme des Tablets (klingt künstlich, nicht empfohlen)"]] }));
  if (tts.provider === "device") {
    const voices = ("speechSynthesis" in window ? speechSynthesis.getVoices() : []).filter(v => v.lang.toLowerCase().startsWith(locale().slice(0, 2)));
    el.append(field("Computerstimme für " + personaName(), data.voices[data.persona], v => data.voices[data.persona] = v,
      { options: [["", "Automatisch"], ...voices.map(v => [v.name, v.name + " (" + v.lang + ")"])] }));
  }
  if (tts.provider === "google" || tts.provider === "openai") {
    const preset = TTS_PRESETS[tts.provider];
    el.append(
      field("API-Schlüssel für den Sprachdienst", tts.apiKey, v => tts.apiKey = v, { type: "password",
        hint: tts.provider === "google" ? "Google Cloud Konsole: Text-to-Speech API aktivieren, dann unter APIs & Dienste > Anmeldedaten einen API-Schlüssel anlegen und auf die Text-to-Speech API beschränken." : "platform.openai.com > API keys." }),
      field("Stimme für Nora", tts.voices.nora, v => tts.voices.nora = v, { options: [["", "Standard (" + preset.voices.nora[0] + ")"], ...preset.voices.nora.map(x => [x, x])] }),
      field("Stimme für Aron", tts.voices.aron, v => tts.voices.aron = v, { options: [["", "Standard (" + preset.voices.aron[0] + ")"], ...preset.voices.aron.map(x => [x, x])] })
    );
    if (tts.provider === "openai") el.append(field("Sprechweise (Anweisung an die Stimme)", tts.instructions, v => tts.instructions = v, { type: "textarea", placeholder: "Sprich warm, ruhig, deutlich und etwas langsamer als normal …" }));
    const out = document.createElement("p"); out.className = "hint";
    el.append(buttons(["Stimme testen", async () => {
      speechReady = true; out.textContent = "Erzeuge …";
      try {
        const blob = await ttsAudio(tts, "Hallo" + (callName() ? " " + callName() : "") + ", ich bin " + personaName() + ". Schön, dass du da bist.", { persona: data.persona, langCode: locale(), rate: data.settings.speechRate });
        player.src = URL.createObjectURL(blob); await player.play(); out.textContent = "OK";
      } catch (e) { out.textContent = "Fehler: " + e.message; }
    }], ["Gespeicherte Sätze löschen", async () => { await ttsDb.clear(); data.tts.prefetchedAt = 0; save(); toast("Gelöscht"); }]), out);

    // Voice everything ahead, so the helper answers at once, offline and always with the same voice.
    const pre = document.createElement("p"); pre.className = "hint";
    const when = data.tts.prefetchedAt ? new Date(data.tts.prefetchedAt).toLocaleString(locale()) : "";
    pre.textContent = data.tts.prefetchedFor === voiceSignature() && when
      ? "Zuletzt vorab vertont: " + when + ". Neue Tage und Einträge kommen jeden Tag von selbst dazu."
      : "Noch nicht vorab vertont. Danach spricht der Helfer sofort und auch ohne Internet mit dieser Stimme.";
    el.append(buttons(["Alle Sätze jetzt vorab vertonen", async () => {
      save();
      if (!cloudVoiceReady()) { pre.textContent = "Bitte zuerst einen Sprachdienst und Schlüssel eintragen."; return; }
      pre.textContent = "Bereite vor …";
      const r = await prefetchSpeech((n, total, failed) => { pre.textContent = "Vertone Satz " + n + " von " + total + (failed ? " (" + failed + " fehlgeschlagen)" : "") + " …"; });
      pre.textContent = r.failed
        ? r.failed + " von " + r.total + " Sätzen gingen nicht. Bitte Internet und Schlüssel prüfen und noch einmal tippen."
        : "Fertig: " + r.total + " Sätze sind auf dem Gerät gespeichert.";
    }]), pre);

    // For the maintainers: the pack that lets every family hear Nora and Aron without a key.
    const pk = document.createElement("div"); pk.dataset.adv = "1";
    const pkOut = document.createElement("p"); pkOut.className = "hint";
    pk.innerHTML = '<h3>Sprachpaket für alle Familien erzeugen</h3><p class="hint">Vertont mit den oben gewählten Stimmen von Nora und Aron alle allgemeinen Sätze (rund ' + packCatalog().length + ' je Figur) und lädt sie als eine Datei herunter. Diese Datei wird einmal in die App eingebaut, danach braucht keine Familie mehr einen Schlüssel für Tag, Uhrzeit und Standardsätze. Dauert einige Minuten, bitte das Fenster offen lassen.</p>';
    pk.append(buttons(["Sprachpaket erzeugen und herunterladen", async function () {
      if (!cloudVoiceReady()) { pkOut.textContent = "Bitte zuerst Stimme und Schlüssel eintragen."; return; }
      this.disabled = true;
      const r = await buildVoicePack((n, total, failed) => { pkOut.textContent = "Vertone " + n + " von " + total + (failed ? " (" + failed + " fehlgeschlagen)" : "") + " …"; });
      this.disabled = false;
      pkOut.textContent = r.failed >= r.total / 20 ? r.failed + " von " + r.total + " Sätzen gingen nicht. Bitte Schlüssel und Internet prüfen und noch einmal tippen. Schon fertige Sätze bleiben gespeichert."
        : "Fertig. Die Datei liegt jetzt in deinen Downloads." + (r.failed ? " " + r.failed + " Sätze fehlen noch, ein zweiter Durchlauf ergänzt sie." : "");
    }]), pkOut);
    el.append(pk);
  }
  el.append(field("Schriftgröße", String(data.settings.fontScale || 1), v => { data.settings.fontScale = Number(v); applyFontScale(); }, { options: [["0.85", "Kleiner"], ["1", "Normal"], ["1.15", "Groß"], ["1.3", "Sehr groß"]] }));
  el.append(field("Sprechtempo", data.settings.speechRate, v => data.settings.speechRate = v, { options: [["0.75", "Langsam"], ["0.9", "Ruhig"], ["1", "Normal"]] }));
  el.append(buttons(["Probe hören", () => { speechReady = true; speak(t(greetingWord(new Date().getHours())) + (callName() ? ", " + callName() : "") + ". Ich bin " + personaName() + "."); }]));

  const lp = document.createElement("div");
  lp.dataset.adv = "1";
  lp.innerHTML = '<label>Sprachpaket laden (.json)</label><input type="file" accept=".json,application/json"><p class="hint">Ein Sprachpaket ist eine Datei wie lang/de.json mit übersetzten Texten. So kann jede Muttersprache ergänzt werden.</p>';
  lp.querySelector("input").onchange = async ev => {
    try {
      const p = JSON.parse(await ev.target.files[0].text());
      if (!p.code || !p.texts) throw new Error("code/texts fehlen");
      data.customPacks[p.code] = p; save(); toast("Sprachpaket " + p.name + " geladen"); renderAdmin();
    } catch (e) { toast("Ungültiges Sprachpaket: " + e.message); }
  };
  el.append(lp);
}

let famOpen = null;
function adminFamily(el) {
  const addBtn = () => buttons(["+ Person hinzufügen", () => {
    const p = { id: uid(), name: "", relation: "", note: "", phone: "", prio: 0, photo: "" };
    data.family.push(p); famOpen = p.id; save(); renderAdmin();
    const c = $("adminBody").querySelector(".fam-open");
    if (c) { c.scrollIntoView({ block: "center" }); c.querySelector("input").focus(); }
  }]);
  el.insertAdjacentHTML("beforeend", '<p class="hint">' + (data.family.length ? data.family.length + (data.family.length === 1 ? " Person" : " Personen") + " hinterlegt. Zum Ändern eine Person antippen." : "Noch niemand hinterlegt.") + "</p>");
  el.append(addBtn());
  for (const p of data.family) {
    const open = famOpen === p.id;
    const head = document.createElement("button");
    head.className = "fam-row";
    head.innerHTML = (p.photo ? '<img class="thumb" src="' + p.photo + '">' : '<span class="thumb"></span>') +
      '<span class="fam-name"><b>' + esc(p.name || "Neue Person") + "</b><small>" + esc([p.relation, p.phone].filter(Boolean).join(" · ") || "Noch keine Angaben") + "</small></span>" +
      (p.prio ? '<span class="badge">Notfall ' + p.prio + "</span>" : "") + '<span class="fam-edit">' + (open ? "Schließen" : "Bearbeiten") + "</span>";
    head.onclick = () => { famOpen = open ? null : p.id; renderAdmin(); };
    if (!open) { el.append(head); continue; }
    const img = document.createElement("div");
    img.innerHTML = "<label>Foto</label>" + (p.photo ? '<img class="thumb" src="' + p.photo + '">' : "") + '<input type="file" accept="image/*">';
    img.querySelector("input").onchange = async ev => {
      try { p.photo = await resizeImage(ev.target.files[0], 480); save(); renderAdmin(); } catch (e) { toast("Das Foto konnte nicht gelesen werden"); }
    };
    if (p.photo) img.append(buttons(["Foto entfernen", () => { p.photo = ""; save(); renderAdmin(); }]));
    const rerender = fn => v => { fn(v); setTimeout(() => { if (famOpen === p.id && !$("adminBody").contains(document.activeElement)) renderAdmin(); }, 0); };
    const c = card(
      head,
      field("Name", p.name, v => p.name = v, { placeholder: "z. B. Anna" }),
      field("Wer ist das für sie?", p.relation, v => p.relation = v, { placeholder: "z. B. deine Tochter, dein Enkel, deine Nachbarin" }),
      field("Telefonnummer", p.phone, v => p.phone = v, { type: "tel" }),
      field("Notfallkontakt", String(p.prio || 0), rerender(v => p.prio = Number(v)), { options: [["0", "Nein"], ["1", "Ja, zuerst anrufen (1)"], ["2", "Ja, als Zweites (2)"], ["3", "Ja, als Drittes (3)"]] }),
      field("Notiz", p.note, v => p.note = v, { placeholder: "z. B. wohnt in Köln, kommt sonntags" }),
      img,
      recordField("family:" + p.id, "Eigener Gruß, z. B. „Ich bin Anna, deine Tochter. Ich hab dich lieb.“"),
      buttons([t("remove"), () => { data.family = data.family.filter(x => x !== p); dropRec(p.id); famOpen = null; save(); renderAdmin(); }, "danger"],
        ["Fertig", () => { famOpen = null; renderAdmin(); toast(t("saved")); }])
    );
    c.classList.add("fam-open");
    el.append(c);
  }
  if (data.family.length > 3) el.append(addBtn());
}

function daysField(e) {
  const d = document.createElement("div");
  d.innerHTML = "<label>Wochentage</label>";
  const box = document.createElement("div"); box.className = "days";
  ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].forEach((n, i) => {
    const l = document.createElement("label");
    const c = document.createElement("input"); c.type = "checkbox"; c.checked = (e.days || []).includes(i);
    c.onchange = () => { e.days = c.checked ? [...new Set([...(e.days || []), i])] : e.days.filter(x => x !== i); save(); };
    l.append(c, n); box.appendChild(l);
  });
  d.appendChild(box);
  return d;
}

// One open entry at a time, the rest is a short list: easier to overview and to add to.
const openEntry = {};
function entryList(el, tab, items, { addLabel, make, title, sub, badge, form, remove }) {
  const add = () => buttons([addLabel, () => {
    const it = make(); items.push(it); openEntry[tab] = it.id; save(); renderAdmin();
    const c = $("adminBody").querySelector(".fam-open");
    if (c) { c.scrollIntoView({ block: "center" }); const i = c.querySelector("input:not([type=checkbox]), textarea"); if (i) i.focus(); }
  }]);
  el.append(add());
  for (const it of items) {
    const open = openEntry[tab] === it.id;
    const head = document.createElement("button");
    head.className = "fam-row";
    head.innerHTML = '<span class="fam-name"><b>' + esc(title(it)) + "</b><small>" + esc(sub(it)) + "</small></span>" +
      (badge && badge(it) ? '<span class="badge calm">' + esc(badge(it)) + "</span>" : "") + '<span class="fam-edit">' + (open ? "Schließen" : "Bearbeiten") + "</span>";
    head.onclick = () => { openEntry[tab] = open ? null : it.id; renderAdmin(); };
    if (!open) { el.append(head); continue; }
    const c = card(head, ...form(it), buttons(
      [t("remove"), () => { remove(it); dropRec(it.id); openEntry[tab] = null; save(); renderAdmin(); }, "danger"],
      ["Fertig", () => { openEntry[tab] = null; renderAdmin(); toast(t("saved")); }]));
    c.classList.add("fam-open");
    el.append(c);
  }
  if (items.length > 3) el.append(add());
}
const KIND_LABEL = { event: "Termin", visit: "Besuch", hint: "Hinweis" };
function daysText(days) {
  const d = [...(days || [])].sort();
  if (d.length === 7) return "jeden Tag";
  if (d.join() === "0,1,2,3,4") return "Mo bis Fr";
  return d.map(i => ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"][i]).join(", ") || "kein Tag gewählt";
}
function adminSchedule(el) {
  el.insertAdjacentHTML("beforeend", '<p class="hint">Termine (z. B. Tagespflege, Pflegedienst) und Hinweise (z. B. „Bitte nicht kipplüften, lieber kurz Stoßlüften“). Mit Zeitfenster („bis“) sagt der Helfer nur ungefähr, wann es passiert.</p>');
  data.schedule.sort((a, b) => (toMin(a.from) ?? 0) - (toMin(b.from) ?? 0));
  entryList(el, "schedule", data.schedule, {
    addLabel: "+ Termin oder Hinweis hinzufügen",
    make: () => ({ id: uid(), kind: "event", title: "", days: [0, 1, 2, 3, 4, 5, 6], from: "09:00", to: "", remindBefore: 15, repeatEvery: 0, say: "" }),
    title: e => cap(e.title || e.say || "Neuer Eintrag"),
    sub: e => daysText(e.days) + ", " + e.from + (e.to ? " bis " + e.to : "") + " Uhr",
    badge: e => KIND_LABEL[e.kind],
    remove: e => { data.schedule = data.schedule.filter(x => x !== e); },
    form: e => {
      const times = document.createElement("div"); times.className = "grid2";
      const checkTimes = () => { if (e.to && toMin(e.to) <= toMin(e.from)) setTimeout(() => toast("Achtung: „Bis“ liegt vor „Von“"), 50); };
      times.append(field("Von", e.from, v => { e.from = v; checkTimes(); }, { type: "time" }), field("Bis (optional, Zeitfenster)", e.to, v => { e.to = v; checkTimes(); }, { type: "time" }));
      const rem = document.createElement("div"); rem.className = "grid2";
      rem.append(field("Erinnern Minuten vorher", e.remindBefore, v => e.remindBefore = v, { type: "number" }),
        field("Wiederholen alle … Minuten (0 = nein)", e.repeatEvery, v => e.repeatEvery = v, { type: "number" }));
      return [
        field("Art", e.kind, v => e.kind = v, { options: [["event", "Termin"], ["visit", "Besuch (jemand kommt ins Haus)"], ["hint", "Hinweis (nur Erinnerung)"]] }),
        field("Titel", e.title, v => e.title = v, { placeholder: "z. B. die Tagespflege", hint: "Bei Besuchen so, wie man es im Satz sagt, z. B. „die AWO“. Dann kann die Person fragen: „Kommt die AWO noch?“" }),
        daysField(e), times, rem,
        field("Was der Helfer sagen soll (optional)", e.say, v => e.say = v, { type: "textarea", placeholder: "z. B. Gleich kommt die AWO wegen deiner Tabletten." }),
        recordField("schedule:" + e.id, "Erinnerung mit eigener Stimme (optional)")
      ];
    }
  });
}

function adminWorries(el) {
  el.insertAdjacentHTML("beforeend", '<p class="hint">Sorgen oder Fragen, die immer wieder kommen, und die ruhige Antwort, die immer gleich klingen soll.</p>');
  entryList(el, "worries", data.worries, {
    addLabel: "+ Sorge hinzufügen",
    make: () => ({ id: uid(), question: "", answer: "" }),
    title: w => w.question || "Neue Sorge",
    sub: w => w.answer || "Noch keine Antwort hinterlegt",
    remove: w => { data.worries = data.worries.filter(x => x !== w); },
    form: w => [
      field("Sorge / Frage", w.question, v => w.question = v, { placeholder: "Der Boden ist voller Staub" }),
      field("Antwort", w.answer, v => w.answer = v, { type: "textarea", placeholder: "Der Boden ist sauber. Er ist weiß lasiert, deshalb sieht er so hell aus." }),
      recordField("worry:" + w.id, "Antwort mit eigener Stimme (empfohlen)"),
      buttons(["Antwort zur Probe hören", () => { speechReady = true; speak(w.answer); }])
    ]
  });
}

function adminBehaviour(el) {
  const s = data.settings;
  el.append(
    field("Kamera zum Erkennen von Bewegung nutzen (empfohlen)", s.camera, v => s.camera = v, { type: "checkbox", hint: "Die Kamera erkennt nur Bewegung. Es wird nichts aufgenommen oder gespeichert. Ohne Kamera weckt eine Berührung den Bildschirm." }),
    field("Empfindlichkeit (1 = wenig, 30 = sehr empfindlich)", s.sensitivity, v => s.sensitivity = v, { type: "number", advanced: true }),
    field("Begrüßen höchstens alle … Minuten", s.greetEveryMin, v => s.greetEveryMin = v, { type: "number", hint: "z. B. 60: Bei Bewegung höchstens einmal pro Stunde ansprechen." }),
    field("„Brauchst du etwas?“ höchstens alle … Minuten (0 = nie)", s.askEveryMin, v => s.askEveryMin = v, { type: "number" }),
    field("Regelmäßig nachfragen, ob alles in Ordnung ist", data.checkin.on, v => data.checkin.on = v, { type: "checkbox", hint: "Sagt den Wochentag und das Datum und fragt: „Ist alles in Ordnung bei dir?“ Die Antworten stehen unter „Verlauf“." }),
    field("Nachfragen alle … Minuten", data.checkin.everyMin, v => data.checkin.everyMin = v, { type: "number", hint: "z. B. 30 oder 60." }),
    field("Nachfragen von", data.checkin.from, v => data.checkin.from = v, { type: "time" }),
    field("Nachfragen bis", data.checkin.to, v => data.checkin.to = v, { type: "time" }),
    field("Nur nachfragen, wenn jemand vor dem Tablet ist", data.checkin.onlyPresent, v => data.checkin.onlyPresent = v, { type: "checkbox", hint: "Braucht die Kamera. Die Frage wartet dann, bis sich jemand bewegt. Ohne Haken oder ohne Kamera wird pünktlich in den Raum gefragt." }),
    field("Bildschirm dimmen nach … Minuten ohne Bewegung", s.sleepAfterMin, v => s.sleepAfterMin = v, { type: "number", advanced: true }),
    field("Nachtruhe von", s.nightFrom, v => s.nightFrom = v, { type: "time", advanced: true }),
    field("Nachtruhe bis", s.nightTo, v => s.nightTo = v, { type: "time", advanced: true }),
    field("Was nachts gesagt wird", s.nightMessage, v => s.nightMessage = v, { type: "textarea", advanced: true })
  );
  el.insertAdjacentHTML("beforeend", '<p class="hint">Tipp: Damit die App nicht verlassen werden kann, auf dem iPad „Geführter Zugriff“ einschalten (Einstellungen > Bedienungshilfen > Geführter Zugriff) und dann dreimal die Seitentaste drücken.</p>');
}

const LOG_LABELS = { "checkin-ok": "Nachfrage: Alles gut", "checkin-something": "Nachfrage: Mich beschäftigt etwas", "checkin-none": "Nachfrage: keine Antwort", worry: "Sorge", said: "Gesagt oder gefragt" };
function adminLog(el) {
  const week = data.log.filter(e => e.ts > Date.now() - 7 * 86400000);
  const n = type => week.filter(e => e.type === type).length;
  const asked = n("checkin-ok") + n("checkin-something") + n("checkin-none");
  let html = '<p class="hint">Hier steht, wie die Nachfragen beantwortet wurden und was die Person beschäftigt. Der Verlauf liegt nur auf diesem Gerät und in der Sicherungsdatei.</p>' +
    "<h3>Letzte 7 Tage</h3><p>" + asked + " Nachfragen: " + n("checkin-ok") + " mal alles gut, " + n("checkin-something") + " mal beschäftigt sie etwas, " + n("checkin-none") + " mal keine Antwort.</p>";
  const counts = {};
  week.filter(e => e.type === "worry").forEach(e => counts[e.text] = (counts[e.text] || 0) + 1);
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (top.length) html += "<h3>Häufigste Sorgen</h3><ul>" + top.map(([q, c]) => "<li>" + esc(q) + " (" + c + " mal)</li>").join("") + "</ul>";
  el.insertAdjacentHTML("beforeend", html);
  const said = week.filter(e => e.type === "said").reverse().slice(0, 15);
  if (said.length) {
    el.insertAdjacentHTML("beforeend", "<h3>Was gesagt oder gefragt wurde</h3>");
    for (const e of said) {
      const row = document.createElement("div"); row.className = "card";
      row.innerHTML = "<p>" + esc(logTime(e.ts)) + ": „" + esc(e.text) + "“</p>";
      row.appendChild(buttons(["Als Sorge mit fester Antwort anlegen", () => {
        const w = { id: uid(), question: e.text, answer: "" }; data.worries.push(w); openEntry.worries = w.id; save(); adminTab = "worries"; renderAdmin();
      }]));
      el.appendChild(row);
    }
  }
  const all = data.log.slice(-80).reverse();
  el.insertAdjacentHTML("beforeend", "<h3>Verlauf</h3>" + (all.length ? "<ul>" + all.map(e =>
    "<li>" + esc(logTime(e.ts)) + ": " + esc(LOG_LABELS[e.type] || e.type) + (e.text ? ": " + esc(e.text) : "") + "</li>").join("") + "</ul>" : "<p>Noch keine Einträge.</p>"));
  el.append(buttons(
    ["Als Tabelle herunterladen", () => {
      const csv = "Datum;Uhrzeit;Art;Text\n" + data.log.map(e => { const d = new Date(e.ts);
        return [d.toLocaleDateString("de-DE"), fmtTime(d), LOG_LABELS[e.type] || e.type, '"' + (e.text || "").replace(/"/g, '""') + '"'].join(";"); }).join("\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
      a.download = "nora-aron-verlauf-" + todayKey() + ".csv"; a.click();
    }],
    ["Verlauf löschen", () => { data.log = []; save(); renderAdmin(); }, "danger"]
  ));
}
function logTime(ts) { const d = new Date(ts); return fmtWeekday(d).slice(0, 2) + " " + d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }) + " " + fmtTime(d); }

function adminAi(el) {
  const ai = data.ai;
  el.insertAdjacentHTML("beforeend", '<p class="hint">Optional. Ohne KI funktionieren Uhr, Tagesplan, Familie und Sorgen trotzdem. Mit KI kann die Person frei Fragen stellen und die Einrichtung im Gespräch funktioniert. Der Schlüssel bleibt nur auf diesem Gerät.</p>');
  el.append(
    field("Anbieter", ai.provider, v => {
      ai.provider = v;
      const p = AI_PRESETS[v];
      if (p) { ai.model = p.model; ai.baseUrl = p.baseUrl; }
      save(); renderAdmin();
    }, { options: [["", "Keine KI"], ...Object.entries(AI_PRESETS).map(([k, p]) => [k, p.label])] })
  );
  if (!ai.provider) return;
  el.append(
    field("Modell", ai.model, v => ai.model = v, { hint: "Modellname des Anbieters, frei änderbar." }),
    field("API-Schlüssel", ai.apiKey, v => ai.apiKey = v, { type: "password" }),
    field("Adresse (nur ändern, wenn nötig)", ai.baseUrl, v => ai.baseUrl = v, { advanced: true })
  );
  const out = document.createElement("p"); out.className = "hint";
  el.append(buttons(["Verbindung testen", async () => {
    out.textContent = "Teste …";
    try { out.textContent = "OK: " + await aiChat(ai, "Antworte mit genau einem kurzen Satz auf Deutsch.", [{ role: "user", content: "Sag Hallo." }], { maxTokens: 1000 }); }
    catch (e) { out.textContent = "Fehler: " + e.message; }
  }]), out);
}

// Guided questions: relatives rarely think of everything on their own.
const SETUP_QUESTIONS = [
  ["name", "Wie heißt die Person, und wie wird sie am liebsten angesprochen?", "Voller Name, Rufname, Geburtsjahr, Wohnort."],
  ["family", "Wer gehört zur Familie, und wer kommt regelmäßig vorbei?", "Name, wer das für sie ist (Tochter, Nachbar …), Telefonnummer."],
  ["emergency", "Wen soll man im Notfall zuerst anrufen, und wen danach?", "Reihenfolge und Telefonnummern."],
  ["visits", "Wer kommt an welchen Tagen und um welche Uhrzeit ins Haus?", "Pflegedienst, Tagespflege, Essen auf Rädern, Putzhilfe. Auch: Wer gibt die Medikamente?"],
  ["day", "Wie sieht ein normaler Tag aus?", "Aufstehen, Mahlzeiten, Mittagsruhe, Schlafenszeit."],
  ["dates", "Welche festen Termine gibt es in der Woche?", "Arzt, Friseur, Kirche, Besuch, Lieblingssendung."],
  ["questions", "Welche Fragen stellt sie immer wieder? Und welche Antwort beruhigt sie?", "Zum Beispiel: „War der Pflegedienst schon da?“"],
  ["fears", "Worüber macht sie sich Sorgen, auch wenn es gar nicht stimmt?", "Zum Beispiel Staub, Diebstahl, verlorenes Geld. Was hilft dann?"],
  ["reminders", "Woran soll sie erinnert werden?", "Trinken, Lüften, Brille, Schlüssel, Herd aus, Tür abschließen."],
  ["evening", "Was passiert am späten Nachmittag und in der Nacht?", "Wird sie unruhig, will sie nach Hause oder nach draußen? Was beruhigt sie?"],
  ["joy", "Was macht ihr Freude?", "Musik und Lieder, Fotos, Tiere, Themen von früher, Beruf, Hobbys."],
  ["avoid", "Worüber soll man besser nicht sprechen? Und was sagt man stattdessen?", "Zum Beispiel verstorbene Angehörige oder das frühere Zuhause."],
  ["home", "Wo sind wichtige Dinge in der Wohnung?", "Toilette, Brille, Telefon, Getränke, Hausschlüssel."],
  ["language", "Welche Sprache oder welcher Dialekt ist ihr am vertrautesten?", "Auch: Du oder Sie? Ein Kosename?"]
];
let setupStep = 0;
function setupGuide(el, results) {
  const box = document.createElement("div"); box.className = "card";
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  const stop = () => { const r = rec; rec = null; if (r) r.stop(); };
  const draw = () => {
    stop();
    box.innerHTML = "";
    const answered = SETUP_QUESTIONS.filter(([k]) => (data.setupNotes[k] || "").trim()).length;
    if (setupStep >= SETUP_QUESTIONS.length) {
      const status = document.createElement("p"); status.className = "hint";
      box.insertAdjacentHTML("beforeend", "<h3>Geschafft</h3><p>" + answered + " von " + SETUP_QUESTIONS.length + " Fragen sind beantwortet. Die Antworten sind gespeichert und ihr könnt sie jederzeit ergänzen.</p>");
      box.append(buttons(
        ["Antworten in die App übernehmen", async () => {
          if (!aiConfigured(data.ai)) { status.textContent = "Zum automatischen Übernehmen bitte zuerst unter „KI“ einen Anbieter einrichten. Bis dahin könnt ihr die Angaben von Hand unter Familie, Tagesplan und Sorgen eintragen."; return; }
          const text = SETUP_QUESTIONS.filter(([k]) => (data.setupNotes[k] || "").trim()).map(([k, q]) => "Frage: " + q + "\nAntwort: " + data.setupNotes[k]).join("\n\n");
          if (!text) { status.textContent = "Es ist noch keine Frage beantwortet."; return; }
          status.textContent = "Werte aus …";
          try { showProposals(results, await extractFromConversation(text)); status.textContent = "Bitte unten prüfen und auswählen, was übernommen werden soll."; }
          catch (e) { status.textContent = "Fehler: " + e.message; }
        }],
        ["Fragen nochmal durchgehen", () => { setupStep = 0; draw(); }]
      ), status);
      return;
    }
    const [k, q, help] = SETUP_QUESTIONS[setupStep];
    box.insertAdjacentHTML("beforeend", '<p class="hint">Frage ' + (setupStep + 1) + " von " + SETUP_QUESTIONS.length + "</p><h3>" + esc(q) + '</h3><p class="hint">' + esc(help) + "</p>");
    const ta = document.createElement("textarea");
    ta.style.minHeight = "120px";
    ta.placeholder = "Antwort tippen, diktieren oder mit „Zuhören“ einfach erzählen.";
    ta.value = data.setupNotes[k] || "";
    ta.oninput = () => { data.setupNotes[k] = ta.value; save(); };
    const go = n => { setupStep = Math.max(0, setupStep + n); draw(); };
    const row = [];
    if (Rec) row.push(["🎤 Zuhören", function () {
      if (rec) { stop(); this.textContent = "🎤 Zuhören"; return; }
      rec = new Rec(); rec.lang = locale(); rec.continuous = true; rec.interimResults = false;
      rec.onresult = ev => { for (let i = ev.resultIndex; i < ev.results.length; i++) if (ev.results[i].isFinal) ta.value += (ta.value ? " " : "") + ev.results[i][0].transcript.trim(); ta.oninput(); };
      rec.onend = () => { if (rec) try { rec.start(); } catch (e) {} };
      rec.onerror = ev => { if (ev.error === "not-allowed" || ev.error === "service-not-allowed") { rec = null; this.textContent = "🎤 Zuhören"; toast("Mikrofon nicht erlaubt. Bitte tippen oder mit der Tastatur diktieren."); } };
      try { rec.start(); } catch (e) { rec = null; toast("Zuhören geht auf diesem Gerät nicht. Bitte tippen oder diktieren."); return; }
      this.textContent = "■ Zuhören beenden";
    }]);
    row.push(["Frage vorlesen", () => speak(q)]);
    if (setupStep > 0) row.push(["Zurück", () => go(-1)]);
    row.push([setupStep === SETUP_QUESTIONS.length - 1 ? "Fertig" : "Weiter", () => go(1)]);
    box.append(ta, buttons(...row));
  };
  draw();
  el.appendChild(box);
}

function adminInterview(el) {
  const guideResults = document.createElement("div");
  el.insertAdjacentHTML("beforeend", '<p class="hint">Die Fragen führen euch durch alles Wichtige. Ihr müsst nicht alles beantworten und könnt jederzeit später weitermachen.</p>');
  setupGuide(el, guideResults);
  el.appendChild(guideResults);
  el.insertAdjacentHTML("beforeend",
    '<h3>Oder frei erzählen</h3><p class="hint">Setzt euch mit dem Tablet an den Tisch und erzählt: wer zur Familie gehört, wie der Tag abläuft, welche Termine es gibt, welche Sorgen immer wieder kommen. ' +
    "Danach macht die KI daraus Vorschläge, die ihr einzeln bestätigt. Die Aufnahme wird nicht gespeichert, nur der Text unten.</p>");
  const ta = document.createElement("textarea");
  ta.style.minHeight = "220px";
  ta.placeholder = "Hier erscheint das Gespräch. Ihr könnt auch mit dem Mikrofon der Tastatur diktieren oder tippen.";
  ta.value = sessionStorage.getItem("interview") || "";
  ta.oninput = () => sessionStorage.setItem("interview", ta.value);
  const status = document.createElement("p"); status.className = "hint";
  const results = document.createElement("div");
  let rec = null;
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  el.append(ta, buttons(
    ...(Rec ? [["Zuhören starten", () => {
      if (rec) return;
      rec = new Rec(); rec.lang = locale(); rec.continuous = true; rec.interimResults = false;
      rec.onresult = ev => { for (let i = ev.resultIndex; i < ev.results.length; i++) if (ev.results[i].isFinal) ta.value += (ta.value ? " " : "") + ev.results[i][0].transcript; ta.oninput(); };
      rec.onend = () => { if (rec) try { rec.start(); } catch (e) {} };
      rec.start(); status.textContent = personaName() + " hört zu …";
    }], ["Zuhören beenden", () => { const r = rec; rec = null; if (r) r.stop(); status.textContent = "Beendet."; }]] : []),
    ["Auswerten", async () => {
      if (!aiConfigured(data.ai)) { status.textContent = "Dafür bitte zuerst unter „KI-Modell“ einen Anbieter einrichten."; return; }
      if (!ta.value.trim()) return;
      status.textContent = "Werte aus …";
      try { showProposals(results, await extractFromConversation(ta.value)); status.textContent = "Bitte prüfen und auswählen, was übernommen werden soll."; }
      catch (e) { status.textContent = "Fehler: " + e.message; }
    }]
  ), status, results);
}

async function extractFromConversation(text) {
  const system =
    "Du hilfst Angehörigen, eine Begleit-App für einen Menschen mit Demenz einzurichten. Du bekommst ein Gesprächsprotokoll. " +
    "Ziehe nur Fakten heraus, die ausdrücklich genannt werden. Erfinde nichts. Antworte nur mit einem JSON-Objekt dieser Form:\n" +
    '{"profile":{"name":"","callName":"","birthYear":"","city":"","address":"","about":""},' +
    '"family":[{"name":"","relation":"aus Sicht der Person, z. B. dein Sohn","note":""}],' +
    '"schedule":[{"kind":"event|visit|hint","title":"","days":[0-6, Montag=0],"from":"HH:MM","to":"HH:MM oder leer","remindBefore":15,"repeatEvery":0,"say":"freundlicher Satz in Du-Form"}],' +
    '"worries":[{"question":"","answer":"ruhige, freundliche Antwort in Du-Form"}]}\n' +
    "Lass Felder leer oder Listen leer, wenn nichts genannt wurde.\n\nBisher bekannt: " + contextForAi();
  const answer = await aiChat(data.ai, system, [{ role: "user", content: text }], { effort: "medium", maxTokens: 16000 });
  return aiParseJson(answer);
}

function showProposals(el, p) {
  el.innerHTML = "";
  const items = [];
  const add = (label, apply) => {
    const c = document.createElement("label"); c.className = "card proposal";
    const box = document.createElement("input"); box.type = "checkbox"; box.checked = true; box.style.width = "auto";
    c.append(box, " " + label); el.appendChild(c); items.push({ box, apply });
  };
  for (const [k, v] of Object.entries(p.profile || {})) if (v) add("Person – " + k + ": " + v, () => data.profile[k] = v);
  for (const f of p.family || []) if (f.name) add("Familie: " + f.name + " (" + f.relation + ")" + (f.note ? " – " + f.note : ""), () => data.family.push({ id: uid(), photo: "", ...f }));
  for (const s of p.schedule || []) if (s.title) add("Tagesplan: " + s.title + ", " + (s.days || []).map(i => ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"][i]).join(" ") + " " + s.from + (s.to ? "–" + s.to : ""), () => data.schedule.push({ id: uid(), remindBefore: 15, repeatEvery: 0, say: "", to: "", ...s }));
  for (const w of p.worries || []) if (w.question) add("Sorge: „" + w.question + "“ → „" + w.answer + "“", () => data.worries.push({ id: uid(), ...w }));
  if (!items.length) { el.textContent = "Keine neuen Angaben gefunden."; return; }
  el.append(buttons(["Ausgewählte übernehmen", () => {
    items.filter(i => i.box.checked).forEach(i => i.apply());
    save(); toast("Übernommen"); sessionStorage.removeItem("interview"); renderAdmin();
  }]));
}

function downloadBackup() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  a.download = "nora-aron-sicherung-" + todayKey() + ".json"; a.click();
}
function adminBackup(el) {
  el.insertAdjacentHTML("beforeend", '<p class="hint">Alle Einstellungen als Datei sichern oder auf ein anderes Tablet übertragen. Die Datei enthält persönliche Daten und den API-Schlüssel: bitte sicher aufbewahren.</p>');
  const imp = document.createElement("div");
  imp.innerHTML = "<label>Sicherung laden</label><input type=\"file\" accept=\".json,application/json\">";
  imp.querySelector("input").onchange = async ev => {
    try { data = fixVoice(deepMerge(structuredClone(DEFAULT_DATA), JSON.parse(await ev.target.files[0].text()))); save(); await loadPack(data.lang); toast("Geladen"); renderAdmin(); }
    catch (e) { toast("Datei ungültig"); }
  };
  el.append(buttons(["Sicherung herunterladen", downloadBackup]), imp);

  el.insertAdjacentHTML("beforeend", '<h3>Zurücksetzen</h3>');
  el.append(
    field("PIN ändern", "", v => { if (v.trim().length >= 4) data.pin = v.trim(); else setTimeout(() => toast("Nicht geändert: bitte mindestens 4 Ziffern"), 50); }, { type: "password", placeholder: "Neue PIN" }),
    buttons(
      ["Ersteinrichtung neu starten", () => {
        $("admin").classList.add("hidden"); $("home").classList.remove("hidden"); openWizard();
      }],
      ["Gespeicherte Sätze der Stimme löschen", async () => { await ttsDb.clear(); toast("Gelöscht"); }]
    ),
    buttons(["Alles löschen und neu beginnen", () => {
      downloadBackup();
      setTimeout(() => { localStorage.removeItem(STORE_KEY); ttsDb.clear(); mediaDb.clear(); sessionStorage.clear(); location.reload(); }, 1500);
    }, "danger"])
  );
  el.insertAdjacentHTML("beforeend", '<p class="hint">„Ersteinrichtung neu starten“ behält Familie, Tagesplan und Sorgen. „Alles löschen“ entfernt alles von diesem Gerät. Vorher wird automatisch eine Sicherung heruntergeladen.</p>');
}

/* ---------- Utils ---------- */

function resizeImage(file, max) {
  return new Promise((resolve, reject) => {
    if (!file) return reject();
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}
function toast(msg) {
  const d = document.createElement("div"); d.className = "toast"; d.textContent = msg;
  document.body.appendChild(d); setTimeout(() => d.remove(), 2200);
}

/* ---------- Start ---------- */

$("btnToday").onclick = openToday;
$("btnFamily").onclick = openFamily;
$("btnWorry").onclick = openWorries;
$("btnTalk").onclick = openTalk;
$("btnHelp").onclick = openHelp;
$("btnNice").onclick = openNice;
$("panelBack").onclick = closePanel;

["pointerdown", "keydown"].forEach(ev => document.addEventListener(ev, () => {
  if (!speechReady && $("start").classList.contains("hidden") && $("wizard").classList.contains("hidden")) {
    speechReady = true; unlockAudio(); keepScreenOn(); wake(); lastGreet = Date.now(); greet(); return;
  }
  const wasSleeping = sleeping;
  wake();
  if (wasSleeping && Date.now() - lastGreet >= (Number(data.settings.greetEveryMin) || 0) * 60000) { lastGreet = Date.now(); greet(); }
}, true));

$("startGo").onclick = () => {
  speechReady = true;
  unlockAudio();
  $("start").classList.add("hidden");
  keepScreenOn();
  openWizard();
};
$("startImport").onchange = async ev => {
  try {
    data = fixVoice(deepMerge(structuredClone(DEFAULT_DATA), JSON.parse(await ev.target.files[0].text()))); save(); await loadPack(data.lang);
    speechReady = true; unlockAudio(); keepScreenOn();
    $("start").classList.add("hidden");
    await loadVoicePack();
    applyFontScale(); renderAvatars(); renderHome(); startCamera(); lastGreet = Date.now(); greet();
  } catch (e) { toast("Diese Datei ist keine gültige Sicherung"); }
};
function renderWelcomeAvatars() {
  const keep = [data.persona, data.personaPhoto];
  data.personaPhoto = "";
  document.querySelectorAll("[data-wlav]").forEach(el => { data.persona = el.dataset.wlav; el.innerHTML = avatarSvg(); });
  [data.persona, data.personaPhoto] = keep;
}

/* ---------- First-run wizard: one question per screen ---------- */

function openWizard() {
  const w = $("wizard");
  w.classList.remove("hidden");
  const rerun = !!(data.profile.callName || data.profile.name);
  const draft = { callName: data.profile.callName || "", name: data.profile.name || "", persona: data.persona, city: data.profile.city || "", family: [], pin: "" };
  const steps = [
    () => step("Für wen richtest du die App ein?",
      '<label class="wz-label">Rufname</label><input id="wzCall" placeholder="z. B. Elvira" autocomplete="off"><label class="wz-label">Nachname (optional)</label><input id="wzName" placeholder="z. B. Muster" autocomplete="off">',
      () => { draft.callName = $("wzCall").value.trim(); draft.name = (draft.callName + " " + $("wzName").value.trim()).trim(); return !!draft.callName; },
      () => { $("wzCall").value = draft.callName; $("wzName").value = draft.name.replace(draft.callName, "").trim(); }),
    () => step("Wer soll " + draft.callName + " begleiten?",
      '<div class="wz-choice"><button data-p="nora"><div class="avatar big" data-wzav="nora"></div>Nora</button><button data-p="aron"><div class="avatar big" data-wzav="aron"></div>Aron</button></div>',
      () => true,
      () => {
        const keep = data.persona;
        w.querySelectorAll("[data-wzav]").forEach(el => { data.persona = el.dataset.wzav; el.innerHTML = avatarSvg(); });
        data.persona = keep;
        w.querySelectorAll("[data-p]").forEach(b => b.onclick = () => { draft.persona = b.dataset.p; next(); });
      }, true),
    () => step("Wo wohnt " + draft.callName + "?", '<input id="wzCity" placeholder="Ort, z. B. Köln" autocomplete="off">',
      () => { draft.city = $("wzCity").value.trim(); return true; }, () => { $("wzCity").value = draft.city; }),
    () => step("Wer gehört zur Familie?",
      '<div id="wzFam"></div><div class="grid2"><input id="wzFName" placeholder="Name, z. B. Jobby"><input id="wzFRel" placeholder="z. B. dein Schwiegersohn"></div>' +
      '<input id="wzFPhone" type="tel" placeholder="Telefonnummer (optional)">' +
      '<label class="wz-check"><input id="wzFSos" type="checkbox"> Notfallkontakt (wird in dieser Reihenfolge angezeigt)</label>' +
      '<label class="wz-photo">Foto (optional)<input id="wzFPhoto" type="file" accept="image/*"></label><button id="wzFAdd" class="accent">+ Diese Person hinzufügen</button><p class="wz-small">Danach kannst du gleich die nächste Person eintragen. Weitere gehen auch später in den Einstellungen.</p>',
      () => { addFam(); return true; },
      () => { renderFam(); $("wzFAdd").onclick = async () => {
        if (!$("wzFName").value.trim()) { toast("Bitte zuerst einen Namen eintragen"); $("wzFName").focus(); return; }
        if (photoBusy) await photoBusy;
        addFam(); renderFam(); toast("Hinzugefügt"); $("wzFName").focus();
      }; }),
    () => step("Schütze die Einstellungen mit einer PIN", '<input id="wzPin" inputmode="numeric" maxlength="8" placeholder="4 Ziffern">',
      () => { draft.pin = $("wzPin").value.trim(); return draft.pin.length >= 4 || (rerun && !draft.pin); },
      () => { if (rerun) $("wzPin").placeholder = "Leer lassen = bisherige PIN behalten"; }),
    () => step(draft.callName + " ist eingerichtet",
      '<p class="wz-small">Diese drei Dinge machen die App erst richtig hilfreich. Du kannst sie jetzt oder später erledigen:</p>' +
      '<div class="wz-nextsteps">' +
      '<button data-go="schedule"><b>Tagesplan eintragen</b><span>Wer kommt wann? Pflegedienst, Tagespflege, Mahlzeiten.</span></button>' +
      '<button data-go="worries"><b>Sorgen hinterlegen</b><span>Fragen, die immer wieder kommen, und die beruhigende Antwort.</span></button>' +
      '<button data-go="helper"><b>Stimme einrichten</b><span>Bis dahin zeigt die App Texte an, spricht aber nicht.</span></button>' +
      "</div>" +
      '<p class="wz-small">Tipp fürs iPad: In Safari auf Teilen tippen und „Zum Home-Bildschirm“ wählen. Dann läuft die App im Vollbild und nichts geht verloren.</p>',
      () => { finish(false); return false; },
      () => w.querySelectorAll("[data-go]").forEach(b => b.onclick = () => { finish(false); adminTab = b.dataset.go; openAdmin(); }),
      false, "Zum Startbildschirm")
  ];
  let i = 0;
  let pendingPhoto = null, photoBusy = null;
  function addFam() {
    const name = $("wzFName") && $("wzFName").value.trim();
    if (!name) return;
    const phone = $("wzFPhone").value.trim();
    const prio = $("wzFSos").checked ? draft.family.filter(f => f.prio > 0).length + 1 : 0;
    draft.family.push({ id: uid(), name, relation: $("wzFRel").value.trim(), note: "", phone, prio, photo: pendingPhoto || "" });
    pendingPhoto = null; ["wzFName", "wzFRel", "wzFPhone", "wzFPhoto"].forEach(id => $(id).value = ""); $("wzFSos").checked = false;
  }
  function renderFam() {
    $("wzFam").innerHTML = [...data.family, ...draft.family].map(f => '<div class="wz-fam">' + (f.photo ? '<img src="' + f.photo + '">' : "") + "<span>" + esc(f.name) + (f.relation ? ", " + esc(f.relation) : "") + (f.prio ? " – Notfallkontakt " + f.prio : "") + "</span>" +
      (draft.family.includes(f) ? '<button data-del="' + f.id + '">Entfernen</button>' : "") + "</div>").join("");
    $("wzFam").querySelectorAll("[data-del]").forEach(b => b.onclick = () => { draft.family = draft.family.filter(f => f.id !== b.dataset.del); renderFam(); });
    $("wzFPhoto").onchange = ev => { photoBusy = resizeImage(ev.target.files[0], 480).then(p => { pendingPhoto = p; }).catch(() => { pendingPhoto = null; toast("Das Foto konnte nicht gelesen werden"); }); };
  }
  const STEP_NAMES = ["Person", "Begleitung", "Zuhause", "Familie", "PIN", "Fertig"];
  const STEP_LEADS = [
    "Mit dem Rufnamen wird sie angesprochen.",
    "Eine vertraute Figur, die immer gleich aussieht und gleich klingt.",
    "Damit die Antwort auf „Wo bin ich?“ stimmt.",
    "Mit Foto erkennt sie ihre Liebsten leichter. Notfallkontakte erscheinen unter „Ich brauche Hilfe“.",
    "So kann nichts versehentlich verstellt werden. Die Einstellungen öffnest du später über das Zahnrad oben rechts.",
    "Das Wichtigste steht. Ab jetzt begleitet " + "die App durch den Tag."
  ];
  function step(title, html, ok, after, noNext, nextLabel) {
    w.innerHTML = '<div class="wz"><aside class="wz-side"><div class="wz-brand">Nora &amp; Aron</div><ol class="wz-steps">' +
      STEP_NAMES.map((n, k) => '<li class="' + (k < i ? "done" : k === i ? "now" : "") + '"><span>' + (k < i ? "✓" : k + 1) + "</span>" + n + "</li>").join("") + "</ol>" +
      '<div class="wz-sidefoot">Alle Angaben bleiben auf diesem Gerät.</div></aside>' +
      '<div class="wz-box"><p class="wz-count">Schritt ' + (i + 1) + " von " + steps.length + '</p><div class="wz-bar"><span style="width:' + Math.round((i + 1) / steps.length * 100) + '%"></span></div>' +
      "<h2>" + esc(title) + '</h2><p class="wz-lead">' + esc(STEP_LEADS[i]) + "</p>" + html +
      '<div class="wz-nav">' + (i > 0 ? '<button id="wzBack">Zurück</button>' : "<span></span>") +
      (noNext ? "" : '<button class="accent" id="wzNext">' + esc(nextLabel || "Weiter") + "</button>") + "</div></div></div>";
    w._ok = ok;
    if ($("wzBack")) $("wzBack").onclick = () => { i--; steps[i](); };
    if ($("wzNext")) $("wzNext").onclick = next;
    w.querySelectorAll(".wz-box input:not([type=file]):not([type=checkbox])").forEach(inp => inp.addEventListener("keydown", e => { if (e.key === "Enter" && inp.id !== "wzFName" && inp.id !== "wzFRel" && inp.id !== "wzFPhone") next(); }));
    const first = w.querySelector("input:not([type=file])"); if (first) setTimeout(() => first.focus(), 50);
    if (after) after();
  }
  function next() { if (w._ok && !w._ok()) return; i++; if (i < steps.length) steps[i](); }
  function finish(imported) {
    if (!imported) {
      data.profile.callName = draft.callName; data.profile.name = draft.name; data.profile.city = draft.city;
      data.persona = draft.persona; data.family.push(...draft.family); if (draft.pin) data.pin = draft.pin;
      save();
      loadVoicePack();
    }
    w.classList.add("hidden");
    renderAvatars(); renderHome(); startCamera();
    lastGreet = Date.now(); greet();
  }
  steps[0]();
}

document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") keepScreenOn(); });
const startedAt = Date.now();
let lastPrefetchTry = 0;

setInterval(() => {
  renderHome();
  checkReminders();
  checkinTick();
  if (data.drive.folderUrl && navigator.onLine && Date.now() - (data.drive.lastSync || 0) > 3 * 3600000 && $("admin").classList.contains("hidden")) { data.drive.lastSync = Date.now(); syncDrive(); }
  if (prefetchDue() && Date.now() - startedAt > 60000 && Date.now() - lastPrefetchTry > 30 * 60000) { lastPrefetchTry = Date.now(); prefetchSpeech().catch(() => {}); }
  if (Date.now() - startedAt > 30000) keepVoicePack().catch(() => {});
  if (mediaPlaying || listening) lastActivity = Date.now(); // do not dim while music plays or someone is speaking
  if (!sleeping && Date.now() - lastActivity > (Number(data.settings.sleepAfterMin) || 2) * 60000) goSleep();
}, 5000);

(async () => {
  await loadPack(data.lang);
  await Promise.all([loadVoicePack(), loadRecordings().catch(() => {})]);
  applyFontScale();
  renderAvatars();
  renderWelcomeAvatars();
  renderHome();
  $("bubble").onclick = () => { if (lastSaid) speak(lastSaid); };
  // Already set up: show the clock right away (e.g. after a restart at night). The first touch switches the voice on.
  if (data.profile.name || data.profile.callName) {
    $("start").classList.add("hidden");
    $("bubble").textContent = voiceReady() ? t("tapForVoice") : "";
    keepScreenOn(); startCamera();
  }
  if ("serviceWorker" in navigator) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register("sw.js").then(reg => setInterval(() => reg.update().catch(() => {}), 3600000)).catch(() => {});
    // A new version arrived while the app was open: offer it in the settings (a silent reload would mute the voice until the next touch).
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (had) { updateReady = true; if (!$("admin").classList.contains("hidden")) renderAdmin(); } });
  }
  if ("speechSynthesis" in window) speechSynthesis.onvoiceschanged = () => {};
})();
