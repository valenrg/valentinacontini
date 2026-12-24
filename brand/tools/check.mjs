// Valentina Contini design system check. Usage: node tools/check.mjs [path to project folder]
// 1. WCAG contrast of every surface x expression pair the components rely on.
// 2. Colour literals in components/bundle.css that are not tokens.
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(process.argv[2] || ".");
const tokensCss = fs.readFileSync(path.join(root, "tokens.css"), "utf8");
const bundle = fs.readFileSync(path.join(root, "components/bundle.css"), "utf8");

function blocks(css) {
  const out = []; const re = /([^{}]+)\{([^{}]*)\}/g; let m;
  while ((m = re.exec(css))) out.push([m[1].trim(), m[2]]);
  return out;
}
function decls(body) {
  const o = {}; for (const m of body.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)) o[m[1]] = m[2].replace(/\/\*.*?\*\//g, "").trim(); return o;
}
const base = {}, themes = {};
for (const [sel, body] of blocks(tokensCss.replace(/\/\*[\s\S]*?\*\//g, ""))) {
  const d = decls(body);
  if (sel.startsWith(":root")) Object.assign(base, d);
  const t = sel.match(/^\[data-theme="([^"]+)"\]/); if (t) themes[t[1]] = d;
}
const resolve = (name, env, depth = 0) => {
  let v = env[name]; if (v === undefined || depth > 16) return null;
  const m = v.match(/^var\(--([a-z0-9-]+)\)$/); return m ? resolve(m[1], env, depth + 1) : v;
};
const hex = (c) => { const m = /^#([0-9a-f]{6})$/i.exec(c || ""); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null; };
const lum = ([r, g, b]) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// surface -> the tokens each --vc-* variable reads (mirrors the top of components/bundle.css)
const surfaces = {
  paper: { canvas: "paper", fg: "ink", muted: "muted-light", accent: "accent-paper", onAccent: "on-accent-paper", field: "white", error: "error", invCanvas: "ink", invFg: "paper", invMuted: "muted-dark", invAccent: "accent-ink-inverse" },
  ink: { canvas: "ink", fg: "paper", muted: "muted-dark", accent: "accent-ink", onAccent: "on-accent-ink", field: "ink", error: "paper", invCanvas: "paper", invFg: "ink", invMuted: "muted-light", invAccent: "accent-paper" },
};
let fails = 0, checks = 0;
console.log("CONTRAST (WCAG 2): text 4.5:1, controls/focus/marks 3:1\n");
for (const theme of ["core", "ct-lab", "collision-lab"]) {
  const env = { ...base, ...(themes[theme] || {}) };
  for (const [sn, s] of Object.entries(surfaces)) {
    const c = (k) => hex(resolve(s[k], env));
    const pairs = [
      ["body text", "fg", "canvas", 4.5], ["muted text", "muted", "canvas", 4.5], ["accent text/links", "accent", "canvas", 4.5],
      ["text on accent fill", "onAccent", "accent", 4.5], ["error text", "error", "canvas", 4.5],
      ["control border (muted on canvas)", "muted", "canvas", 3], ["control border on field", "fg", "field", 3], ["field value text", "fg", "field", 4.5],
      ["focus ring / selected mark on field", "accent", "field", 3],
      ["inverted tile text", "invFg", "invCanvas", 4.5], ["inverted tile muted", "invMuted", "invCanvas", 4.5], ["inverted tile accent", "invAccent", "invCanvas", 4.5],
    ];
    for (const [label, a, b, min] of pairs) {
      const A = c(a), B = c(b); checks++;
      if (!A || !B) { console.log(`?  ${theme}/${sn}: ${label}: could not resolve`); fails++; continue; }
      const r = ratio(A, B);
      if (r < min) { fails++; console.log(`FAIL ${theme} / ${sn}: ${label} ${r.toFixed(2)}:1 (needs ${min}:1)`); }
    }
  }
}
// text on a purple ground (section grounds and fills)
for (const t of ["white", "paper", "lavender"]) { const r = ratio(hex(resolve(t, base)), hex(resolve("purple", base))); checks++; if (r < 4.5) { fails++; console.log(`FAIL ${t} text on purple ${r.toFixed(2)}:1 (needs 4.5:1)`); } }
console.log(`${checks - fails} of ${checks} contrast pairs pass.\n`);

console.log("COLOUR LITERALS in components/bundle.css (should be tokens):");
const lit = []; bundle.split("\n").forEach((line, i) => {
  if (/^\s*--vc-|^\s*\/\*/.test(line)) return;
  for (const m of line.matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/g)) lit.push(`line ${i + 1}: ${m[0]}`);
});
console.log(lit.length ? lit.join("\n") : "none");
console.log("\nUNKNOWN TOKENS referenced by bundle.css:");
const known = new Set([...Object.keys(base), ...Object.values(themes).flatMap((t) => Object.keys(t))]);
for (const m of bundle.matchAll(/--vc-[a-z-]+\s*:/g)) known.add(m[0].replace(/\s*:$/, "").slice(2));
const unk = new Set(); for (const m of bundle.matchAll(/var\(--([a-z0-9-]+)/g)) if (!known.has(m[1])) unk.add(m[1]);
console.log(unk.size ? [...unk].map((u) => "--" + u).join("\n") : "none");
process.exit(fails ? 1 : 0);
