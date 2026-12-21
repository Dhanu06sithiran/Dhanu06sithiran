import { createRequire } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import subsetFont from "subset-font";

const require = createRequire(import.meta.url);
const pkg = path.dirname(require.resolve("@fontsource/jetbrains-mono/package.json"));
const files = readdirSync(path.join(pkg, "files"));
const fontName = files.find((file) => file.includes("latin-400-normal") && file.endsWith(".woff"))
  || files.find((file) => /400/.test(file) && (file.endsWith(".woff") || file.endsWith(".ttf")));

if (!fontName) {
  throw new Error("JetBrains Mono file is missing from @fontsource/jetbrains-mono");
}

const fontBuffer = readFileSync(path.join(pkg, "files", fontName));
const cache = new Map();

export async function embedFont(text) {
  const chars = Array.from(new Set(` ${text}`)).sort().join("");
  if (!cache.has(chars)) {
    const subset = await subsetFont(fontBuffer, chars, { targetFormat: "woff2" });
    cache.set(chars, subset.toString("base64"));
  }
  const b64 = cache.get(chars);
  return `@font-face{font-family:"JetBrains Mono";font-style:normal;font-weight:400;font-display:block;src:url("data:font/woff2;base64,${b64}") format("woff2");}`;
}
