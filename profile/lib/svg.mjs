export const THEMES = {
  light: {
    id: "light",
    card: "#FFFFFF",
    border: "#D0D7DE",
    text: "#1F2328",
    secondary: "#656D76",
    accent: "#0969DA",
    squares: ["#EBEDF0", "#9BE9A8", "#40C463", "#30A14E", "#216E39"],
    face: ["#EBEDF0", "#C3EBCC", "#9BE9A8", "#6ED686", "#40C463", "#30A14E", "#216E39"],
    sweep: "#FFFFFF",
  },
  dark: {
    id: "dark",
    card: "#0D1117",
    border: "#30363D",
    text: "#E6EDF3",
    secondary: "#8B949E",
    accent: "#58A6FF",
    squares: ["#161B22", "#0E4429", "#006D32", "#26A641", "#39D353"],
    face: ["#161B22", "#123026", "#0E4429", "#07582E", "#006D32", "#26A641", "#39D353"],
    sweep: "#39D353",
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
