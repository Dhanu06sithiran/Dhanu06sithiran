const VOID = new Set(["rect", "path", "stop", "br", "img", "meta", "link"]);

export function assertValidSvg(name, text) {
  const doc = text.trim();
  if (!doc.startsWith("<?xml") || !doc.includes("<svg")) {
    throw new Error(`${name}: not an SVG document`);
  }
  if (/<script|javascript:/i.test(doc)) {
    throw new Error(`${name}: script is not allowed`);
  }
  if (/<(?:image|use)\b/i.test(doc)) {
    throw new Error(`${name}: external image or use element is not allowed`);
  }
  if (/url\(\s*(?!data:|#|["']data:|["']#)/i.test(doc)) {
    throw new Error(`${name}: stylesheet references an outside file`);
  }
  if (!doc.includes("@font-face") || !doc.includes("data:font/woff2;base64,")) {
    throw new Error(`${name}: JetBrains Mono subset is missing`);
  }
  if (!doc.includes("@keyframes") || !doc.includes("prefers-reduced-motion")) {
    throw new Error(`${name}: animation or reduced-motion rule is missing`);
  }

  const stripped = doc
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "");
  const tags = stripped.match(/<\/?[A-Za-z][^>]*?>/g) || [];
  const stack = [];
  for (const tag of tags) {
    const match = tag.match(/^<\/?([A-Za-z]+)/);
    const node = match[1];
    if (tag.startsWith("</")) {
      const open = stack.pop();
      if (open !== node) throw new Error(`${name}: expected </${open}>, found </${node}>`);
      continue;
    }
    const selfClosing = tag.endsWith("/>") || VOID.has(node);
    if (!selfClosing) stack.push(node);
  }
  if (stack.length) throw new Error(`${name}: unclosed ${stack.join(", ")}`);
}
