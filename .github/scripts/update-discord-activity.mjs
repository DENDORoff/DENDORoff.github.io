import fs from "node:fs";

const config = fs.readFileSync("js/config.js", "utf8");
const guild = (config.match(/guild:\s*"([^"]+)"/) || [])[1];
const memberName = (config.match(/widgetName:\s*"([^"]+)"/) || [])[1];

if (!guild || !memberName) {
  throw new Error("Could not read Discord guild/widgetName from js/config.js");
}

const file = "assets/discord-activity.json";
let data = { updatedAt: null, items: [] };
try {
  const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
  if (Array.isArray(parsed.items)) data = parsed;
} catch {
  /* first run */
}

const res = await fetch(`https://discord.com/api/guilds/${guild}/widget.json`, {
  headers: { "user-agent": "DENDOR-bio/1.0 (+https://dendor.de-world.net)" },
  signal: AbortSignal.timeout(12000),
});
if (!res.ok) throw new Error(`Discord widget HTTP ${res.status}`);
const widget = await res.json();
const member = (widget.members || []).find(
  (m) => String(m.username || "").toLowerCase() === memberName.toLowerCase()
);
const game = String((member && member.game && member.game.name) || "").trim();
const before = JSON.stringify(data.items);

if (game) {
  const now = Date.now();
  const last = data.items[0];
  if (!last || last.name !== game || now - Number(last.ts || 0) > 30 * 60 * 1000) {
    const items = [{ ts: now, name: game }, ...data.items];
    const seen = new Set();
    data.items = items
      .filter((x) => {
        if (!x || !x.name || seen.has(x.name)) return false;
        seen.add(x.name);
        return true;
      })
      .slice(0, 5);
  }
}

// updatedAt меняется только когда изменилась история — иначе нет лишних коммитов
if (JSON.stringify(data.items) !== before) {
  data.updatedAt = new Date().toISOString();
}
const next = JSON.stringify(data, null, 2) + "\n";
const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
if (next !== current) {
  fs.writeFileSync(file, next);
  console.log(`Updated Discord games: ${data.items.map((x) => x.name).join(", ") || "none"}`);
} else {
  console.log("No Discord game changes");
}
