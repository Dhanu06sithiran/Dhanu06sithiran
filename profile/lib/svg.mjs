export const THEMES = {
  light: {
    id: "light",
    card: "#FBF3EC",
    border: "#EAD3CC",
    text: "#1E0B0C",
    secondary: "#7A5E5A",
    accent: "#E1141A",
    squares: ["#F1E2DD", "#F7C6BF", "#F08A80", "#E1141A", "#9A0B10"],
    face: ["#F1E2DD", "#F6D2CB", "#F7C6BF", "#F4A399", "#F08A80", "#E1141A", "#9A0B10"],
    sweep: "#FFFFFF",
  },
  dark: {
    id: "dark",
    card: "#140A0B",
    border: "#2E1A1C",
    text: "#FBF3EC",
    secondary: "#A98F8B",
    accent: "#FF5A5E",
    squares: ["#24100F", "#5A0D12", "#9A1218", "#E1141A", "#FF5A5E"],
    face: ["#24100F", "#3C0C10", "#5A0D12", "#7C1016", "#9A1218", "#E1141A", "#FF5A5E"],
    sweep: "#FFE8E6",
  },
};

export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;",
  }[ch]));
}

export function num(value) {
  return Math.round(value * 100) / 100;
}

export function motionCss() {
  return `
    .pop, .fade, .drop, .flip, .name, .streak, .branch {
      opacity: 1;
      transform-box: fill-box;
      transform-origin: center;
    }
    .sweep { opacity: 0; }
    @media (prefers-reduced-motion: no-preference) {
      .pop { animation: pop var(--dur) linear infinite; animation-delay: calc(var(--d, 0ms) - var(--shift)); }
      .fade { animation: fade var(--dur) linear infinite; animation-delay: calc(var(--d, 0ms) - var(--shift)); }
      .drop { animation: drop var(--dur) linear infinite; animation-delay: calc(var(--d, 0ms) - var(--shift)); }
      .flip { animation: flip var(--dur) linear infinite; animation-delay: calc(var(--d, 0ms) - var(--shift)); }
      .name { animation: name var(--dur) linear infinite; animation-delay: calc(var(--d, 0ms) - var(--shift)); }
      .streak { animation: streak var(--dur) linear infinite; animation-delay: calc(var(--d, 0ms) - var(--shift)); }
      .branch { animation: branch var(--dur) linear infinite; animation-delay: calc(var(--d, 0ms) - var(--shift)); }
      .sweep { animation: sweep var(--dur) linear infinite; animation-delay: calc(var(--d, 0ms) - var(--shift)); }
    }
    @keyframes pop {
      0% { opacity: 0; transform: scale(0.12); }
      7% { opacity: 1; transform: scale(1); }
      78% { opacity: 1; transform: scale(1); }
      90% { opacity: 0; transform: scale(0.12); }
      100% { opacity: 0; transform: scale(0.12); }
    }
    @keyframes fade {
      0% { opacity: 0; }
      7% { opacity: 1; }
      78% { opacity: 1; }
      90% { opacity: 0; }
      100% { opacity: 0; }
    }
    @keyframes drop {
      0% { opacity: 0; transform: translateY(-26px); }
      10% { opacity: 1; transform: translateY(0); }
      78% { opacity: 1; transform: translateY(0); }
      90% { opacity: 0; transform: translateY(8px); }
      100% { opacity: 0; }
    }
    @keyframes flip {
      0% { opacity: 0; transform: rotateY(88deg); }
      12% { opacity: 1; transform: rotateY(0deg); }
      78% { opacity: 1; transform: rotateY(0deg); }
      90% { opacity: 0; transform: rotateY(-88deg); }
      100% { opacity: 0; }
    }
    @keyframes name {
      0%, 16% { opacity: 0; }
      28% { opacity: 1; }
      78% { opacity: 1; }
      90%, 100% { opacity: 0; }
    }
    @keyframes streak {
      0%, 34% { opacity: 0; transform: scale(0.4); }
      46% { opacity: 1; transform: scale(1); }
      78% { opacity: 1; transform: scale(1); }
      90%, 100% { opacity: 0; transform: scale(0.4); }
    }
    @keyframes branch {
      0% { stroke-dashoffset: 250; }
      22% { stroke-dashoffset: 250; }
      52% { stroke-dashoffset: 0; }
      78% { stroke-dashoffset: 0; }
      90%, 100% { stroke-dashoffset: 250; }
    }
    @keyframes sweep {
      0%, 22% { opacity: 0; transform: translateX(0); }
      32% { opacity: 0.9; }
      48% { opacity: 0; transform: translateX(var(--travel, 560px)); }
      100% { opacity: 0; transform: translateX(var(--travel, 560px)); }
    }
    @media (prefers-reduced-motion: reduce) {
      .pop, .fade, .drop, .flip, .name, .streak, .branch {
        animation: none !important;
        opacity: 1 !important;
        transform: none !important;
      }
      .sweep { animation: none !important; opacity: 0 !important; }
    }
  `;
}

export function square(x, y, size, fill, cls = "pop", delay = 0) {
  const rx = Math.max(1, num(size * 0.22));
  return `<rect x="${num(x)}" y="${num(y)}" width="${num(size)}" height="${num(size)}" rx="${rx}" fill="${fill}" class="${cls}" style="--d:${Math.round(delay)}ms"/>`;
}

export function label(x, y, content, { fill, size = 16, cls = "fade", delay = 0, anchor = "start" }) {
  return `<text x="${num(x)}" y="${num(y)}" fill="${fill}" font-size="${size}" text-anchor="${anchor}" dominant-baseline="hanging" class="${cls}" style="--d:${Math.round(delay)}ms">${esc(content)}</text>`;
}

export function svgDocument({ width, height, theme, body, fontCss, dur, shift, travel, title }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" style="--dur:${dur};--shift:${shift};--travel:${travel}">
<title>${esc(title)}</title>
<style><![CDATA[
${fontCss}
${motionCss()}
text { font-family: "JetBrains Mono", ui-monospace, monospace; }
]]></style>
<rect x="1.5" y="1.5" width="${num(width - 3)}" height="${num(height - 3)}" rx="18" fill="${theme.card}" stroke="${theme.border}" stroke-width="2"/>
${body}
</svg>
`;
}

export function schedule(count, step, cap = 1700) {
  const raw = Math.max(0, count - 1) * step;
  const scale = raw > cap ? cap / raw : 1;
  const at = (index) => Math.round(index * step * scale);
  return { at, max: at(Math.max(0, count - 1)) };
}

export function timing(seconds, maxDelay) {
  const durMs = seconds * 1000;
  const shift = Math.round(durMs * 0.5 + maxDelay);
  return { dur: `${seconds}s`, shift: `${shift}ms`, maxDelay };
}
