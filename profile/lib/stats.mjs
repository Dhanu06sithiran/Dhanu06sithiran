import { createHash } from "node:crypto";

export function shortHash(value) {
  return createHash("sha1").update(value).digest("hex").slice(0, 7);
}

export function addDays(iso, amount) {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function weekday(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(value);
}

export function formatRange(start, end) {
  if (!start || !end) return "";
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const parse = (iso) => ({
    y: Number(iso.slice(0, 4)),
    m: Number(iso.slice(5, 7)) - 1,
    d: Number(iso.slice(8, 10)),
  });
  const a = parse(start);
  const b = parse(end);
  const left = `${months[a.m]} ${a.d}`;
  const right = `${months[b.m]} ${b.d}`;
  if (start === end) return `${left}, ${a.y}`;
  if (a.y === b.y) return `${left} – ${right}, ${a.y}`;
  return `${left}, ${a.y} – ${right}, ${b.y}`;
}

export function computeStreaks(days) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let longest = 0;
  let longestStart = null;
  let longestEnd = null;
  let run = 0;
  let runStart = null;
  for (const day of sorted) {
    if (day.count > 0) {
      if (run === 0) runStart = day.date;
      run += 1;
      if (run >= longest) {
        longest = run;
        longestStart = runStart;
        longestEnd = day.date;
      }
    } else {
      run = 0;
      runStart = null;
    }
  }

  let cursor = sorted.at(-1)?.date ?? null;
  if (cursor && !(sorted.at(-1).count > 0)) cursor = addDays(cursor, -1);
  const counts = new Map(sorted.map((day) => [day.date, day.count]));
  let current = 0;
  let currentStart = null;
  let currentEnd = null;
  while (cursor && counts.get(cursor) > 0) {
    current += 1;
    currentStart = cursor;
    if (!currentEnd) currentEnd = cursor;
    cursor = addDays(cursor, -1);
  }
  return { current, currentStart, currentEnd, longest, longestStart, longestEnd };
}

export function toWeeks(days) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  if (!sorted.length) return [];
  const first = sorted[0].date;
  const pad = weekday(first);
  const cells = [];
  for (let i = pad; i > 0; i -= 1) cells.push({ date: addDays(first, -i), count: 0, outside: true });
  cells.push(...sorted.map((day) => ({ ...day, outside: false })));
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export function levelFor(days) {
  const positive = days.map((day) => day.count).filter((count) => count > 0).sort((a, b) => a - b);
  if (!positive.length) return () => 0;
  const pick = (ratio) => positive[Math.min(positive.length - 1, Math.floor(ratio * (positive.length - 1)))];
  const t1 = pick(0.25);
  const t2 = pick(0.5);
  const t3 = pick(0.75);
  return (count) => {
    if (count <= 0) return 0;
    if (count <= t1) return 1;
    if (count <= t2) return 2;
    if (count <= t3) return 3;
    return 4;
  };
}

export function percentsFromBytes(languages) {
  const total = languages.reduce((sum, language) => sum + language.bytes, 0);
  if (!total) return [];
  const rows = languages
    .map((language) => ({ ...language, exact: (language.bytes / total) * 100 }))
    .filter((language) => language.exact >= 0.5)
    .sort((a, b) => b.bytes - a.bytes);
  const keptBytes = rows.reduce((sum, language) => sum + language.bytes, 0);
  const otherBytes = total - keptBytes;
  if (otherBytes > 0) rows.push({ name: "Other", bytes: otherBytes, color: null, exact: (otherBytes / total) * 100 });
  const drafted = rows.map((language) => ({
    ...language,
    percent: Math.floor(language.exact),
    fraction: language.exact - Math.floor(language.exact),
  }));
  let left = 100 - drafted.reduce((sum, language) => sum + language.percent, 0);
  const order = [...drafted].sort((a, b) => b.fraction - a.fraction);
  let index = 0;
  while (left > 0 && order.length) {
    order[index % order.length].percent += 1;
    left -= 1;
    index += 1;
  }
  return drafted.filter((language) => language.percent > 0).sort((a, b) => b.percent - a.percent);
}

export function logBlocks(value, maxValue, maxBlocks = 8) {
  if (value <= 0 || maxValue <= 0) return 0;
  const height = Math.log10(value + 1) / Math.log10(maxValue + 1);
  return Math.max(1, Math.min(maxBlocks, Math.round(height * maxBlocks)));
}

function isoToday() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function sampleYear(today = isoToday()) {
  const start = addDays(today, -370);
  const days = [];
  for (let cursor = start; cursor <= today; cursor = addDays(cursor, 1)) {
    days.push({ date: cursor, count: 0 });
  }
  const mark = (from, length, count) => {
    for (let i = 0; i < length; i += 1) {
      const date = addDays(from, i);
      const day = days.find((item) => item.date === date);
      if (day) day.count = count;
    }
  };
  mark(addDays(today, -48), 12, 4);
  mark(addDays(today, -2), 3, 2);
  const singles = [-8, -14, -20, -70, -90, -120, -160, -200, -240, -300, -340];
  for (const offset of singles) {
    const day = days.find((item) => item.date === addDays(today, offset));
    if (day) day.count = 1;
  }
  return days;
}

export function sampleBundle() {
  const days = sampleYear();
  return {
    sampleStats: true,
    sampleLanguages: true,
    sampleStreak: true,
    commits: 86,
    pullRequests: 7,
    issues: 4,
    stars: 3,
    repos: 6,
    totalContributions: days.reduce((sum, day) => sum + day.count, 0),
    days,
    languages: percentsFromBytes([
      { name: "JavaScript", bytes: 46, color: null },
      { name: "CSS", bytes: 28, color: null },
      { name: "HTML", bytes: 18, color: null },
      { name: "PHP", bytes: 8, color: null },
    ]),
    repositories: [],
  };
}

export function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedFrom(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
