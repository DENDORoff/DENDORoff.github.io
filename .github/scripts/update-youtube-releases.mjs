import fs from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

/* --- limits: 8 newest releases, 24 audio files maximum --- */
const MAX_RELEASES = 8;
const MAX_FILES = 24;
const ARTIST = "DENDOR";
const DIR = "music";
const MANIFEST = `${DIR}/releases.json`;
const RELEASES_URL = "https://www.youtube.com/@deworld_ru/releases";
const dryRun = process.argv.includes("--dry-run");

const headers = {
  "user-agent": "Mozilla/5.0 (compatible; DENDOR-bio/1.0; +https://dendor.de-world.net)",
  "accept-language": "ru-RU,ru;q=0.9,en;q=0.8",
};

/* ---------- helpers ---------- */
function extractJsonObject(text, marker) {
  const at = text.indexOf(marker);
  if (at < 0) return null;
  let i = at + marker.length;
  while (i < text.length && /\s/.test(text[i])) i++;
  if (text[i] !== "{") return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let j = i; j < text.length; j++) {
    const c = text[j];
    if (inString) {
      if (escaped) escaped = false;
      else if (c === "\\") escaped = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') { inString = true; continue; }
    if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) return JSON.parse(text.slice(i, j + 1));
    }
  }
  return null;
}

function walk(node, visit) {
  if (Array.isArray(node)) {
    for (const v of node) walk(v, visit);
  } else if (node && typeof node === "object") {
    visit(node);
    for (const v of Object.values(node)) walk(v, visit);
  }
}

function textOf(node) {
  if (!node) return "";
  if (typeof node === "string") return node;
  if (Array.isArray(node.runs)) return node.runs.map((r) => r.text || "").join("");
  if (node.content) return String(node.content);
  return String(node.simpleText || "");
}

function safeName(s) {
  return String(s || "")
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function versionOf(title) {
  const s = String(title || "").toLowerCase();
  if (/\b(ultra|super)[\s-]?slowed\b/.test(s)) return "super slowed";
  if (/\bslowed\b/.test(s)) return "slowed";
  if (/\b(sped|speed)[\s-]?up\b/.test(s)) return "speed up";
  return "original";
}

function versionLabel(v) {
  return { "speed up": "Speed Up", slowed: "Slowed", "super slowed": "Super Slowed" }[v] || "Original";
}

function fileName(release, version) {
  const base = safeName(release);
  return version === "original"
    ? `${base} - ${ARTIST}.mp3`
    : `${base} (${versionLabel(version)}) - ${ARTIST}.mp3`;
}

async function fetchHtml(url) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return res.text();
}

const CLIENTS = ["web_safari", "tv", "android_vr", "web"];
const cookieFile = process.env.YOUTUBE_COOKIES_FILE &&
  fs.existsSync(process.env.YOUTUBE_COOKIES_FILE)
  ? process.env.YOUTUBE_COOKIES_FILE
  : null;
// Локальный запуск: можно взять cookies прямо из браузера, без файла и секрета.
const cookiesFromBrowser = !cookieFile && process.env.YOUTUBE_COOKIES_FROM_BROWSER
  ? process.env.YOUTUBE_COOKIES_FROM_BROWSER
  : null;

async function download(videoId, file) {
  const url = `https://www.youtube.com/watch?v=${videoId}`;
  const template = file.replace(/\.mp3$/i, "") + ".%(ext)s";
  // С куки достаточно стандартного клиента; без них пробуем запасные.
  const attempts = cookieFile || cookiesFromBrowser ? [null] : [null, ...CLIENTS];
  let lastError = null;
  for (const client of attempts) {
    const args = [
      "-m", "yt_dlp",
      "--no-playlist", "--no-warnings",
      "--socket-timeout", "20", "--retries", "1",
      "-f", "bestaudio/best",
      "-x", "--audio-format", "mp3", "--audio-quality", "160K",
      "-o", template,
    ];
    if (cookieFile) args.push("--cookies", cookieFile);
    else if (cookiesFromBrowser) args.push("--cookies-from-browser", cookiesFromBrowser);
    else if (client) args.push("--extractor-args", `youtube:player_client=${client}`);
    args.push(url);
    try {
      await execFileAsync("python", args, { timeout: 300000, maxBuffer: 8 * 1024 * 1024 });
      if (fs.existsSync(file) && fs.statSync(file).size >= 10000) return;
      lastError = new Error("no usable output");
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError || new Error("download failed");
}

/* ---------- read previous manifest (for dedupe + cleanup) ---------- */
let previous = { tracks: [] };
try {
  const parsed = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
  if (Array.isArray(parsed.tracks)) previous = parsed;
} catch {
  /* first run */
}
const previousFiles = new Set(previous.tracks.map((t) => t.file).filter(Boolean));
const knownIds = new Set(previous.tracks.map((t) => t.id).filter(Boolean));

/* ---------- 1. newest albums from the Releases tab ---------- */
const releasesHtml = await fetchHtml(RELEASES_URL);
const releasesData = extractJsonObject(releasesHtml, "var ytInitialData = ");
if (!releasesData) throw new Error("Could not parse ytInitialData from releases page");

const albums = [];
walk(releasesData, (n) => {
  const p = n.playlistRenderer;
  if (!p) return;
  const id = String(p.playlistId || "");
  if (!id.startsWith("OLAK5uy_")) return;
  if (albums.some((a) => a.id === id)) return;
  const title = safeName(textOf(p.title));
  if (title) albums.push({ id, title });
});
albums.splice(MAX_RELEASES);
console.log(`Releases tab: ${albums.length} albums → ${albums.map((a) => a.title).join(" | ")}`);

/* ---------- 2. videos of every album, with version detection ---------- */
const candidates = [];
for (const album of albums) {
  let data = null;
  try {
    data = extractJsonObject(
      await fetchHtml(`https://www.youtube.com/playlist?list=${album.id}`),
      "var ytInitialData = "
    );
  } catch (e) {
    console.warn(`Skip ${album.title}: ${e.message}`);
    continue;
  }
  const videos = [];
  walk(data || {}, (n) => {
    const l = n.lockupViewModel;
    if (!l) return;
    const id = String(l.contentId || "");
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
    const md = l.metadata && l.metadata.lockupMetadataViewModel;
    const title = textOf(md && md.title);
    if (!title || videos.some((v) => v.id === id)) return;
    videos.push({ id, title });
  });
  if (!videos.length) {
    console.warn(`No videos found in ${album.title}`);
    continue;
  }

  const seenVersions = new Set();
  const rows = [];
  for (const v of videos) {
    const version = versionOf(v.title);
    if (seenVersions.has(version)) continue;
    seenVersions.add(version);
    rows.push({
      id: v.id,
      release: album.title,
      version,
      title: version === "original" ? album.title : `${album.title} (${versionLabel(version)})`,
    });
  }
  if (!rows.some((r) => r.version === "original")) rows[0].version = "original";
  rows[0].title = album.title;
  candidates.push(...rows);
}

console.log(`Planned audio: ${candidates.length} files (limit ${MAX_FILES})`);
if (dryRun) {
  candidates.forEach((t) => console.log(`  ${fileName(t.release, t.version)}  ← ${t.id}`));
  process.exit(0);
}

/* ---------- 3. download only what is new; keep known files ---------- */
const tracks = [];
const usedIds = new Set();
const now = new Date().toISOString();

for (const c of candidates) {
  if (tracks.length >= MAX_FILES) break;
  const file = `${DIR}/${fileName(c.release, c.version)}`;
  if (usedIds.has(c.id)) continue;
  usedIds.add(c.id);

  const known = previous.tracks.find((t) => t.id === c.id && t.file === file);
  const exists = fs.existsSync(file) && fs.statSync(file).size >= 10000;
  if (!exists) {
    if (knownIds.has(c.id)) {
      console.log(`Re-download missing file: ${file}`);
    } else {
      console.log(`Download: ${file}`);
    }
    try {
      await download(c.id, file);
    } catch (e) {
      const detail = String(e.stderr || e.message || "").trim().split("\n").filter(Boolean);
      console.warn(`  failed: ${detail.slice(-4).join(" | ")}`);
      continue;
    }
  } else {
    console.log(`Keep: ${file}`);
  }

  tracks.push({
    id: c.id,
    file,
    title: c.title,
    artist: ARTIST,
    release: c.release,
    version: c.version,
    videoUrl: `https://www.youtube.com/watch?v=${c.id}`,
    coverUrl: `https://i.ytimg.com/vi/${c.id}/hqdefault.jpg`,
    addedAt: known ? known.addedAt || now : now,
  });
}

// Ничего не скачалось, а старый архив был — не стираем рабочий плейлист.
if (!tracks.length && previous.tracks.length) {
  console.warn("All downloads failed — keeping the previous manifest");
  process.exit(0);
}

/* ---------- 4. drop files no longer in the manifest ---------- */
const keep = new Set(tracks.map((t) => t.file));
for (const file of previousFiles) {
  if (keep.has(file)) continue;
  try {
    fs.unlinkSync(file);
    console.log(`Remove old release: ${file}`);
  } catch {
    /* already gone */
  }
}

const signature = (rows) => JSON.stringify(rows.map((t) => [t.id, t.file, t.title, t.version]));
const changed = signature(tracks) !== signature(previous.tracks);
const manifest = {
  updatedAt: changed ? new Date().toISOString() : (previous.updatedAt || new Date().toISOString()),
  source: RELEASES_URL,
  releases: new Set(tracks.map((t) => t.release)).size,
  tracks,
};
const next = JSON.stringify(manifest, null, 2) + "\n";
const current = fs.existsSync(MANIFEST) ? fs.readFileSync(MANIFEST, "utf8") : "";
if (next !== current) {
  fs.writeFileSync(MANIFEST, next);
  console.log(`Manifest: ${tracks.length} audio files across ${manifest.releases} releases`);
} else {
  console.log(`No release changes (${tracks.length} files kept)`);
}
