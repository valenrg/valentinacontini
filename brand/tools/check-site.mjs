// Valentina Contini: site check. Opens every page in Chrome and compares it with the design system.
//   node brand/tools/check-site.mjs            check; exit 1 only when something NEW is found
//   node brand/tools/check-site.mjs --all      list the accepted findings too
//   node brand/tools/check-site.mjs --accept   accept everything found now (rewrites site-check.accepted.json)
//   node brand/tools/check-site.mjs --accept="colour,small control"   accept only these kinds, keep the rest as it was
// It never changes a page. Needs playwright-core and Chrome (set CHROME_PATH if Chrome is not found).
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(process.env.SITE_ROOT || path.join(here, "../.."));
let chromium;
try { ({ chromium } = createRequire(path.join(process.env.NODE_MODULES_FROM || process.cwd(), "x.js"))("playwright-core")); }
catch { console.error("playwright-core is missing. Run: npm install --no-save playwright-core@1.65.1"); process.exit(2); }
const argv = process.argv.slice(2), args = new Set(argv.map((a) => a.split("=")[0]));
const only = argv.filter((a) => a.startsWith("--accept=")).flatMap((a) => a.slice(9).split(",")).map((x) => x.trim()).filter(Boolean);
const cfg = JSON.parse(fs.readFileSync(path.join(here, "site-check.config.json"), "utf8"));
const acceptedFile = process.env.ACCEPTED_FILE || path.join(here, "site-check.accepted.json");
const accepted = new Set(fs.existsSync(acceptedFile) ? JSON.parse(fs.readFileSync(acceptedFile, "utf8")).accepted : []);

// ---- design tokens -> list of allowed colours
const tokens = JSON.parse(fs.readFileSync(path.join(root, "brand/tokens.json"), "utf8")).color.tokens;
const parse = (v) => { let m = /^#([0-9a-f]{6})$/i.exec(v); if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  m = /^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(v); return m ? m.slice(1, 4).map(Number) : null; };
const palette = []; for (const t of tokens) if (typeof t.value === "string") { const c = parse(t.value); if (c) palette.push({ name: t.name, c }); }
const hex = (c) => "#" + c.map((x) => x.toString(16).padStart(2, "0")).join("").toUpperCase();
const allow = new Set(Object.keys(cfg.allowColours).map((k) => k.toUpperCase()));
const oklab = ([r, g, b]) => { const f = (x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; r = f(r); g = f(g); b = f(b);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };
const nearest = (c) => { const a = oklab(c); return palette.map((p) => ({ ...p, d: Math.hypot(...oklab(p.c).map((x, i) => x - a[i])) })).sort((x, y) => x.d - y.d)[0]; };
const isToken = (c) => palette.some((p) => p.c.every((x, i) => x === c[i]));

// ---- pages and a small local server (nothing leaves this machine)
const pages = []; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.name.startsWith(".") || e.name === "node_modules") continue; const f = path.join(d, e.name);
  if (e.isDirectory()) walk(f); else if (e.name.endsWith(".html")) { const r = path.relative(root, f).split(path.sep).join("/"); if (!cfg.skip.some((s) => r.startsWith(s))) pages.push(r); } } })(root); pages.sort();
const types = { html: "text/html; charset=utf-8", css: "text/css", js: "text/javascript", mjs: "text/javascript", json: "application/json", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", avif: "image/avif", woff2: "font/woff2", woff: "font/woff", otf: "font/otf", pdf: "application/pdf" };
const server = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (!p.startsWith(root)) { s.writeHead(403).end(); return; }
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, "index.html"); if (!fs.existsSync(p)) { s.writeHead(404).end(); return; }
  s.writeHead(200, { "content-type": types[p.split(".").pop().toLowerCase()] || "application/octet-stream" }); fs.createReadStream(p).pipe(s); });
await new Promise((r) => server.listen(0, "127.0.0.1", r)); const origin = `http://127.0.0.1:${server.address().port}`;

// ---- runs inside the page
const measure = async ({ phone, tapMin, tapHouse, rootSel }) => {
  const W = document.documentElement.clientWidth, H = innerHeight, out = [], unjudged = [];
  const scope = (rootSel && document.querySelector(rootSel)) || document.body;
  const CS = new Map(), cs = (e) => CS.get(e) || (CS.set(e, getComputedStyle(e)), CS.get(e));
  const rgba = (v) => { const m = /^rgba?\(([^)]+)\)/.exec(v); if (!m) return null; const n = m[1].split(/[ ,/]+/).map(Number); return [n[0], n[1], n[2], n[3] === undefined ? 1 : n[3]]; };
  const chain = (e) => { const a = []; for (let p = e; p; p = p.parentElement) a.push(p); return a; };
  const shown = (e) => { const r = e.getBoundingClientRect(), s = cs(e); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none" && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !chain(e).some((p) => { const q = cs(p); return (q.clip !== "auto" && q.position === "absolute") || q.clipPath === "inset(50%)" || (q.overflow === "hidden" && p.clientWidth <= 1); }); };
  const one = (e) => e.tagName.toLowerCase() + (e.id ? "#" + e.id : [...e.classList].filter((c) => !/^(visible|open|active|scrolled|is-|menu-open)/.test(c)).slice(0, 2).map((c) => "." + c).join(""));
  const sel = (e) => { const a = [one(e)]; for (let p = e.parentElement; p && p !== document.body && a.length < 3; p = p.parentElement) if (p.id || p.classList.length) a.unshift(one(p)); return a.join(" "); };
  const words = (s) => s.replace(/\s+/g, " ").trim().slice(0, 44);
  const add = (check, e, text, detail, extra) => out.push({ check, sel: sel(e), text: words(text), detail, ...extra });
  const mix = (t, b) => [0, 1, 2].map((i) => t[i] * t[3] + b[i] * (1 - t[3])).concat(1);
  const lum = (c) => { const f = (x) => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  const hexs = (c) => "#" + c.slice(0, 3).map((x) => Math.round(x).toString(16).padStart(2, "0")).join("").toUpperCase();
  const pic = (e) => { if (/^(IMG|CANVAS|VIDEO|PICTURE|svg|IFRAME)$/.test(e.tagName) || cs(e).backgroundImage !== "none") return true;
    return ["::before", "::after"].some((p) => { const s = getComputedStyle(e, p); return s.content !== "none" && s.position === "absolute" && s.display !== "none" && +s.opacity > 0 && (s.backgroundImage !== "none" || (rgba(s.backgroundColor) || [0, 0, 0, 0])[3] > 0) && parseFloat(s.height) > 12 && parseFloat(s.width) > 12; }); };
  const all = [...scope.querySelectorAll("*")].filter((e) => !e.closest("svg,canvas,script,style,noscript") && shown(e));

  // colours in use
  const col = new Map(), use = (v, role, e) => { const c = rgba(v); if (!c || !c[3]) return; const k = hexs(c) + "|" + role; if (!col.has(k)) col.set(k, { check: "colour", colour: hexs(c), role, sel: sel(e), text: "", detail: "" }); };
  for (const e of all) { const s = cs(e), own = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
    if (own) use(s.color, "text", e); use(s.backgroundColor, "background", e);
    for (const d of ["Top", "Right", "Bottom", "Left"]) if (parseFloat(s[`border${d}Width`]) > 0 && !/none|hidden/.test(s[`border${d}Style`])) use(s[`border${d}Color`], "line", e);
    for (const m of s.backgroundImage.matchAll(/rgba?\([^)]+\)/g)) use(m[0], "gradient", e); }
  out.push(...col.values());

  // clipped text, words cut in two, contrast (walk every text node; scroll so each is on screen once)
  const texts = [], tw = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT); let n;
  while ((n = tw.nextNode())) { const e = n.parentElement; if (!n.data.trim() || !e || e.closest("svg,script,style,noscript,option,[aria-hidden=true]")) continue;
    if (!shown(e)) { // a column crushed to nothing still shows its text, one letter per line
      const g = document.createRange(); g.selectNodeContents(n); const q = [...g.getClientRects()].filter((r) => r.width > 1);
      if (e.getBoundingClientRect().width <= 1 && n.data.trim().length > 3 && new Set(q.map((r) => Math.round(r.top))).size > 2 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !chain(e).some((p) => /hidden|clip/.test(cs(p).overflowX) && p !== document.body && p.clientWidth <= 1)) add("crushed text", e, n.data, "its column has no width, so it stands one letter per line");
      continue; }
    texts.push([n, e]); }
  for (const [n, e] of texts) {
    const r = document.createRange(); r.selectNodeContents(n); const R = [...r.getClientRects()].filter((q) => q.width > 1); if (!R.length) continue;
    const L = Math.min(...R.map((q) => q.left)), Rt = Math.max(...R.map((q) => q.right)), B = Math.max(...R.map((q) => q.bottom)), fs = parseFloat(cs(e).fontSize);
    let done = false; for (const p of chain(e)) { const s = cs(p); if (p === document.body || p === document.documentElement) break; const b = p.getBoundingClientRect();
      if (/auto|scroll/.test(s.overflowX)) { done = true; break; } if (s.position === "fixed" && (b.left >= W || b.right <= 0)) { done = true; break; }
      if (/hidden|clip/.test(s.overflowX) && b.width > 2 && ((Rt > b.right + 2 && L < b.right) || (L < b.left - 2 && Rt > b.left))) { add("clipped", e, n.data, `cut by ${one(p)}, ${Math.round(Math.max(Rt - b.right, b.left - L))}px hidden`); done = true; break; }
      if (/hidden|clip/.test(s.overflowY) && b.height > 2 && B > b.bottom + fs * .45 && R[0].top < b.bottom - fs * .5) { add("clipped", e, n.data, `cut at the bottom by ${one(p)}`); done = true; break; } }
    if (!done && L < W && Rt > W + 1) add("clipped", e, n.data, `runs ${Math.round(Rt - W)}px past the right edge`);
    if (cs(e).hyphens !== "auto") for (const m of n.data.matchAll(/[\p{L}\p{M}]{4,}/gu)) { const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); const y = [...g.getClientRects()].map((q) => q.top); if (y.length > 1 && Math.max(...y) - Math.min(...y) > fs * .5) { add("broken word", e, m[0], "split across two lines"); break; } }
  }
  if (!rootSel && document.documentElement.scrollWidth > W + 1) out.push({ check: "sideways scroll", sel: "page", text: "", detail: `page is ${document.documentElement.scrollWidth - W}px wider than the screen` });

  const st = document.createElement("style"); st.textContent = "*{pointer-events:auto!important}"; document.head.append(st);
  const y0 = scrollY; const pending = new Set(texts);
  for (let k = 0; k < 2; k++) for (const it of [...pending]) { if (!pending.has(it)) continue; const [n, e] = it; if (!rootSel || k) e.scrollIntoView({ block: "center", behavior: "instant" });
    for (const jt of [...pending]) { const [m, f] = jt; const g = document.createRange(); g.selectNodeContents(m); const q = [...g.getClientRects()].find((q) => q.width > 1); if (!q) { pending.delete(jt); continue; }
      const x = q.left + q.width / 2, y = q.top + q.height / 2; if (x < 0 || x > W || y < 0 || y > H) continue;
      const stack = document.elementsFromPoint(x, y); let i = stack.indexOf(f); if (i < 0) { if (jt === it && k) pending.delete(jt); continue; }
      pending.delete(jt); if (f.closest(":disabled,[aria-disabled=true]")) continue;
      const s = cs(f), t = rgba(s.color); if (!t || s.webkitTextFillColor === "rgba(0, 0, 0, 0)") continue;
      let layers = [], bad = false; for (; i < stack.length; i++) { const p = stack[i]; if (pic(p)) { bad = true; break; } const b = rgba(cs(p).backgroundColor); if (b && b[3]) { layers.push(b); if (b[3] === 1) break; } }
      if (bad) { unjudged.push(sel(f)); continue; }
      let bg = [255, 255, 255, 1]; for (const b of layers.reverse()) bg = mix(b, bg);
      const o = chain(f).reduce((a, p) => a * +cs(p).opacity, 1), fg = mix([t[0], t[1], t[2], t[3] * o], bg), c = ratio(fg, bg), px = parseFloat(s.fontSize), big = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700), need = big ? 3 : 4.5;
      if (c < need - .005) add("contrast", f, m.data, `${c.toFixed(2)}:1, needs ${need}:1 (${hexs(fg)} on ${hexs(bg)})`); } }
  scrollTo({ top: y0, behavior: "instant" }); st.remove();

  // tap targets, phones only
  if (phone) { const T = [];
    for (const e of scope.querySelectorAll("a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab]")) { if (!shown(e) || e.disabled || e.classList.contains("skip-link")) continue;
      const lab = e.closest("label") || (/INPUT/.test(e.tagName) && /checkbox|radio/.test(e.type) && e.labels && e.labels[0]) || null; let b = e.getBoundingClientRect(), box = { l: b.left, r: b.right, t: b.top, b: b.bottom };
      for (const x of [...e.querySelectorAll("*"), ...(lab ? [lab] : [])]) { const q = x.getBoundingClientRect(); if (q.width) box = { l: Math.min(box.l, q.left), r: Math.max(box.r, q.right), t: Math.min(box.t, q.top), b: Math.max(box.b, q.bottom) }; }
      for (const ps of ["::before", "::after"]) { const s = getComputedStyle(e, ps); if (s.content === "none" || s.position !== "absolute" || s.pointerEvents === "none" || cs(e).position === "static") continue; // an invisible larger tap area
        const h = parseFloat(s.height), w = parseFloat(s.width), m = s.transform === "none" ? new DOMMatrix() : new DOMMatrix(s.transform), top = b.top + parseFloat(cs(e).borderTopWidth) + parseFloat(s.top) + m.m42, left = b.left + parseFloat(cs(e).borderLeftWidth) + parseFloat(s.left) + m.m41;
        if ([h, w, top, left].every(Number.isFinite)) box = { l: Math.min(box.l, left), r: Math.max(box.r, left + w), t: Math.min(box.t, top), b: Math.max(box.b, top + h) }; }
      const inl = cs(e).display === "inline" && e.parentElement && [...e.parentElement.childNodes].some((c) => c !== e && c.nodeType === 3 && c.data.trim().length > 2);
      T.push({ e, inl, w: box.r - box.l, h: box.b - box.t, x: (box.l + box.r) / 2, y: (box.t + box.b) / 2, box }); }
    for (const t of T) { if (t.inl) continue; const small = t.w < tapMin || t.h < tapMin, name = t.e.getAttribute("aria-label") || t.e.textContent || t.e.name || "", size = `${Math.round(t.w)}×${Math.round(t.h)}px`;
      if (small && T.some((o) => o !== t && !o.inl && !t.e.contains(o.e) && !o.e.contains(t.e) && Math.hypot(t.x - Math.max(o.box.l, Math.min(t.x, o.box.r)), t.y - Math.max(o.box.t, Math.min(t.y, o.box.b))) < tapMin / 2)) add("tap target", t.e, name, `${size}, too close to the next one (WCAG needs ${tapMin}px)`);
      else if (t.h < tapHouse - .5) add("small control", t.e, name, `${size}, your rule is ${tapHouse}px high`); } }
  return { out, unjudged: [...new Set(unjudged)] };
};

// ---- run
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] } : { channel: "chrome" });
const found = new Map(), notRead = new Map(), errors = []; let views = 0;
const keyOf = (f) => f.check === "colour" ? `colour|${f.page}|${f.colour}|${f.role}` : `${f.check}|${f.page}|${f.sel}|${f.text}`;
for (const width of cfg.widths) { const phone = width <= cfg.phoneMaxWidth;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 844 : 900 }, reducedMotion: "reduce", isMobile: phone, hasTouch: phone });
  await ctx.route("**/*", (r) => r.request().url().startsWith(origin) || /^(data|blob):/.test(r.request().url()) ? r.continue() : r.abort());
  for (const p of pages) { const states = [{ name: "" }, ...cfg.states.filter((s) => (!s.pages || p.startsWith(s.pages)) && (!s.phoneOnly || phone))];
    for (const st of states) { const pg = await ctx.newPage(); try {
      await pg.goto(`${origin}/${p}`, { waitUntil: "load", timeout: 30000 }); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(150); let rootSel = "";
      if (st.name) { const b = pg.locator(st.click).first(); if (!(await b.count()) || !(await b.isVisible())) continue; await b.click(); await pg.waitForTimeout(250);
        rootSel = await pg.evaluate((c) => { const d = document.querySelector("dialog[open]"); if (d) return d.id ? "#" + d.id : "dialog[open]"; const id = document.querySelector(c)?.getAttribute("aria-controls"); return id ? "#" + id : ".nav-links"; }, st.click); }
      const res = await pg.evaluate(measure, { phone, tapMin: cfg.tapMin, tapHouse: cfg.tapHouse, rootSel }); views++;
      for (const u of res.unjudged) { if (!notRead.has(p)) notRead.set(p, new Set()); notRead.get(p).add(u); }
      for (const f of res.out) { if (f.check === "colour") { const c = parse(f.colour); if (isToken(c) || allow.has(f.colour)) continue; const n = nearest(c); f.detail = n.d > .16 ? "no token is close" : `closest token: ${n.name} ${hex(n.c)}${n.d < .04 ? " (almost the same)" : ""}`; }
        f.page = p; f.state = st.name; const k = keyOf(f); if (!found.has(k)) found.set(k, { ...f, key: k, widths: new Set() }); found.get(k).widths.add(width); }
    } catch (e) { errors.push(`${p} at ${width}px${st.name ? ", " + st.name : ""}: ${String(e.message).split("\n")[0]}`); } finally { await pg.close(); } } }
  await ctx.close(); }
await browser.close(); server.close();

// ---- report
const list = [...found.values()], fresh = list.filter((f) => !accepted.has(f.key)), gone = [...accepted].filter((k) => !found.has(k));
const titles = { "crushed text": "Text crushed into a column with no width", "sideways scroll": "Pages that scroll sideways", clipped: "Text that is cut off", "broken word": "Words broken in two", contrast: "Text that is hard to read (contrast)", "tap target": "Targets too small and too close to tap", colour: "Colours outside the design system", "small control": "Controls lower than your 44px rule" };
const section = (items) => Object.keys(titles).map((c) => { const xs = items.filter((f) => f.check === c); if (!xs.length) return ""; const g = new Map();
  for (const f of xs) { const k = c === "colour" ? f.colour : f.sel + "|" + f.text + "|" + (c === "clipped" ? "" : f.detail); if (!g.has(k)) g.set(k, { ...f, pages: new Set(), roles: new Set(), w: new Set() }); const h = g.get(k); h.pages.add(f.page); h.roles.add(f.role); f.widths.forEach((w) => h.w.add(w)); }
  const esc = (s) => s.replace(/\|/g, "\\|").replace(/[<>]/g, ""), pg = (s) => { const a = [...s]; return a.length > 3 ? `${a.slice(0, 2).join(", ")} and ${a.length - 2} more` : a.join(", "); };
  const rows = [...g.values()].map((f) => c === "colour" ? `| ${f.colour} (${[...f.roles].join(", ")}) | ${f.detail} | ${pg(f.pages)} |` : `| ${f.text ? `“${esc(f.text)}”<br>` : ""}\`${esc(f.sel)}\`${f.state ? ` (${f.state})` : ""} | ${esc(f.detail)} at ${[...f.w].join(", ")}px | ${pg(f.pages)} |`);
  return `### ${titles[c]}: ${g.size}\n\n| What | Finding | Page |\n|---|---|---|\n${rows.join("\n")}\n`; }).filter(Boolean).join("\n");
if (args.has("--accept")) {
  if (errors.length) { console.error("Not accepted: some pages could not be checked.\n" + errors.join("\n")); process.exit(2); }
  const bad = only.filter((o) => !(o in titles)); if (bad.length) { console.error(`Unknown kind: ${bad.join(", ")}. Use: ${Object.keys(titles).join(", ")}`); process.exit(2); }
  const keep = only.length ? list.filter((f) => only.includes(f.check) || accepted.has(f.key)) : list;
  fs.writeFileSync(acceptedFile, JSON.stringify({ about: "Findings Valentina has accepted. check-site.mjs reports only what is not in this list. Rewritten by --accept.", accepted: keep.map((f) => f.key).sort() }, null, 1) + "\n"); console.log(`Accepted ${keep.length} of ${list.length} findings in ${path.relative(root, acceptedFile)}.`); process.exit(0); }
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
let md = `# Site check\n\n**${fresh.length ? plural(fresh.length, "new finding") : "Nothing new"}.** ${pages.length} pages, ${plural(views, "view")} at ${cfg.widths.join(", ")}px. ${accepted.size - gone.length} accepted earlier.${gone.length ? ` ${gone.length} of the accepted ones no longer appear: run --accept to clear them.` : ""}\n\n`;
if (errors.length) md += `## Could not be checked\n\n${errors.map((e) => "- " + e).join("\n")}\n\n`;
if (fresh.length) md += `## New: fix or accept\n\n${section(fresh)}\nTo accept these as they are, run the workflow by hand with "accept", or \`node brand/tools/check-site.mjs --accept\`.\n\n`;
if (args.has("--all")) md += `## Accepted earlier\n\n${section(list.filter((f) => accepted.has(f.key))) || "None.\n"}\n`;
if (notRead.size) md += `## Contrast to judge by eye\n\nText over an image or gradient, which a script cannot score: ${[...notRead].map(([p, s]) => `${p} (${s.size})`).join(", ")}.\n`;
if (process.env.REPORT_FILE) fs.writeFileSync(process.env.REPORT_FILE, md); if (process.env.JSON_FILE) fs.writeFileSync(process.env.JSON_FILE, JSON.stringify(list.map((f) => ({ ...f, widths: [...f.widths] })), null, 1)); console.log(md);
process.exit(errors.length ? 2 : fresh.length ? 1 : 0);
