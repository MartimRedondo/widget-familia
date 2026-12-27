// Widget "Troféus" para iPhone. Corre na app gratuita Scriptable.
const DB = "__DB__";
const PAGE = "__PAGE__";
const col = h => new Color(h);
const BACK = col("#214A3C"), WOOD = col("#B9834F"), LIP = col("#94623A"), PLATE = col("#F0D28A"), INK = col("#3A2A0C"), CREAM = col("#FFF3D0"), SNOW = col("#F5F3EA");

// tamanho dos widgets em cada iPhone: lado do pequeno, largura do médio, altura do grande
const SIZES = { 956: [170, 364, 382], 932: [170, 364, 382], 926: [170, 364, 382], 912: [170, 364, 382], 896: [169, 360, 379], 874: [162, 344, 366], 852: [158, 338, 354], 844: [158, 338, 354], 812: [155, 329, 345], 736: [157, 348, 357], 667: [148, 321, 324], 568: [141, 292, 311] };
const screen = Device.screenSize(), [S, M, L] = SIZES[Math.max(screen.width, screen.height)] || SIZES[852];
const family = config.widgetFamily || "large";
const [W, H, N] = family === "small" ? [S, S, 1] : family === "medium" ? [M, S, 4] : [M, L, 6];

const images = {};
async function image(name) {
  return images[name] ??= await new Request(PAGE + "w/" + name + ".png").loadImage();
}
const sorted = o => Object.entries(o || {}).map(([id, x]) => ({ ...x, id })).sort((a, b) => (a.order || 0) - (b.order || 0));

const g = new DrawContext();
g.size = new Size(W, H);
g.opaque = true;
g.respectScreenScale = true;
const rect = (x, y, w, h, c) => { g.setFillColor(c); g.fillRect(new Rect(x, y, w, h)); };
const round = (x, y, w, h, r, c) => { const p = new Path(); p.addRoundedRect(new Rect(x, y, w, h), r, r); g.addPath(p); g.setFillColor(c); g.fillPath(); };
const pic = async (name, x, y, w, h) => g.drawImageInRect(await image(name), new Rect(x, y, w, h));

// A Scriptable não mede texto, por isso a largura é estimada letra a letra.
const wide = (s, size, bold) => [...s].reduce((t, c) => t + (/[iíjl.,'|! ]/.test(c) ? .27 : /[ftrI]/.test(c) ? .36 : /[mwMW]/.test(c) ? .86 : /[A-ZÀ-Ý]/.test(c) ? .67 : .555), 0) * size * (bold ? 1.05 : 1);
const cut = (s, size, bold, max) => { if (wide(s, size, bold) <= max) return s; while (s.length > 1 && wide(s + "…", size, bold) > max) s = s.slice(0, -1).trim(); return s + "…"; };
function wrap(s, size, bold, max, lines) {
  const out = []; let line = ""; const w = s.trim().split(/\s+/);
  for (let i = 0; i < w.length; i++) {
    const next = line ? line + " " + w[i] : w[i];
    if (line && wide(next, size, bold) > max) {
      if (out.length === lines - 1) { line = [line, ...w.slice(i)].join(" "); break; }
      out.push(line); line = w[i];
    } else line = next;
  }
  return [...out, cut(line, size, bold, max)];
}
function text(s, size, font, color, x, w, mid) {
  g.setFont(font); g.setTextColor(color); g.setTextAlignedCenter();
  g.drawTextInRect(s, new Rect(x - 6, mid - size * .62, w + 12, size * 1.5));
}
function block(cat, a, win, b, x, w, mid) {
  const la = a * 1.14, lb = b * 1.16; let y = mid - (cat.length * la + win.length * lb) / 2;
  for (const s of cat) { text(s, a, Font.systemFont(a), INK, x, w, y + la / 2); y += la; }
  for (const s of win) { text(s, b, Font.boldSystemFont(b), INK, x, w, y + lb / 2); y += lb; }
}
const winner = c => Object.values(c.winners || {}).map(x => x.name).join(" e ");
async function trophy(c, x, y, w, h) {
  const tw = Math.min(w * .94, h * 320 / 352), th = tw * 352 / 320;
  await pic(c ? c.shape || "cup" : "ghost", x + (w - tw) / 2, y + h - th, tw, th);
}
async function lamps(x, y, w, n) { for (let i = 0; i < n; i++) await pic("lamp", x + (i + .5) * w / n - 16, y, 32, 23); }
function shelf(x, y, w, h) { rect(x, y, w, h, LIP); rect(x, y, w, 5, WOOD); }

async function draw(title, slots) {
  const f = 5, iw = W - 2 * f, ih = H - 2 * f;
  rect(0, 0, W, H, BACK);
  if (N === 1) {
    const s = iw / 145, bar = 50 * s, c = slots[0];
    await pic("glow", f, f, iw, ih - bar);
    await trophy(c, f, f + 10 * s, iw, ih - bar - 10 * s);
    await lamps(f, f, iw, 4);
    shelf(f, H - f - bar, iw, bar);
    const y = H - f - bar + 9 * s, h = bar - 15 * s, a = 11.5 * s, b = 13 * s;
    if (c) {
      const cat = wrap(c.name, a, false, iw - 26, 1), win = wrap(winner(c), b, true, iw - 26, 1), pw = Math.min(iw - 12, Math.max(wide(cat[0], a), wide(win[0], b, true)) + 16);
      round((W - pw) / 2, y, pw, h, 3, PLATE); block(cat, a, win, b, (W - pw) / 2, pw, y + h / 2);
    } else text("Escolher", a, Font.systemFont(a), SNOW, f, iw, y + h / 2);
  } else {
    const big = N === 6, cols = big ? 3 : 4, rows = big ? 2 : 1, s = iw / 310, head = (big ? 33 : 24) * s, bar = (big ? 55 : 52) * s, rh = (ih - head) / rows, cw = iw / cols;
    rect(f, f, iw, head, LIP);
    text(cut(title, (big ? 17 : 14) * s, true, iw - 30), (big ? 17 : 14) * s, new Font("Georgia-Bold", (big ? 17 : 14) * s), CREAM, f, iw, f + head / 2);
    for (let r = 0; r < rows; r++) {
      const y = f + head + r * rh;
      for (let i = 0; i < cols; i++) { await pic("glow", f + i * cw, y, cw, rh - bar); await trophy(slots[r * cols + i], f + i * cw, y + 6 * s, cw, rh - bar - 6 * s); }
      await lamps(f, y, iw, 6);
      shelf(f, y + rh - bar, iw, bar);
      for (let i = 0; i < cols; i++) {
        const c = slots[r * cols + i], x = f + i * cw + 3, w = cw - 6, py = y + rh - bar + 8 * s, h = bar - 13 * s, a = (big ? 10.5 : 10) * s, b = (big ? 12 : 11.5) * s;
        if (!c) { text("Escolher", a, Font.systemFont(a), SNOW, x, w, py + h / 2); continue; }
        round(x, py, w, h, 3, PLATE);
        const win = wrap(winner(c), b, true, w - 6, big ? 2 : 1), cat = wrap(c.name, a, false, w - 6, 3 - win.length);
        block(cat, a, win, b, x, w, py + h / 2);
      }
    }
  }
  // moldura: madeira à volta, com os cantos de dentro redondos
  const frame = new Path(), k = 17 * .4477, l = f, t = f, r = W - f, b = H - f, q = 17;
  for (const [x, y, sx, sy] of [[l, t, 1, 1], [r, t, -1, 1], [r, b, -1, -1], [l, b, 1, -1]]) {
    frame.move(new Point(x, y)); frame.addLine(new Point(x + sx * q, y));
    frame.addCurve(new Point(x, y + sy * q), new Point(x + sx * k, y), new Point(x, y + sy * k)); frame.closeSubpath();
  }
  g.addPath(frame); g.setFillColor(WOOD); g.fillPath();
  rect(0, 0, W, f, WOOD); rect(0, H - f, W, f, WOOD); rect(0, 0, f, H, WOOD); rect(W - f, 0, f, H, WOOD);
}

const w = new ListWidget();
w.setPadding(0, 0, 0, 0);
w.backgroundColor = BACK;
w.url = PAGE;
w.refreshAfterDate = new Date(Date.now() + 15 * 60000);
try {
  const all = sorted(await new Request(DB + "/events.json").loadJSON()).map(e => ({ ...e, won: sorted(e.cats).filter(c => c.status === "revealed") })).filter(e => e.won.length);
  const [want, list] = String(args.widgetParameter || "").trim().split("|"), ids = (list || "").split(",");
  const mine = all.find(e => e.id === want), e = mine || all.find(x => x.state === "live") || all[all.length - 1];
  const slots = Array.from({ length: N }, (_, i) => (mine && e.won.find(c => c.id === ids[i])) || null);
  if (N === 1 && !slots[0] && e) slots[0] = e.won[e.won.length - 1];
  await draw(e?.name || "Troféus", slots);
  w.backgroundImage = g.getImage();
} catch (err) {
  const t = w.addText("Troféus: sem ligação");
  t.textColor = CREAM; t.font = Font.systemFont(13); t.centerAlignText();
}
Script.setWidget(w);
if (!config.runsInWidget) await (family === "large" ? w.presentLarge() : w.presentMedium());
Script.complete();
