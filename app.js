"use strict";
const $ = id => document.getElementById(id);
const STORE = "ctg.theories.v1";
const RECENT_MAX = 30;
const CW = 1200, CH = 900;
const RED = "#e1061b", MARKER = "#ffe94a";
const FONT = "Archivo, system-ui, sans-serif";

/* ---------- een theorie: korte code <-> tekst ---------- */
const pick = a => a[Math.floor(Math.random() * a.length)];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const byId = (list, id) => list.find(x => x.id === id);

function pickOther(list, avoid) {
  const rest = list.filter(x => x.id !== avoid);
  return pick(rest.length ? rest : list);
}

/* Alles is willekeurig; `prev` voorkomt twee keer hetzelfde achter elkaar. */
function newCode(prev, samePhoto) {
  const p = prev || {};
  const id = (list, key) => pickOther(list, p[key] && p[key].id).id;
  const photo = samePhoto && p.photo ? p.photo : pickOther(PHOTOS, p.photo && p.photo.id);
  const spots = photo.spots && photo.spots.length ? photo.spots
    : [[25 + Math.random() * 50, 25 + Math.random() * 40]];
  const spot = pick(spots);
  return [id(SUBJECTS, "subject"), id(VERBS, "verb"), id(OBJECTS, "object"), id(PURPOSES, "purpose"),
    photo.id, id(MARKS, "mark"), id(CAPTIONS, "caption"), id(SOURCES, "source"), id(HEADLINES, "headline"),
    Math.round(spot[0]), Math.round(spot[1])].join("-");
}

/* Geeft null als de code niet (meer) klopt, bijvoorbeeld na het wissen van een tekst. */
function resolve(code) {
  const c = String(code).split("-");
  if (c.length !== 11) return null;
  const lists = [SUBJECTS, VERBS, OBJECTS, PURPOSES, PHOTOS, MARKS, CAPTIONS, SOURCES, HEADLINES];
  const keys = ["subject", "verb", "object", "purpose", "photo", "mark", "caption", "source", "headline"];
  const t = { code };
  for (let i = 0; i < lists.length; i++) if (!(t[keys[i]] = byId(lists[i], c[i]))) return null;
  t.x = Number(c[9]); t.y = Number(c[10]);
  if (!(t.x >= 0 && t.x <= 100 && t.y >= 0 && t.y <= 100)) return null;
  const s = t.subject, many = !!s.plural;
  const map = { s: s.text, S: cap(s.text), o: t.object.text, k: t.object.short,
    is: many ? "are" : "is", Is: many ? "Are" : "Is", was: many ? "were" : "was", does: many ? "don't" : "doesn't" };
  const fill = txt => txt.replace(/\{(\w+)\}/g, (m, k) => (k in map ? map[k] : m));
  t.headlineText = cap(fill(t.headline.text));
  t.storyText = cap(`${s.text} ${fill(many ? t.verb.many : t.verb.one)} ${t.purpose.text}.`);
  t.captionText = fill(t.caption.text);
  t.sourceText = fill(t.source.text);
  return t;
}

/* ---------- foto's laden ---------- */
const isUrl = f => /^https?:/i.test(f);
const photoUrl = p => (isUrl(p.file) ? p.file : PHOTO_BASE + p.file);
const cache = new Map();
function loadPhoto(p) {
  const url = photoUrl(p);
  if (!cache.has(url)) {
    const job = new Promise((ok, fail) => {
      const im = new Image();
      if (isUrl(url)) im.crossOrigin = "anonymous"; // nodig om de afbeelding te mogen delen
      im.onload = () => ok(im);
      im.onerror = () => { cache.delete(url); fail(new Error("photo")); };
      im.src = url;
    });
    cache.set(url, job);
  }
  return cache.get(url);
}

/* ---------- tekenen ---------- */
function rng(text) { // vaste 'toevalsgetallen' per theorie, zodat hij er altijd hetzelfde uitziet
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5 | 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
}
function wrap(ctx, text, max) {
  const lines = []; let line = "";
  for (const w of text.split(" ")) {
    const next = line ? line + " " + w : w;
    if (line && ctx.measureText(next).width > max) { lines.push(line); line = w; } else line = next;
  }
  lines.push(line);
  return lines;
}
function coverDraw(ctx, im) {
  const k = Math.max(CW / im.naturalWidth, CH / im.naturalHeight);
  const w = im.naturalWidth * k, h = im.naturalHeight * k;
  ctx.drawImage(im, (CW - w) / 2, (CH - h) / 2, w, h);
}
function outlined(ctx, draw, color, width) { // lijn met witte rand: leesbaar op elke foto
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = width + 7; draw(); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = width; draw(); ctx.stroke();
}
function tag(ctx, text, x, y, bg, fg, size) {
  ctx.font = `700 ${size}px ${FONT}`;
  const w = ctx.measureText(text).width + size;
  x = Math.max(12, Math.min(CW - w - 12, x));
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, size * 1.55);
  ctx.fillStyle = fg; ctx.textBaseline = "middle"; ctx.fillText(text, x + size / 2, y + size * .81);
  ctx.textBaseline = "alphabetic";
}

/* Hier kun je een nieuwe aanwijsvorm toevoegen (en in MARKS in content.js). */
function drawMark(ctx, im, t, floor) {
  const r = rng(t.code), R = 118;
  const x = Math.max(R + 20, Math.min(CW - R - 20, t.x / 100 * CW));
  const y = Math.max(R + 20, Math.min(floor - R - 20, t.y / 100 * CH));
  switch (t.mark.id) {
    case "circle": { // slordig, met de hand getrokken
      const a0 = r() * 6.28, pts = [];
      for (let i = 0; i <= 64; i++) {
        const a = a0 + i / 64 * 6.9, d = 1 + .05 * Math.sin(a * 2 + a0) + i / 64 * .09;
        pts.push([x + Math.cos(a) * R * 1.12 * d, y + Math.sin(a) * R * .95 * d]);
      }
      outlined(ctx, () => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); }, RED, 13);
      break;
    }
    case "arrows": {
      const base = Math.atan2(CH * .45 - y, CW / 2 - x);
      [-1.05, 0, 1.05].forEach((da, i) => {
        const a = base + da, inn = 88, out = i === 1 ? 330 : 270, c = Math.cos(a), s = Math.sin(a);
        const tx = x + c * inn, ty = y + s * inn;
        outlined(ctx, () => {
          ctx.beginPath(); ctx.moveTo(x + c * out, y + s * out); ctx.lineTo(tx, ty);
          for (const q of [-.55, .55]) { ctx.moveTo(tx, ty); ctx.lineTo(tx + Math.cos(a + q) * 46, ty + Math.sin(a + q) * 46); }
        }, RED, 15);
      });
      break;
    }
    case "zoom": {
      const Z = 205, r0 = 62;
      const zx = x < CW / 2 ? CW - Z - 40 : Z + 40;
      const zy = Math.max(Z + 30, Math.min(floor - Z - 30, y < floor / 2 ? floor - Z - 30 : Z + 30));
      const tiny = document.createElement("canvas"); tiny.width = tiny.height = 34;
      tiny.getContext("2d").drawImage(ctx.canvas, x - r0, y - r0, r0 * 2, r0 * 2, 0, 0, 34, 34);
      const a = Math.atan2(zy - y, zx - x);
      outlined(ctx, () => { ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(zx - Math.cos(a) * Z, zy - Math.sin(a) * Z); }, RED, 7);
      outlined(ctx, () => { ctx.beginPath(); ctx.arc(x, y, r0, 0, 7); }, RED, 8);
      ctx.save(); ctx.beginPath(); ctx.arc(zx, zy, Z, 0, 7); ctx.clip();
      ctx.imageSmoothingEnabled = false; ctx.drawImage(tiny, zx - Z, zy - Z, Z * 2, Z * 2); ctx.restore();
      outlined(ctx, () => { ctx.beginPath(); ctx.arc(zx, zy, Z, 0, 7); }, RED, 11);
      break;
    }
    case "match": {
      const g = "#19e35a", L = 46;
      const corners = () => { ctx.beginPath(); for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const px = x + sx * R, py = y + sy * R; ctx.moveTo(px - sx * L, py); ctx.lineTo(px, py); ctx.lineTo(px, py - sy * L); } };
      ctx.strokeStyle = "rgba(0,0,0,.7)"; ctx.lineWidth = 17; corners(); ctx.stroke();
      ctx.strokeStyle = g; ctx.lineWidth = 9; corners(); ctx.stroke();
      const label = `MATCH ${(91 + r() * 8.9).toFixed(1)}%`;
      const ly = y - R - 74 > 80 ? y - R - 74 : y + R + 16;
      tag(ctx, label, x - R, ly, "#0b0b0b", g, 38);
      break;
    }
    case "spotlight": {
      const g = ctx.createRadialGradient(x, y, R * .95, x, y, R * 1.35);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.8)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
      ctx.strokeStyle = MARKER; ctx.lineWidth = 6; ctx.setLineDash([22, 16]);
      ctx.beginPath(); ctx.arc(x, y, R * 1.12, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      break;
    }
    case "measure": {
      const w = R * 1.25, h = R * .8, c = "#fff";
      const lines = () => { ctx.beginPath();
        ctx.rect(x - w, y - h, w * 2, h * 2);
        ctx.moveTo(x - w, y + h); ctx.lineTo(x + w, y - h);
        ctx.moveTo(x - 24, y); ctx.lineTo(x + 24, y); ctx.moveTo(x, y - 24); ctx.lineTo(x, y + 24); };
      ctx.strokeStyle = "rgba(0,0,0,.75)"; ctx.lineWidth = 12; lines(); ctx.stroke();
      ctx.strokeStyle = c; ctx.lineWidth = 5; lines(); ctx.stroke();
      const ty = y - h - 62 > 80 ? y - h - 62 : y + h + 12;
      tag(ctx, `${(20 + r() * 70).toFixed(2)} m`, x - w, ty, "#fff", "#111", 32);
      tag(ctx, `${(11 + r() * 60).toFixed(1)}°`, x + w - 90, ty, RED, "#fff", 32);
      break;
    }
    case "heat": {
      ctx.save(); ctx.globalCompositeOperation = "color"; ctx.fillStyle = "#2a1bd6"; ctx.fillRect(0, 0, CW, CH); ctx.restore();
      const g = ctx.createRadialGradient(x, y, 0, x, y, R * 1.75);
      [[0, "rgba(255,255,225,.8)"], [.22, "rgba(255,220,30,.72)"], [.48, "rgba(255,60,10,.6)"], [.74, "rgba(190,0,140,.4)"], [1, "rgba(60,0,180,0)"]]
        .forEach(s => g.addColorStop(...s));
      ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
      const bx = x < CW / 2 ? CW - 74 : 34, bar = ctx.createLinearGradient(0, 100, 0, 420);
      ["#ffffe1", "#ffdc1e", "#ff3c0a", "#be008c", "#2a1bd6"].forEach((c, i) => bar.addColorStop(i / 4, c));
      ctx.fillStyle = bar; ctx.fillRect(bx, 100, 40, 320); ctx.strokeStyle = "#fff"; ctx.lineWidth = 4; ctx.strokeRect(bx, 100, 40, 320);
      break;
    }
  }
}

function drawPhoto(ctx, im, t, tricks) {
  ctx.save();
  ctx.clearRect(0, 0, CW, CH);
  coverDraw(ctx, im);
  if (tricks) {
    ctx.font = `600 38px ${FONT}`;
    const lines = wrap(ctx, t.captionText, CW - 64), barH = lines.length * 50 + 34;
    drawMark(ctx, im, t, CH - barH);
    ctx.fillStyle = "rgba(255,255,255,.88)"; ctx.fillRect(0, CH - barH, CW, barH);
    ctx.fillStyle = "#111"; ctx.font = `600 38px ${FONT}`;
    lines.forEach((l, i) => ctx.fillText(l, 32, CH - barH + 54 + i * 50));
  }
  // Blijft in de foto staan, ook als iemand hem uitknipt.
  tag(ctx, "SATIRE", CW, 14, "rgba(17,17,17,.82)", "#fff", 30);
  ctx.restore();
}

/* ---------- opslag ---------- */
let items = [];   // { code, title, at, kept }
let canStore = true;
function readStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) || "[]");
    return Array.isArray(raw) ? raw.filter(i => i && typeof i.code === "string" && typeof i.title === "string") : [];
  } catch { return []; }
}
function save() {
  let recent = 0;
  items = items.filter(i => i.kept || ++recent <= RECENT_MAX);
  try { localStorage.setItem(STORE, JSON.stringify(items)); }
  catch { if (canStore) toast("This browser won't save your list. It is gone when you close the page."); canStore = false; }
  renderList();
}
const find = code => items.find(i => i.code === code);

/* ---------- scherm ---------- */
let current = null, revealed = false, onlyKept = false;

function setMarked(el, text, n) { // tekst, met gele markering en nummer in de onthulling
  el.textContent = "";
  if (!revealed) { el.textContent = text; return; }
  const num = document.createElement("span"); num.className = "num"; num.textContent = n;
  const hl = document.createElement("span"); hl.className = "hl"; hl.textContent = text;
  el.append(num, hl);
}

async function render() {
  const t = current;
  setMarked($("headline"), t.headlineText, 1);
  $("story").textContent = t.storyText;
  setMarked($("source"), t.sourceText, 4);
  $("reveal").textContent = revealed ? "Put the tricks back" : "What does this photo really prove?";
  $("reveal").setAttribute("aria-expanded", revealed);
  $("lesson").hidden = !revealed;
  if (revealed) {
    $("fact").textContent = "What you actually see: " + t.photo.fact;
    $("tricks").replaceChildren(...[
      [t.headlineText, t.headline.trick], [t.mark.name, t.mark.trick],
      [t.captionText, t.caption.trick], [t.sourceText, t.source.trick]
    ].map(([q, why], i) => {
      const li = document.createElement("li"), n = document.createElement("span"), box = document.createElement("div");
      n.className = "num"; n.textContent = i + 1;
      const a = document.createElement("p"), b = document.createElement("p");
      a.className = "quote"; a.textContent = q; b.textContent = why;
      box.append(a, b); li.append(n, box); return li;
    }));
  }
  renderKeep();
  const cv = $("photo");
  cv.setAttribute("aria-label", revealed ? t.photo.fact : `Photo with ${t.mark.name.toLowerCase()} drawn on it. Caption: ${t.captionText}`);
  const showTricks = !revealed;
  try {
    const im = await loadPhoto(t.photo);
    if (document.fonts) await document.fonts.load(`600 38px Archivo`).catch(() => {});
    if (current === t && showTricks === !revealed) drawPhoto(cv.getContext("2d"), im, t, showTricks);
  } catch {
    if (current !== t) return;
    const c = cv.getContext("2d");
    c.fillStyle = "#ddd"; c.fillRect(0, 0, CW, CH); c.fillStyle = "#111"; c.font = `600 40px ${FONT}`;
    c.fillText("This photo could not be loaded.", 40, 80);
  }
}
function renderKeep() {
  const it = current && find(current.code), kept = !!(it && it.kept);
  $("keep").textContent = kept ? "Kept" : "Keep";
  $("keep").setAttribute("aria-pressed", kept);
  $("keep").style.background = kept ? MARKER : "";
}

function show(code, { add = true, reveal = false } = {}) {
  const t = resolve(code);
  if (!t) return false;
  current = t; revealed = reveal;
  if (add && !find(code)) { items.unshift({ code, title: t.headlineText, at: Date.now(), kept: false }); save(); }
  else renderList();
  render();
  return true;
}

function button(text, label, fn, cls) {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = text; b.setAttribute("aria-label", label); if (cls) b.className = cls;
  b.addEventListener("click", fn); return b;
}
const when = ms => new Date(ms).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function renderList() {
  const keptCount = items.filter(i => i.kept).length;
  $("tabAll").textContent = `All ${items.length}`;
  $("tabKept").textContent = `Kept ${keptCount}`;
  $("tabAll").setAttribute("aria-pressed", !onlyKept);
  $("tabKept").setAttribute("aria-pressed", onlyKept);
  const view = onlyKept ? items.filter(i => i.kept) : items;
  $("list").replaceChildren(...view.map(row));
  $("empty").hidden = view.length > 0;
  $("empty").textContent = onlyKept ? "Nothing kept yet. Press Keep on a theory you want to hold on to." : "No theories yet. Press Generate.";
  renderKeep();
}
function row(it) {
  const t = resolve(it.code), li = document.createElement("li");
  if (current && current.code === it.code) li.className = "current";
  const open = button("", "Open: " + it.title, () => {
    if (!show(it.code, { add: false })) return toast("Part of this theory was removed from the site, so it can't be opened.");
    $("received").hidden = true;
    $("article").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, "open");
  const img = document.createElement("img"); img.alt = ""; img.loading = "lazy"; if (t) img.src = photoUrl(t.photo);
  const txt = document.createElement("span"), title = document.createElement("span"), time = document.createElement("time");
  title.className = "title"; title.textContent = it.title; time.textContent = when(it.at);
  txt.append(title, time); open.append(img, txt);
  const acts = document.createElement("div"); acts.className = "row";
  const keep = button(it.kept ? "Kept" : "Keep", "Keep: " + it.title, () => toggleKeep(it.code));
  keep.setAttribute("aria-pressed", it.kept);
  acts.append(keep, button("Share", "Share: " + it.title, () => share(it.code)),
    button("Delete", "Delete: " + it.title, () => remove(it.code), "del"));
  li.append(open, acts); return li;
}
function toggleKeep(code) {
  let it = find(code);
  if (!it) { const t = resolve(code); if (!t) return; it = { code, title: t.headlineText, at: Date.now(), kept: false }; items.unshift(it); }
  it.kept = !it.kept; save();
}
function remove(code) {
  const i = items.findIndex(x => x.code === code);
  if (i < 0) return;
  const [gone] = items.splice(i, 1); save();
  toast("Theory deleted.", () => { if (!find(code)) { items.splice(Math.min(i, items.length), 0, gone); save(); } });
}

let toastTimer;
function toast(text, undo) {
  clearTimeout(toastTimer);
  $("toastText").textContent = text; $("toast").hidden = false; $("undo").hidden = !undo;
  $("undo").onclick = () => { $("toast").hidden = true; undo(); };
  toastTimer = setTimeout(() => { $("toast").hidden = true; }, undo ? 7000 : 5000);
}

/* ---------- delen ---------- */
const online = () => /^https?:$/.test(location.protocol);
const linkFor = code => location.href.split("#")[0] + "#t=" + code;

async function makeImage(t) {
  const im = await loadPhoto(t.photo);
  if (document.fonts) await Promise.all(["850 condensed 80px Archivo", "600 38px Archivo", "400 64px 'New Rocker'"].map(f => document.fonts.load(f))).catch(() => {});
  const photo = document.createElement("canvas"); photo.width = CW; photo.height = CH;
  drawPhoto(photo.getContext("2d"), im, t, true);
  const cv = document.createElement("canvas"), c = cv.getContext("2d"), M = 60, W = CW + M * 2;
  const HF = `850 condensed 88px ${FONT}`, SF = `400 42px ${FONT}`;
  c.font = HF; const h = wrap(c, t.headlineText, CW);
  c.font = SF; const s = wrap(c, t.storyText, CW);
  const yHead = 178, yStory = yHead + h.length * 86 + 26, yPhoto = yStory + s.length * 58 + 18, yFoot = yPhoto + CH + 92;
  cv.width = W; cv.height = yFoot + 120;
  c.fillStyle = "#fff"; c.fillRect(0, 0, W, cv.height);
  c.fillStyle = "#111"; c.textAlign = "center"; c.font = `400 78px "New Rocker", serif`; c.fillText("The Conspiracy Times", W / 2, 98);
  c.fillRect(M, 126, CW, 6); c.textAlign = "left";
  c.font = HF; h.forEach((l, i) => c.fillText(l, M, yHead + 60 + i * 86));
  c.font = SF; s.forEach((l, i) => c.fillText(l, M, yStory + 40 + i * 58));
  c.drawImage(photo, M, yPhoto);
  c.fillStyle = "#5c5c5c"; c.font = `400 36px ${FONT}`; c.fillText(t.sourceText, M, yPhoto + CH + 54);
  c.fillStyle = MARKER; c.fillRect(0, yFoot, W, 120);
  c.fillStyle = "#111"; c.font = `750 40px ${FONT}`; c.fillText("Satire. All of this is made up, and this photo proves nothing.", M, yFoot + 74);
  return new Promise((ok, fail) => cv.toBlob(b => (b ? ok(b) : fail(new Error("blob"))), "image/jpeg", .9));
}

function download(blob) {
  const a = document.createElement("a"), url = URL.createObjectURL(blob);
  a.href = url; a.download = "conspiracy-theory.jpg"; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
let sharing = false;
async function share(code) {
  const t = resolve(code);
  if (!t) return toast("Part of this theory was removed from the site, so it can't be shared.");
  if (sharing) return;
  sharing = true;
  try {
    let blob;
    try { blob = await makeImage(t); }
    catch { return toast(online() ? "The image could not be made. Check that the photo exists." : "Sharing works once the site is online. The browser blocks it for a local file."); }
    const text = "Do you believe this? (Satire: see how the photo fools you)" + (online() ? " " + linkFor(code) : "");
    const file = new File([blob], "conspiracy-theory.jpg", { type: "image/jpeg" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], text }); return; }
      catch (e) { if (e.name === "AbortError") return; } // gebruiker sloot het deelmenu
    }
    download(blob);
    let copied = false;
    try { if (online()) { await navigator.clipboard.writeText(linkFor(code)); copied = true; } } catch {}
    toast(copied ? "Image downloaded and link copied." : "Image downloaded.");
  } finally { sharing = false; }
}

/* ---------- start ---------- */
$("generate").addEventListener("click", () => {
  $("received").hidden = true; show(newCode(current)); scrollTo({ top: 0 });
});
$("swap").addEventListener("click", () => {
  show(newCode(current, true)); $("article").scrollIntoView({ block: "start" });
});
$("reveal").addEventListener("click", () => { revealed = !revealed; render(); });
$("keep").addEventListener("click", () => toggleKeep(current.code));
$("share").addEventListener("click", () => share(current.code));
$("tabAll").addEventListener("click", () => { onlyKept = false; renderList(); });
$("tabKept").addEventListener("click", () => { onlyKept = true; renderList(); });
addEventListener("storage", e => { if (e.key === STORE) { items = readStore(); renderList(); } });

function openFromLink() {
  const m = location.hash.match(/^#t=([\w-]+)$/);
  if (!m) return false;
  history.replaceState(null, "", location.pathname + location.search);
  if (show(m[1])) { $("received").hidden = false; scrollTo(0, 0); return true; }
  toast("That theory no longer exists. Here is another one.");
  return false;
}
addEventListener("hashchange", openFromLink);

$("date").textContent = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
items = readStore();
if (!openFromLink() && !items.some(i => show(i.code, { add: false }))) show(newCode());
