import sharp from "sharp";

const ENVELOPE = [
  "1111111111111111",
  "1000000000000001",
  "1100000000000011",
  "1010000000000101",
  "1001000000001001",
  "1000100000010001",
  "1000010000100001",
  "1000001111000001",
  "1000000000000001",
  "1000000000000001",
  "1000000000000001",
  "1000000000000001",
  "1000000000000001",
  "1000000000000001",
  "1000000000000001",
  "1111111111111111",
];

const LINKEDIN = [
  "1111111111111111",
  "1000000000000001",
  "1000000000000001",
  "1001111000011001",
  "1010001000011001",
  "1010001000011001",
  "1010001000011001",
  "1010001000011001",
  "1010001000011001",
  "1010001000011001",
  "1010001000011001",
  "1010001000011001",
  "1010001000011001",
  "1000000000000001",
  "1000000000000001",
  "1111111111111111",
];

export const ICON_SLUGS = {
  HTML: "html5",
  CSS: "css",
  JavaScript: "javascript",
  Git: "git",
  GitHub: "github",
  LinkedIn: "linkedin",
  Email: null,
};

function envelope() {
  return ENVELOPE.flatMap((row) => [...row].map((cell) => cell === "1"));
}

function linkedIn() {
  return LINKEDIN.flatMap((row) => [...row].map((cell) => cell === "1"));
}

export async function loadIcons() {
  const mod = await import("simple-icons");
  const icons = Object.values(mod).filter((icon) => icon && icon.slug && icon.path);
  const bySlug = new Map(icons.map((icon) => [icon.slug, icon]));
  const cache = new Map();

  async function raster(slug, size) {
    const icon = bySlug.get(slug);
    if (!icon) return null;
    const key = `${slug}:${size}`;
    if (cache.has(key)) return cache.get(key);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24"><path fill="#000000" d="${icon.path}"/></svg>`;
    const { data, info } = await sharp(Buffer.from(svg))
      .resize(size, size, { fit: "fill" })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const cells = [];
    const channels = info.channels;
    for (let i = 0; i < size * size; i += 1) cells.push(data[i * channels + channels - 1] > 40);
    cache.set(key, cells);
    return cells;
  }

  return {
    async grid(name, size = 16) {
      if (name === "Email") return envelope();
      const slug = ICON_SLUGS[name] || name;
      const cells = await raster(slug, size);
      if (cells) return cells;
      return name === "LinkedIn" ? linkedIn() : envelope();
    },
  };
}
