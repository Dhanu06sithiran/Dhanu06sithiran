import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { embedFont } from "./lib/font.mjs";
import { loadIcons } from "./lib/icons.mjs";
import { layoutText } from "./lib/pixel.mjs";
import { portraitLevels } from "./lib/portrait.mjs";
import {
  addDays,
  computeStreaks,
  formatNumber,
  formatRange,
  levelFor,
  logBlocks,
  sampleBundle,
  seedFrom,
  shortHash,
  toWeeks,
} from "./lib/stats.mjs";
import { esc, label, num, square, svgDocument, THEMES, timing } from "./lib/svg.mjs";
import { assertValidSvg } from "./lib/validate.mjs";

const profileDir = path.dirname(fileURLToPath(import.meta.url));
const cardsDir = path.join(profileDir, "cards");
const config = JSON.parse(await readFile(path.join(profileDir, "config.json"), "utf8"));
let github;
try {
  github = JSON.parse(await readFile(path.join(profileDir, "data", "github.json"), "utf8"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
  github = sampleBundle();
}

const data = {
  ...github,
  sampleStats: github.sampleStats || !github.fetchedAt,
  sampleLanguages: github.sampleLanguages || !github.fetchedAt,
  sampleStreak: github.sampleStreak || !github.fetchedAt,
};
const icons = await loadIcons();
const portrait = await portraitLevels(path.join(profileDir, config.avatar), 40);
const cardNames = [];

async function save(name, width, height, theme, body, extra = {}) {
  const text = body
    .replace(/<[^>]*>/g, "")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
  const fontCss = await embedFont(text);
  const seconds = extra.seconds || 12;
  const maxDelay = extra.maxDelay || 1600;
  const t = timing(seconds, maxDelay);
  const svg = svgDocument({
    width, height, theme, body, fontCss, dur: t.dur, shift: t.shift,
    travel: extra.travel || width * 0.7, title: `${name} - ${theme.id}`,
  });
  assertValidSvg(name, svg);
  const file = path.join(cardsDir, `${name}-${theme.id}.svg`);
  await writeFile(file, svg);
  cardNames.push(`${name}-${theme.id}`);
}

function statusLabel(theme, sample, x = 24, y = 24) {
  return sample ? label(x, y, "Sample data", { fill: theme.secondary, size: 12, cls: "fade", delay: 80 }) : "";
}

function wrapText(value, maxChars, maxLines = 3) {
  const words = value.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length <= maxChars || !line) {
      line = candidate;
    } else {
      lines.push(line);
      line = word;
    }
    if (lines.length === maxLines - 1 && line.length > maxChars) {
      lines.push(`${line.slice(0, maxChars - 1)}…`);
      return lines;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, maxLines);
}

function pixelName(theme) {
  const layout = layoutText(config.name);
  const cells = [];
  const originX = 505;
  const originY = 82;
  const cell = 10;
  const cols = 52;
  const rows = 7;
  const random = seedFrom(config.name);
  let seed = random;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const level = Math.floor(next() * 5);
      if (level === 4) {
        cells.push(square(originX + x * cell, originY + y * cell, 8, theme.squares[1], "pop", x * 18));
      }
    }
  }
  for (const point of layout.glyphs) {
    const x = originX + point.x * cell;
    const y = originY + point.y * cell;
    cells.push(square(x, y, 8, theme.squares[4], "name", point.x * 42));
  }
  const sweepX = originX - 24;
  const sweep = `<rect x="${sweepX}" y="${originY - 12}" width="42" height="96" rx="21" fill="${theme.sweep}" opacity=".24" class="sweep"/>`;
  return `${cells.join("")}${sweep}`;
}

async function renderHeader(theme) {
  const body = [];
  const left = 62;
  const top = 52;
  const size = 8;
  const gap = 0.35;
  for (let y = 0; y < 40; y += 1) {
    for (let x = 0; x < 40; x += 1) {
      const level = portrait.levels[y * 40 + x];
      const fill = level === 0 ? theme.card : theme.face[level];
      body.push(square(left + x * (size + gap), top + y * (size + gap), size, fill, "pop", (x + y) * 7));
    }
  }
  body.push(pixelName(theme));
  body.push(label(505, 172, config.role, { fill: theme.text, size: 20, cls: "fade", delay: 900 }));
  body.push(label(505, 208, config.location, { fill: theme.secondary, size: 15, cls: "fade", delay: 1050 }));
  body.push(label(505, 252, `@${config.username}`, { fill: theme.secondary, size: 13, cls: "fade", delay: 1200 }));
  await save("header", 1280, 420, theme, body.join(""), { maxDelay: 1700, seconds: 12 });
}

async function renderAbout(theme) {
  const body = [];
  body.push(label(46, 36, "git log --graph", { fill: theme.text, size: 22, cls: "fade", delay: 100 }));
  body.push(`<line x1="128" y1="98" x2="128" y2="342" stroke="${theme.secondary}" stroke-width="3" stroke-dasharray="250" class="branch" style="--d:120ms"/>`);
  const baseY = 112;
  config.about.forEach((item, index) => {
    const y = baseY + index * 78;
    const hash = shortHash(item.message);
    const head = index === 0 ? " (HEAD -> main)" : "";
    body.push(square(119, y - 7, 18, theme.accent, "pop", index * 190));
    body.push(label(166, y - 12, `* ${hash} ${item.message}${head}`, { fill: theme.text, size: 17, cls: "fade", delay: 160 + index * 190 }));
    body.push(label(166, y + 18, item.date, { fill: theme.secondary, size: 13, cls: "fade", delay: 240 + index * 190 }));
  });
  await save("about", 1280, 420, theme, body.join(""), { maxDelay: 1100, seconds: 11 });
}

async function renderStack(theme) {
  const body = [];
  body.push(label(46, 34, "stack", { fill: theme.text, size: 22, cls: "fade", delay: 80 }));
  const tile = 120;
  const gap = 32;
  const startX = 46;
  const startY = 98;
  for (let i = 0; i < 8; i += 1) {
    const x = startX + i * (tile + gap);
    body.push(`<rect x="${x}" y="${startY}" width="${tile}" height="${tile}" rx="16" fill="${theme.card}" stroke="${theme.border}" stroke-width="2" class="flip" style="--d:${i * 130}ms"/>`);
    const item = config.stack[i];
    if (item) {
      const grid = await icons.grid(item, 16);
      const cell = 3.6;
      const iconX = x + 46;
      const iconY = startY + 26;
      grid.forEach((on, index) => {
        if (on) body.push(square(iconX + (index % 16) * cell, iconY + Math.floor(index / 16) * cell, 3.1, theme.accent, "flip", i * 130));
      });
      body.push(label(x + tile / 2, startY + 92, item, { fill: theme.text, size: 13, cls: "fade", delay: i * 130 + 90, anchor: "middle" }));
    }
  }
  await save("stack", 1280, 420, theme, body.join(""), { maxDelay: 1200, seconds: 12 });
}

async function renderStats(theme) {
  const body = [];
  body.push(label(34, 26, "stats", { fill: theme.text, size: 20, cls: "fade", delay: 60 }));
  body.push(statusLabel(theme, data.sampleStats, 110, 26));
  const values = [
    ["commits", data.commits],
    ["prs", data.pullRequests],
    ["issues", data.issues],
    ["stars", data.stars],
    ["repos", data.repos],
  ];
  const max = Math.max(...values.map(([, value]) => value), 1);
  values.forEach(([name, value], index) => {
    const x = 54 + index * 112;
    const blocks = logBlocks(value, max, 8);
    body.push(label(x + 36, 76, formatNumber(value), { fill: theme.text, size: 15, cls: "drop", delay: index * 90, anchor: "middle" }));
    for (let block = 0; block < blocks; block += 1) {
      const y = 326 - block * 26;
      body.push(`<rect x="${x}" y="${y}" width="72" height="26" rx="6" fill="${theme.squares[Math.min(4, 1 + Math.floor(block / 2))]}" class="drop" style="--d:${index * 90 + block * 70}ms"/>`);
    }
    body.push(label(x + 36, 390, name, { fill: theme.secondary, size: 11, cls: "fade", delay: index * 90 + 400, anchor: "middle" }));
  });
  await save("stats", 630, 420, theme, body.join(""), { maxDelay: 1100, seconds: 12 });
}

async function renderLanguages(theme) {
  const body = [];
  body.push(label(34, 26, "languages", { fill: theme.text, size: 20, cls: "fade", delay: 60 }));
  body.push(statusLabel(theme, data.sampleLanguages, 148, 26));
  const gridX = 34;
  const gridY = 74;
  const cell = 26;
  const gap = 3;
  const total = data.languages.reduce((sum, language) => sum + language.percent, 0);
  const fills = [];
  data.languages.forEach((language) => {
    for (let i = 0; i < language.percent; i += 1) fills.push(language);
  });
  for (let i = 0; i < 100; i += 1) {
    const language = fills[i];
    const fill = language?.color || theme.squares[Math.min(4, data.languages.indexOf(language) + 1)];
    body.push(square(gridX + (i % 10) * (cell + gap), gridY + Math.floor(i / 10) * (cell + gap), cell, fill, "pop", i * 12));
  }
  data.languages.slice(0, 7).forEach((language, index) => {
    const y = 84 + index * 42;
    body.push(square(358, y, 14, language.color || theme.squares[index + 1], "fade", index * 90));
    body.push(label(382, y - 2, `${language.name} ${language.percent}%`, { fill: theme.text, size: 13, cls: "fade", delay: index * 90 }));
  });
  if (!total) body.push(label(358, 84, "No language data", { fill: theme.secondary, size: 13, cls: "fade", delay: 100 }));
  await save("languages", 630, 420, theme, body.join(""), { maxDelay: 1400, seconds: 12 });
}

async function renderStreak(theme) {
  const body = [];
  body.push(label(34, 24, "contribution streak", { fill: theme.text, size: 20, cls: "fade", delay: 60 }));
  body.push(statusLabel(theme, data.sampleStreak, 430, 24));
  const weeks = toWeeks(data.days);
  const level = levelFor(data.days);
  const longest = computeStreaks(data.days);
  const longestDates = new Set();
  if (longest.longestStart && longest.longestEnd) {
    for (let cursor = longest.longestStart; cursor <= longest.longestEnd; cursor = addDays(cursor, 1)) longestDates.add(cursor);
  }
  const x0 = 34;
  const y0 = 82;
  const cell = 13;
  const gap = 2;
  weeks.forEach((week, weekIndex) => {
    week.forEach((day, dayIndex) => {
      const cls = longestDates.has(day.date) ? "streak" : "pop";
      const delay = longestDates.has(day.date) ? [...longestDates].indexOf(day.date) * 70 : weekIndex * 10;
      body.push(square(x0 + weekIndex * (cell + gap), y0 + dayIndex * (cell + gap), cell,
        theme.squares[level(day.count)], cls, delay));
    });
  });
  const right = 898;
  body.push(label(right, 82, formatNumber(data.totalContributions), { fill: theme.text, size: 34, cls: "fade", delay: 700 }));
  body.push(label(right, 122, "total contributions", { fill: theme.secondary, size: 13, cls: "fade", delay: 760 }));
  body.push(label(right, 190, `${longest.current} days`, { fill: theme.text, size: 30, cls: "fade", delay: 850 }));
  body.push(label(right, 226, "current streak", { fill: theme.secondary, size: 13, cls: "fade", delay: 910 }));
  body.push(label(right, 248, formatRange(longest.currentStart, longest.currentEnd), { fill: theme.secondary, size: 12, cls: "fade", delay: 960 }));
  body.push(label(right, 302, `${longest.longest} days`, { fill: theme.text, size: 30, cls: "fade", delay: 1040 }));
  body.push(label(right, 338, "longest streak", { fill: theme.secondary, size: 13, cls: "fade", delay: 1100 }));
  body.push(label(right, 360, formatRange(longest.longestStart, longest.longestEnd), { fill: theme.secondary, size: 12, cls: "fade", delay: 1150 }));
  await save("streak", 1280, 420, theme, body.join(""), { maxDelay: 1500, seconds: 13 });
}

async function renderProjectsHeading(theme) {
  const body = [
    label(46, 36, "projects", { fill: theme.text, size: 22, cls: "fade", delay: 100 }),
    label(46, 70, "selected public repositories", { fill: theme.secondary, size: 13, cls: "fade", delay: 180 }),
  ];
  await save("projects-heading", 1280, 120, theme, body.join(""), { maxDelay: 500, seconds: 10 });
}

async function renderProject(theme, name, index) {
  const project = config.projects[index];
  const repo = data.repositories.find((item) => item.name === project.name);
  const body = [];
  body.push(label(28, 24, project.name, { fill: theme.text, size: 18, cls: "fade", delay: index * 80 }));
  const description = project.description || repo?.description || "";
  const descriptionLines = wrapText(description, 55, 3);
  descriptionLines.forEach((line, lineIndex) => {
    body.push(label(28, 64 + lineIndex * 22, line, { fill: theme.secondary, size: 13, cls: "fade", delay: index * 80 + 120 + lineIndex * 60 }));
  });
  body.push(square(28, 202, 14, repo?.languageColor || theme.accent, "pop", index * 80 + 220));
  body.push(label(52, 198, project.language || repo?.language || "", { fill: theme.text, size: 13, cls: "fade", delay: index * 80 + 240 }));
  const tags = repo?.topics?.slice(0, 3) || [];
  tags.forEach((tag, tagIndex) => {
    const x = 28 + tagIndex * 112;
    body.push(`<rect x="${x}" y="${232}" width="102" height="24" rx="12" fill="${theme.border}" class="fade" style="--d:${index * 80 + tagIndex * 70}ms"/>`);
    body.push(label(x + 51, 236, tag.slice(0, 11), { fill: theme.secondary, size: 10, cls: "fade", delay: index * 80 + tagIndex * 70, anchor: "middle" }));
  });
  await save(`project-${index + 1}`, 630, 260, theme, body.join(""), { maxDelay: 900, seconds: 11, text: project.name });
}

async function renderLink(theme, link, index) {
  const body = [];
  body.push(label(28, 27, link.label, { fill: theme.text, size: 16, cls: "fade", delay: index * 80 }));
  const grid = await icons.grid(link.label, 16);
  const cell = 3.3;
  grid.forEach((on, point) => {
    if (on) body.push(square(224 + (point % 16) * cell, 23 + Math.floor(point / 16) * cell, 3, theme.accent, "flip", index * 100));
  });
  await save(`link-${index + 1}`, 294, 120, theme, body.join(""), { maxDelay: 700, seconds: 10, text: link.label });
}

async function renderFooter(theme) {
  const body = [];
  body.push(label(46, 34, "git push origin main", { fill: theme.text, size: 19, cls: "fade", delay: 80 }));
  for (let i = 0; i < 28; i += 1) {
    body.push(square(46 + i * 42, 92, 32, theme.squares[Math.min(4, 1 + Math.floor(i / 8))], "pop", i * 36));
  }
  body.push(label(46, 146, "Everything up-to-date", { fill: theme.secondary, size: 14, cls: "fade", delay: 1300 }));
  await save("footer", 1280, 190, theme, body.join(""), { maxDelay: 1500, seconds: 12 });
}

function picture(name, alt, width) {
  const light = `profile/cards/${name}-light.svg`;
  const dark = `profile/cards/${name}-dark.svg`;
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="${dark}"><img src="${light}" width="${width}" alt="${esc(alt)}" /></picture>`;
}

function readme() {
  const projectCards = config.projects.map((project, index) => {
    const repo = data.repositories.find((item) => item.name === project.name);
    const url = repo?.url || `https://github.com/${config.username}/${project.name}`;
    return `<a href="${url}">${picture(`project-${index + 1}`, `${project.name} project card`, "49%")}</a>`;
  });
  const linkCards = config.links.map((link, index) =>
    `<a href="${link.url}">${picture(`link-${index + 1}`, `${link.label} link card`, "23%")}</a>`);
  const projectRows = [];
  for (let i = 0; i < projectCards.length; i += 2) {
    projectRows.push(projectCards.slice(i, i + 2).join(" "));
  }
  return `# Dhanusha

${picture("header", "Dhanusha, Software Engineer Intern in Trincomalee, Sri Lanka", "100%")}

${picture("about", "Git log of Dhanusha's recent learning and projects", "100%")}

${picture("stack", "HTML, CSS, JavaScript and Git stack", "100%")}

${picture("stats", "GitHub contribution statistics", "49%")} ${picture("languages", "GitHub language usage", "49%")}

${picture("streak", "GitHub contribution streak and full-year graph", "100%")}

${picture("projects-heading", "Projects", "100%")}

${projectRows.join("\n\n")}

${linkCards.join(" ")}

${picture("footer", "Git push origin main, everything up-to-date", "100%")}
`;
}

function previewHtml() {
  const names = [...new Set(cardNames.map((name) => name.replace(/-(light|dark)$/, "")))];
  const rows = names.map((name) => {
    const light = `/profile/cards/${name}-light.svg`;
    const dark = `/profile/cards/${name}-dark.svg`;
    return `<section><h2>${esc(name)}</h2><div class="pair"><img src="${light}" alt="${esc(name)} light"><img src="${dark}" alt="${esc(name)} dark"></div></section>`;
  }).join("\n");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Profile card preview</title><style>body{margin:0;background:#ddd;font-family:system-ui}.wrap{width:1280px;margin:0 auto;background:#fff;padding:24px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}img{width:100%;height:auto;border:1px solid #aaa}h2{font-size:18px;margin:24px 0 8px}</style></head><body><main class="wrap">${rows}</main></body></html>`;
}

await mkdir(cardsDir, { recursive: true });
for (const theme of [THEMES.light, THEMES.dark]) {
  await renderHeader(theme);
  await renderAbout(theme);
  await renderStack(theme);
  await renderStats(theme);
  await renderLanguages(theme);
  await renderStreak(theme);
  await renderProjectsHeading(theme);
  for (let i = 0; i < config.projects.length; i += 1) await renderProject(theme, config.projects[i].name, i);
  for (let i = 0; i < config.links.length; i += 1) await renderLink(theme, config.links[i], i);
  await renderFooter(theme);
}
await writeFile(path.join(profileDir, "preview.html"), previewHtml());
await writeFile(path.join(profileDir, "..", "README.md"), readme());
console.log(`Rendered ${cardNames.length} SVG cards.`);
