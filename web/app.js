"use strict";
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), b => (b % 36).toString(36)).join("");
const native = window.TrofeusApp; // só existe dentro do APK
const S = { ready: false, events: {}, admin: undefined, votes: {}, mine: undefined, tab: "case", page: null, edit: null, size: "2x2", w: {}, fresh: false };
let be, demo = false;
const local = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

/* ---------- dados ---------- */
// Os dois backends têm a mesma forma: uid, watch(caminho, fn, erro) -> parar, update({caminho: valor}).
function demoBackend(seed) {
  const fresh = () => JSON.parse(JSON.stringify(seed())); // sem partes partilhadas entre prémios
  let tree = local.get("trofeus-demo-2") || fresh();
  const subs = new Set();
  const get = p => p.split("/").reduce((o, k) => o?.[k], tree) ?? null;
  const set = (p, v) => {
    const ks = p.split("/"), last = ks.pop();
    let o = tree;
    for (const k of ks) o = o[k] ??= {};
    if (v === null) delete o[last]; else o[last] = JSON.parse(JSON.stringify(v));
  };
  const tell = () => { local.set("trofeus-demo-2", tree); [...subs].forEach(s => s()); };
  return {
    uid: "p1",
    watch(p, fn) { const s = () => fn(get(p)); subs.add(s); setTimeout(() => subs.has(s) && s()); return () => subs.delete(s); },
    async update(ch) { for (const [p, v] of Object.entries(ch)) set(p, v); tell(); },
    reset() { tree = fresh(); tell(); },
  };
}
async function firebaseBackend(cfg) {
  const app = FB.initializeApp(cfg), auth = FB.getAuth(app), db = FB.getDatabase(app);
  const user = await new Promise((ok, no) => {
    const stop = FB.onAuthStateChanged(auth, u => { stop(); u ? ok(u) : FB.signInAnonymously(auth).then(r => ok(r.user), no); }, no);
  });
  return {
    uid: user.uid,
    watch: (p, fn, err) => FB.onValue(FB.ref(db, p), s => fn(s.val()), err),
    update: ch => FB.update(FB.ref(db), ch),
  };
}
const list = o => Object.entries(o || {}).map(([id, x]) => ({ ...x, id })).sort((a, b) => (a.order || 0) - (b.order || 0));
const events = () => list(S.events);
const live = () => events().find(e => e.state === "live");
// O evento que abre primeiro: o ativo ou, se não houver, o último terminado.
const home = () => live() || events().filter(e => e.state === "done").pop();
const won = c => c.status === "revealed";
const names = c => Object.values(c.winners || {}).map(w => w.name).join(" e ");
const makers = c => [...new Set(Object.values(c.winners || {}).map(w => w.by).filter(Boolean))].join(" e ");
const isAdmin = () => !!be && S.admin === be.uid;
// O prémio que está agora a votos (ou à espera de ser revelado). Só há um de cada vez.
const current = () => { const e = live(), c = e && list(e.cats).find(c => c.status === "open" || c.status === "closed"); return c ? { e, c } : null; };
const upcoming = e => list(e.cats).filter(c => !won(c));
const tally = (e, c) => {
  const n = {};
  for (const o of Object.values(S.votes[e.id]?.[c.id] || {})) n[o] = (n[o] || 0) + 1;
  return list(c.opts).map(o => ({ ...o, n: n[o.id] || 0 })).sort((a, b) => b.n - a.n);
};
const total = t => t.reduce((s, o) => s + o.n, 0);

async function save(ch, ok) {
  try { await be.update(ch); if (ok) toast(ok); return true; }
  catch (e) { console.error(e); toast(/permission/i.test(e.message + e.code) ? "Já não dá: a votação fechou." : "Não foi gravado. Vê a ligação à internet."); return false; }
}
let toastT;
function toast(t) { $("toast").textContent = t; $("toast").className = "on"; clearTimeout(toastT); toastT = setTimeout(() => $("toast").className = "", 2400); }
// Só mexe na página quando algo mudou, para não recomeçar as animações.
const last = {};
function put(id, prefix, make) {
  uid = 0; idp = prefix;
  const h = make();
  if (last[id] === h) return false;
  $(id).innerHTML = last[id] = h;
  return true;
}

// Ajuda escondida num "i": a mensagem só aparece quando se toca nele.
const info = text => `<button type="button" class="info" data-do="info" data-text="${esc(text)}" aria-label="Informação" aria-expanded="false"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.200"/><path d="M12 11v5.500M12 7.500v.01" stroke-width="2.200"/></svg></button>`;
const withInfo = (title, text) => `<div class="titled">${title}${info(text)}</div>`;
let tipOf = null;
function hideTip() { if (!tipOf) return; tipOf.setAttribute("aria-expanded", "false"); tipOf = null; $("tip").className = ""; $("tip").textContent = ""; }
function showTip(b) {
  hideTip(); tipOf = b; b.setAttribute("aria-expanded", "true");
  const t = $("tip"), q = b.getBoundingClientRect(), W = document.documentElement.clientWidth;
  t.textContent = b.dataset.text; t.className = "on";
  const left = Math.max(14, Math.min(q.right - t.offsetWidth + 6, W - t.offsetWidth - 14)), up = q.bottom + t.offsetHeight + 12 > innerHeight;
  t.style.left = left + "px"; t.style.top = (up ? q.top - t.offsetHeight - 4 : q.bottom + 4) + "px";
  t.style.setProperty("--x", q.left + q.width / 2 - left + "px"); t.classList.toggle("up", up);
}
document.addEventListener("pointerdown", ev => { if (tipOf && ev.target.closest(".info") !== tipOf) hideTip(); });
document.addEventListener("scroll", hideTip, true);

/* ---------- vitrine ---------- */
// Só para ver: os troféus já foram entregues, por isso não abrem nem repetem a revelação.
function niche(c, k, hero) {
  const w = won(c);
  return `<div class="niche ${hero ? "hero" : ""} ${w ? "won" : ""}" style="--d:${(k * 1.7) % 7}s"><div class="st">${trophy(c.shape, !w)}</div><div class="lip"><div class="plate">${esc(c.name)}${w ? `<strong>${esc(names(c))}</strong>` : ""}</div></div></div>`;
}
// O último prémio é o mais importante: fica em cima, ao centro. Os outros vão em prateleiras de três.
function shelves(n) {
  const out = [];
  for (let i = 0; i < n;) { const left = n - i, k = left === 4 ? 2 : Math.min(3, left); out.push([i, i + k]); i += k; }
  return out;
}
function cabinet(e) {
  const cs = list(e.cats), top = cs[cs.length - 1], rest = cs.slice(0, -1);
  return `<div class="cab">${niche(top, 0, true)}${shelves(rest.length).map(([a, b]) => `<div class="shelf">${rest.slice(a, b).map((c, i) => niche(c, a + i + 1)).join("")}</div>`).join("")}</div>`;
}
// Evento futuro: a estante às escuras, com uma lanterna a passar.
function soon() {
  const row = ss => `<div class="shelf">${ss.map(s => `<div class="niche"><div class="st">${trophy(s)}</div><div class="lip"></div></div>`).join("")}</div>`;
  return `<div class="cab soon"><div class="niche hero"><div class="st"></div><div class="lip"></div></div>${row(["cake", "star", "crown"])}${row(["mask", "gift", "tree"])}<div class="torch"></div><div class="sign"><svg viewBox="0 0 232 60" aria-hidden="true"><path d="M116 3L34 60M116 3L198 60" fill="none" stroke="#C99A63" stroke-width="3"/><circle cx="116" cy="5" r="5" fill="#C99A63"/></svg><b>Coming soon</b></div></div>`;
}
function viewCase() {
  const es = events();
  if (!es.length) return `<div class="wrap"><h1>Vitrine vazia</h1><p class="note">${isAdmin() ? "És o administrador, porque foste o primeiro a abrir a app. Cria o evento no separador Admin." : S.admin === null ? "Ainda não há administrador. Fica quem abrir primeiro a app no Android, ou este link no iPhone. No Android, a app está no separador Widget." : "O primeiro evento ainda não foi criado."}</p></div>`;
  return `<div class="pages" id="pages">${es.map((e, i) => {
    const cs = list(e.cats);
    return `<section class="page" data-e="${e.id}" aria-label="${esc(e.name)}"><div class="wrap"><div class="head"><h1>${esc(e.name)}</h1>${es.length > 1 ? `<div class="dots">${es.map((x, j) => `<button data-do="goto" data-e="${x.id}" class="${i === j ? "on" : ""}" aria-label="Ver ${esc(x.name)}"><i></i></button>`).join("")}</div>` : ""}</div>${e.state === "future" ? soon() : cs.length ? cabinet(e) : `<p class="note">Este evento ainda não tem prémios.</p>`}</div></section>`;
  }).join("")}</div>`;
}

/* ---------- widget ---------- */
const SPAN = { "1x1": [1, 1, 1], "2x2": [2, 2, 1], "4x2": [4, 2, 4], "4x4": [4, 4, 6] };
const showable = () => events().filter(e => list(e.cats).some(won));
// No APK cada widget do ecrã tem a sua escolha; na página web, é uma por tamanho.
const placed = () => { try { return JSON.parse(native.widgets()); } catch { return []; } };
const IOS = /iPhone|iPad/.test(navigator.userAgent), DROID = /Android/.test(navigator.userAgent);
const wantedWidget = new URLSearchParams(location.search).get("widget");
const keyOf = size => (native ? S.key : size);
function choice(size) {
  const es = showable(), w = S.w[keyOf(size)] || {}, e = es.find(x => x.id === w.e) || es.find(x => x.state === "live") || es[es.length - 1];
  const all = e ? list(e.cats).filter(won) : [], n = SPAN[size][2];
  const slots = Array.from({ length: n }, (_, i) => (w.e === e?.id && all.find(c => c.id === w.ids?.[i])) || null);
  // Nos tamanhos de um só troféu, sem escolha, fica o último prémio.
  if (n === 1 && !slots[0]) slots[0] = all[all.length - 1] || null;
  return { e, slots, all };
}
function widget(size) {
  const { e, slots } = choice(size);
  const b = (i, inner, c) => `<button class="${size.length && SPAN[size][2] > 1 ? "wi" : ""}" data-do="slot" data-i="${i}" aria-label="${c ? "Trocar " + esc(c.name) : "Escolher troféu"}">${inner}</button>`;
  const one = slots[0], cell = (c, i) => b(i, `${c ? trophy(c.shape) : GHOST}<span><em class="${c ? "" : "none"}">${c ? `${esc(c.name)}<strong>${esc(names(c))}</strong>` : "Escolher"}</em></span>`, c);
  if (size === "1x1") return `<div class="w w11">${b(0, one ? trophy(one.shape) : GHOST, one)}</div>`;
  if (size === "2x2") return `<div class="w w22">${b(0, `<span class="wst">${one ? trophy(one.shape) : GHOST}</span><span class="wl"><em class="${one ? "" : "none"}">${one ? `${esc(one.name)}<strong>${esc(names(one))}</strong>` : "Escolher"}</em></span>`, one)}</div>`;
  const rows = size === "4x2" ? [slots] : [slots.slice(0, 3), slots.slice(3)];
  return `<div class="w w${size.replace("x", "")}"><div class="wn">${esc(e?.name || "Troféus")}</div>${rows.map((r, j) => `<div class="wrow">${r.map((c, i) => cell(c, j * 3 + i)).join("")}</div>`).join("")}</div>`;
}
function viewWidget() {
  let chips;
  if (native) {
    const ws = placed();
    if (!ws.length) return `<div class="wrap"><h1>Widget</h1><p class="note">Ainda não tens nenhum widget no ecrã principal.</p><button class="go full" data-do="pin">Pôr widget no ecrã</button></div>`;
    ws.forEach(x => { S.w[x.key] = x.choice; });
    const now = ws.find(x => x.key === S.key) || ws[ws.length - 1];
    S.key = now.key; S.size = now.size;
    chips = ws.length > 1 ? ws.map((x, i) => `<button data-do="size" data-k="${x.key}" data-s="${x.size}" aria-pressed="${x.key === S.key}">${i + 1}.º, ${x.size.replace("x", " × ")}</button>`).join("") : "";
  } else {
    if (IOS && S.size === "1x1") S.size = "2x2";
    chips = Object.keys(SPAN).filter(s => !IOS || s !== "1x1").map(s => `<button data-do="size" data-s="${s}" aria-pressed="${s === S.size}">${s.replace("x", " × ")}</button>`).join("");
  }
  const [w, h] = SPAN[S.size], es = showable(), { e } = choice(S.size);
  const after = native ? `<div class="after">${wantedWidget ? `<button class="go full" data-do="done">Concluído</button>` : `<button class="quiet full" data-do="pin">Adicionar outro widget</button>`}</div>`
    : demo ? "" : DROID ? `<div class="card"><h2>Instalar no Android</h2><p class="note">O widget vem com a app.</p><a class="btnlink" href="trofeus.apk" download>Descarregar a app</a></div>`
    : IOS ? `<div class="card">${withInfo("<h2>Pôr no iPhone</h2>", "Instala a app gratuita Scriptable. Copia o código, abre a Scriptable, toca em + e cola. Dá-lhe o nome Troféus. Só é preciso uma vez.")}<button class="go full" data-do="ioscode">1. Copiar o código</button>${withInfo(`<span>Para cada widget:</span>`, "Escolhe em cima o tamanho e os troféus e copia a escolha. No ecrã principal, toca sem largar no widget da Scriptable, Editar widget, escolhe o script Troféus e cola em Parameter.")}<button class="quiet full" data-do="ioschoice">2. Copiar esta escolha</button></div>` : "";
  return `<div class="wrap">${withInfo("<h1>Widget</h1>", "Toca num troféu para o trocar. Só aparecem os que já têm vencedor." + (native || IOS ? "" : " O tamanho 1 × 1 só existe no Android."))}${chips ? `<div class="seg">${chips}</div>` : ""}${es.length ? `<label for="wev">Evento</label><select id="wev">${es.map(x => `<option value="${x.id}" ${x.id === e.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select>` : `<p class="note">Os troféus aparecem aqui quando forem entregues.</p>`}<div class="screen"><div class="cells"><div style="grid-column:span ${w};grid-row:span ${h}">${widget(S.size)}</div>${`<i class="app"></i>`.repeat(w * h >= 8 ? 4 : 16 - w * h)}</div></div>${after}</div>`;
}
function keepWidget(w) {
  S.w[keyOf(S.size)] = w;
  if (native) native.saveWidget(S.key, JSON.stringify(w)); else local.set("trofeus-widget", S.w);
}

/* ---------- gerir ---------- */
const STATE = { future: "Futuro", live: "Ativo", done: "Terminado" };
// Um evento só termina com tudo entregue: na vitrine de um evento terminado não há panos.
const missing = e => { const cs = list(e.cats), n = upcoming(e).length; return !cs.length ? "ainda não tem prémios" : n ? `ainda tem ${n} ${n === 1 ? "prémio" : "prémios"} por entregar` : ""; };
const plenty = c => { const n = Object.keys(c.opts || {}).length; return n < 2 ? "Faltam opções" : n + " opções"; };
const ICON = {
  delcat: '<path d="M4 6.5h16M9.5 6.5V4h5v2.500M6 6.500l1 13.500h10l1-13.500M10 10.500v6M14 10.500v6"/>',
  redo: '<path d="M4.500 12a7.500 7.500 0 0 1 13-5.100L20 9.300M20 4.500v4.800h-4.800M19.500 12a7.500 7.500 0 0 1-13 5.100L4 14.700M4 19.500v-4.800h4.800"/>',
};
ICON.delev = ICON.delcat;
ICON.cancel = '<path d="M6 6l12 12M18 6L6 18"/>';
ICON.ask = '<path d="M4 12.500h16V20H4zM8 12.500V4h8v8.500M10.300 8l1.400 1.400 2.300-2.600"/>';
// Botão de manter premido: enche da esquerda para a direita e só atua quando está cheio.
// O texto existe em duas camadas: a de cima, já com a cor, vai sendo destapada enquanto se pressiona.
const hold = (kind, attrs, text) => {
  const inner = `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[kind]}</svg><b>${text}</b>`;
  return `<button class="hold ${{ redo: "again", ask: "start" }[kind] || "del"}" data-hold="${kind}" ${attrs} data-hint="Continua a pressionar até encher"><span>${inner}</span><span class="ink" aria-hidden="true">${inner}</span></button>`;
};
const grip = name => `<button type="button" class="grip" aria-label="Mudar ${esc(name)} de lugar. Arrasta, ou usa as setas do teclado."><svg viewBox="0 0 16 24" width="16" height="24" aria-hidden="true">${[5, 12, 19].map(y => `<circle cx="4" cy="${y}" r="2"/><circle cx="12" cy="${y}" r="2"/>`).join("")}</svg></button>`;
// Uma opção: tocar no texto edita-o ali mesmo; os pontos arrastam.
const option = (o, P) => S.optEdit === o.id
  ? `<form class="li edit" data-id="${o.id}" data-do="saveopt" ${P} data-o="${o.id}"><div><label for="eo-${o.id}">Nome do prato ou da pessoa</label><input id="eo-${o.id}" value="${esc(o.name)}" maxlength="40" autocomplete="off" required><label for="eb-${o.id}">Quem fez o prato</label><input id="eb-${o.id}" value="${esc(o.by)}" maxlength="30" autocomplete="off"></div><button class="plus" aria-label="Guardar"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></button></form>`
  : `<div class="li" data-id="${o.id}">${grip(o.name)}<button class="txt" data-do="editopt" data-o="${o.id}" aria-label="Editar ${esc(o.name)}">${esc(o.name)}${o.by ? `<small>Feito por ${esc(o.by)}</small>` : ""}</button><button class="x" data-do="delopt" ${P} data-o="${o.id}" aria-label="Remover ${esc(o.name)}">✕</button></div>`;
// Janela de um prémio. Fica por cima de tudo e o resto da página não responde enquanto está aberta.
function viewModal() {
  const e = S.modal && events().find(x => x.id === S.modal.e), cs = e ? list(e.cats) : [], c = cs.find(x => x.id === S.modal?.c);
  if (!c || !isAdmin()) { S.modal = null; return ""; }
  const os = list(c.opts), P = `data-e="${e.id}" data-c="${c.id}"`;
  return `<div class="veil mid" data-out="shutprize"><div class="win" role="dialog" aria-modal="true" aria-label="${esc(c.name)}" tabindex="-1"><div class="winhead"><h2>${esc(c.name)}</h2><button class="x" data-do="shutprize" aria-label="Fechar">✕</button></div>
  <form data-do="rename" ${P}><label for="r-${c.id}">Nome do prémio</label><div class="row"><input id="r-${c.id}" value="${esc(c.name)}" maxlength="40" required><button class="quiet fit">Guardar</button></div></form>
  <label>Troféu</label><div class="shapes">${Object.entries(SHAPES).map(([k, n]) => `<button data-do="shape" ${P} data-s="${k}" aria-label="${n}" aria-pressed="${k === c.shape}">${trophy(k)}</button>`).join("")}</div>
  ${withInfo("<label>Opções a votos</label>", "Toca no texto de uma opção para o editar. Arrasta pelos pontos para mudar a ordem.")}<div id="opts" class="sortable" data-path="events/${e.id}/cats/${c.id}/opts">${os.map(o => option(o, P)).join("")}</div>
  <form class="add" data-do="addopt" ${P}><div class="addhead"><h3>Nova opção</h3><button class="plus" aria-label="Adicionar opção"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 4.500v15M4.500 12h15"/></svg></button></div><label for="n-${c.id}">Nome do prato ou da pessoa</label><input id="n-${c.id}" maxlength="40" autocomplete="off" required>${withInfo(`<label for="b-${c.id}">Quem fez o prato</label>`, "Só para pratos. Se a opção for uma pessoa, deixa vazio.")}<input id="b-${c.id}" maxlength="30" autocomplete="off"></form>
  <div class="winfoot">${!won(c) && e.state === "live" && !current() ? hold("ask", P, "Pressionar para abrir votação") : ""}${won(c) && e.state !== "done" ? hold("redo", P, "Pressionar para repetir votação") : ""}${hold("delcat", P, "Pressionar para apagar")}</div></div></div>`;
}
// Tudo o que conduz a cerimónia está aqui: a vitrine e o ecrã de voto são iguais para toda a gente.
function viewLive() {
  const now = current(), e = now?.e || live();
  if (!e) return "";
  if (!now) {
    const nx = upcoming(e)[0];
    return `<div class="card"><h2>Ao vivo</h2>${nx ? `<p class="note">A seguir: <b>${esc(nx.name)}</b></p>${hold("ask", `data-e="${e.id}" data-c="${nx.id}"`, "Pressionar para abrir votação")}` : `<p class="note" style="margin-bottom:0">${list(e.cats).length ? "Todos os troféus foram entregues." : "Cria os prémios para começar."}</p>`}</div>`;
  }
  const c = now.c, D = `data-e="${e.id}" data-c="${c.id}"`, n = total(tally(e, c)), open = c.status === "open";
  return `<div class="card on"><h2>${esc(c.name)}</h2><p class="note">${open ? "Votação aberta" : "Votação fechada"}, ${n} ${n === 1 ? "voto" : "votos"}</p>${open
    ? `<button class="go full" data-do="shut" ${D}>Fechar votação</button><div style="margin-top:10px">${hold("cancel", D, "Pressionar para cancelar")}</div>`
    : `<button class="go full" data-do="reveal" ${D}>Revelar vencedor</button><div class="row"><button class="quiet" data-do="tally" ${D}>Ver votos</button><button class="quiet" data-do="reopen" ${D}>Reabrir</button></div>`}</div>`;
}
function viewAdmin() {
  const es = events(), e = es.find(x => x.id === S.edit) || live() || es[es.length - 1];
  S.edit = e?.id;
  const pick = es.length ? `<div class="chips">${es.map(x => `<button data-do="edit" data-e="${x.id}" ${x.id === e.id ? 'style="border-color:var(--act);font-weight:700"' : ""}>${esc(x.name)}</button>`).join("")}</div>` : "";
  const prize = (c, i, cs) => `<div class="prize" data-id="${c.id}" data-c="${c.id}">${grip(c.name)}<button class="open" data-do="prize" data-e="${e.id}" data-c="${c.id}">${trophy(c.shape)}<span>${esc(c.name)}<small>${won(c) ? "Ganhou " + esc(names(c)) : plenty(c)}${i === cs.length - 1 ? ", no topo da vitrine" : ""}</small></span></button></div>`;
  const cs = e ? list(e.cats) : [];
  return `<div class="wrap"><h1>Admin</h1>${viewLive()}${pick}${e ? `<div class="card"><form data-do="evname" data-e="${e.id}"><label for="en" style="margin-top:0">Nome do evento</label><div class="row"><input id="en" value="${esc(e.name)}" maxlength="40" required><button class="quiet fit">Guardar</button></div></form><label>Estado</label><div class="seg">${Object.entries(STATE).map(([k, n]) => `<button data-do="evstate" data-e="${e.id}" data-s="${k}" aria-pressed="${k === e.state}" ${k === "done" && e.state !== "done" && missing(e) ? 'class="off" aria-disabled="true"' : ""}>${n}</button>`).join("")}</div></div>
  <div class="card">${withInfo("<h2>Prémios</h2>", "Toca num prémio para o editar. Arrasta pelos pontos para mudar a ordem de apresentação.")}<div id="prizes" class="sortable" data-path="events/${e.id}/cats">${cs.map(prize).join("")}</div>${e.state === "done" ? "" : `<form data-do="addcat" data-e="${e.id}"><div class="row"><input id="cn" placeholder="Novo prémio" aria-label="Novo prémio" maxlength="40" required><button class="go fit">Criar</button></div></form>`}</div>` : ""}
  <form class="card" data-do="addev">${withInfo("<h2>Novo evento</h2>", es.length ? "Começa como Futuro, com os mesmos prémios do último evento e sem opções." : "Este fica logo ativo.")}<div class="row"><input id="ne" placeholder="Natal 2027" aria-label="Nome do novo evento" maxlength="40" required><button class="go fit">Criar</button></div></form>
  ${e && es.length > 1 ? hold("delev", `data-e="${e.id}"`, `Pressionar para apagar ${esc(e.name)}`) : ""}</div>`;
}

/* ---------- ao vivo: votar, esperar, revelar ---------- */
// Parte o nome em até 3 linhas de forma a que as letras fiquem o maior possível (medidas para 354 de largura).
function setTitle(name, wide = 354, cap = 66, tall = 172) {
  const w = name.trim().split(/\s+/);
  let best = null;
  const walk = (k, ls) => {
    if (k === w.length) {
      const fs = Math.min(cap, wide / (Math.max(...ls.map(l => l.length)) * .575), tall / (ls.length * 1.02));
      // evita linhas a mais e palavras de ligação ("do", "da", "de") sozinhas ou no fim de uma linha
      const small = /^(d[aeo]s?|e|a|o|à|ao|com|em|n[ao]|mais)$/i;
      const score = fs - ls.length * 2 - ls.reduce((s, l, i) => s + (small.test(l) ? 20 : 0) + (i < ls.length - 1 && small.test(l.split(" ").pop()) ? 7 : 0), 0);
      if (!best || score > best.score) best = { fs, ls, score };
      return;
    }
    if (ls.length < 3) walk(k + 1, [...ls, w[k]]);
    if (ls.length) walk(k + 1, [...ls.slice(0, -1), ls[ls.length - 1] + " " + w[k]]);
  };
  walk(0, []);
  return best;
}
// O nome da categoria começa apagado e as letras acendem uma a uma.
function banner(c) {
  const t = setTitle(c.name, 340, 62);
  let n = 0;
  const chars = l => [...l].map(x => x === " " ? " " : `<i style="--n:${n++}">${esc(x)}</i>`).join("");
  return `<div class="bn" style="--fs:${(t.fs / 3.54).toFixed(2)}cqi"><h1 aria-label="${esc(c.name)}"><span aria-hidden="true">${t.ls.map(l => `<span class="ln">${chars(l)}</span>`).join("")}</span></h1></div>`;
}
const VOTE_MS = 900;
function choiceRow(o, D) {
  const mine = S.mine === o.id, inner = `<b>${esc(o.name)}${o.by ? `<small>${esc(o.by)}</small>` : ""}</b>`;
  return `<button class="hold op ${mine ? "mine" : ""} ${mine && S.fresh ? "fresh" : ""}" ${mine ? "" : `data-hold="vote" data-ms="${VOTE_MS}" data-hint="Continua a pressionar para votar"`} style="--ms:${VOTE_MS}ms" ${D} data-o="${o.id}" aria-pressed="${mine}"><span>${inner}</span><span class="ink" aria-hidden="true">${inner}</span>${mine ? "<em>Votado</em>" : ""}</button>`;
}
function viewStage() {
  const now = current();
  if (!now || S.tab === "admin") return "";
  const { e, c } = now, os = list(c.opts), D = `data-e="${e.id}" data-c="${c.id}"`, open = c.status === "open";
  if (!open) return `<div class="live" role="dialog" aria-label="${esc(c.name)}"><div><div class="big">${trophy(c.shape, true)}</div><h1>${esc(c.name)}</h1><p class="note">Votação fechada. E o vencedor é…</p></div></div>`;
  return `<div class="live vote" role="dialog" aria-label="Votar em ${esc(c.name)}"><div>${banner(c)}<div class="opts">${os.map(o => choiceRow(o, D)).join("")}</div><p class="note">${S.mine ? "Podes mudar até a votação fechar." : "Pressiona a tua escolha."}</p></div></div>`;
}
function reveal(c) {
  const R = (a, b) => (a + Math.random() * (b - a)).toFixed(1), cols = ["--cloth", "--m2", "--act", "--m1", "--lit"];
  uid = 0; idp = "r";
  $("layer").innerHTML = `<div class="live rev" role="dialog" aria-label="${esc(c.name)}"><div><div class="big">${trophy(c.shape, true)}</div><p>${esc(c.name)}</p><div class="who"><h1>${esc(names(c))}</h1>${makers(c) ? `<p class="note">de ${esc(makers(c))}</p>` : ""}<div style="margin-top:22px"><button class="go" data-do="seen">Ver na vitrine</button></div></div></div>${Array.from({ length: 70 }, (_, k) => `<i class="conf" style="left:${R(0, 100)}%;background:var(${cols[k % 5]});animation-delay:${R(1.9, 3.4)}s;animation-duration:${R(2.2, 3.8)}s;--r:${R(200, 900)}deg;--x:${R(-60, 60)}px"></i>`).join("")}</div>`;
}
const SLOW = 1.3; // ritmo da viagem do voto até à urna
async function flyVote(o, q) {
  const W = document.documentElement.clientWidth, H = innerHeight, pw = 176, ph = 112, bw = 236, bh = 168;
  const cx = W / 2, cy = H * .3, boxTop = Math.min(H * .56, H - bh - 40);
  $("fx").innerHTML = `<div class="flight"><div class="slip"><div><b>${esc(o.name)}</b>${o.by ? `<small>${esc(o.by)}</small>` : ""}</div></div><div class="urna" style="width:${bw}px;height:${bh}px;left:${cx - bw / 2}px;top:${boxTop}px"><u></u><div><b>Votos</b></div></div></div>`;
  const slip = $("fx").querySelector(".slip"), box = $("fx").querySelector(".urna");
  const at = (x, y, w, h, more) => ({ left: x + "px", top: y + "px", width: w + "px", height: h + "px", ...more });
  const go = (el, to, duration, easing = "cubic-bezier(.4,0,.2,1)") => el.animate(to, { duration: duration * SLOW, easing, fill: "forwards" }).finished;
  Object.assign(slip.style, at(q.left, q.top, q.width, q.height));
  // o nome parte de onde estava na lista e desliza para o meio do papel
  const from = document.querySelector(`#stage .op[data-o="${o.id}"] b`).getBoundingClientRect(), text = slip.firstChild, tq = text.getBoundingClientRect();
  const align = getComputedStyle(document.querySelector("#stage .op span")).textAlign === "center" ? 0 : from.left - tq.left;
  text.style.transform = `translateX(${align}px)`;
  $("stage").className = "voting";
  box.style.transform = `translateY(${H - boxTop + 20}px)`;
  await sleep(280 * SLOW);
  go(text, { transform: "none" }, 480);
  await go(slip, at(cx - q.width / 2, cy - q.height / 2, q.width, q.height), 480);
  go(box, { transform: "none" }, 620, "cubic-bezier(.2,.8,.3,1)");
  await go(slip, at(cx - pw / 2, cy - ph / 2, pw, ph, { background: "#FFFEFA", borderRadius: "2px", color: "#26302C", transform: "rotate(-3deg)", boxShadow: "0 10px 22px rgba(0,0,0,.35)" }), 520);
  await sleep(260 * SLOW);
  await go(slip, { top: boxTop - ph + 6 + "px", transform: "rotate(0deg)" }, 360);
  await go(slip, { top: boxTop + 22 + "px", boxShadow: "0 0 0 rgba(0,0,0,0)" }, 430, "cubic-bezier(.5,0,.9,.6)");
  slip.style.visibility = "hidden";
  await box.animate([{ transform: "none" }, { transform: "scale(1.035,.955)" }, { transform: "scale(.99,1.015)" }, { transform: "none" }], { duration: 300 * SLOW }).finished;
  await sleep(180 * SLOW);
  await go(box, { transform: `translateY(${H - boxTop + 20}px)` }, 380, "cubic-bezier(.6,0,.9,.4)");
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pick = new Set();
function tallySheet(e, c) {
  uid = 0; idp = "t";
  $("layer").innerHTML = `<div class="veil" data-out="close"><div class="sheet" role="dialog" aria-label="Votos">${withInfo(`<h2>${esc(c.name)}</h2>`, "Só tu vês os votos. Em caso de empate, deixa um ou os dois.")}${tally(e, c).map(o => `<button class="pick" aria-pressed="${pick.has(o.id)}" data-do="pick" data-e="${e.id}" data-c="${c.id}" data-o="${o.id}"><span>${esc(o.name)}<small>${esc(o.by)}</small></span><b>${o.n}</b></button>`).join("")}<div class="row"><button class="quiet" data-do="close">Voltar</button><button class="go" data-do="give" data-e="${e.id}" data-c="${c.id}" ${pick.size ? "" : "disabled"}>Revelar</button></div></div></div>`;
}
const leaders = (e, c) => { const t = tally(e, c); return t.filter(o => o.n && o.n === t[0].n).map(o => o.id); };

/* ---------- desenhar ---------- */
function render() {
  if (!S.ready || S.admin === undefined) return;
  if (S.tab === "admin" && !isAdmin()) S.tab = "case";
  document.body.classList.toggle("demo", demo); document.body.classList.toggle("boss", isAdmin());
  if (S.drag) return; // redesenha quando o prémio for largado
  const f = document.activeElement, fid = f?.tagName === "INPUT" ? f.id : null, sel = fid && [f.selectionStart, f.selectionEnd];
  const keep = {}, x = $("pages")?.scrollLeft, had = !!last.modal, y = $("modal").querySelector(".win")?.scrollTop;
  document.querySelectorAll("#main input[id],#modal input[id]").forEach(i => { if (i.value !== i.defaultValue) keep[i.id] = i.value; });
  const drew = put("main", "m", { case: viewCase, widget: viewWidget, admin: viewAdmin }[S.tab]), pop = put("modal", "w", S.tab === "admin" ? viewModal : () => "");
  if (drew || pop) {
    for (const [id, v] of Object.entries(keep)) if ($(id)) $(id).value = v;
    if (fid && $(fid) && $(fid) !== document.activeElement) { $(fid).focus({ preventScroll: true }); $(fid).setSelectionRange(...sel); }
  }
  if (pop) {
    const win = $("modal").querySelector(".win");
    for (const id of ["main", "nav"]) $(id).inert = !!win;
    document.documentElement.classList.toggle("held", !!win);
    if (win && had) win.scrollTop = y; else if (win) win.focus({ preventScroll: true });
  }
  const pg = drew && $("pages");
  if (pg) {
    if (x !== undefined) pg.scrollLeft = x; else goto(S.page || home()?.id, true);
    pg.addEventListener("scroll", () => { S.page = pg.children[Math.round(pg.scrollLeft / pg.clientWidth)]?.dataset.e; }, { passive: true });
  }
  $("nav").hidden = false;
  put("nav", "n", () => [["case", current()?.c.status === "open" ? "Votar" : "Vitrine"], ["widget", "Widget"], ...(isAdmin() ? [["admin", "Admin"]] : [])].map(([k, t]) => `<button data-do="tab" data-t="${k}" ${S.tab === k ? 'aria-current="page"' : ""}>${t}</button>`).join(""));
  put("stage", "s", viewStage);
  // o nome só se acende quando a votação abre, não a cada alteração
  const now = current(), key = now?.c.status === "open" && S.tab !== "admin" ? now.c.id : null;
  if (key && key !== S.unrolled) document.querySelector("#stage .bn")?.classList.add("unroll");
  S.unrolled = key;
  if (demo) {
    $("demo").hidden = false;
    put("demo", "x", () => `<p>Demonstração. Vota com os quatro telemóveis:</p><div>${["Admin", "2.º", "3.º", "4.º"].map((n, i) => `<button data-do="who" data-u="p${i + 1}" aria-pressed="${be.uid === "p" + (i + 1)}">${n}</button>`).join("")}<button data-do="reset">Repor</button></div>`);
  }
}
function goto(id, now) {
  const p = [...($("pages")?.children || [])].find(s => s.dataset.e === id);
  if (p) $("pages").scrollTo({ left: p.offsetLeft - $("pages").offsetLeft, behavior: now ? "instant" : "smooth" });
}

/* ---------- ações ---------- */
const nextOrder = o => Math.max(0, ...Object.values(o || {}).map(x => x.order || 0)) + 1;
const cat = d => S.events[d.e].cats[d.c], path = d => `events/${d.e}/cats/${d.c}`;
const close = () => { $("layer").innerHTML = ""; };
const act = {
  close,
  seen(d) { close(); act.tab({ t: "case" }); },
  tab(d) { S.tab = d.t; S.modal = null; render(); scrollTo(0, 0); },
  goto: d => goto(d.e),
  ask(d) {
    const c = cat(d);
    if (Object.keys(c.opts || {}).length < 2) { S.edit = d.e; S.tab = "admin"; S.modal = { e: d.e, c: d.c }; render(); return toast("Junta pelo menos 2 opções"); }
    if (current()) return;
    S.modal = null; scrollTo(0, 0);
    return save({ [path(d) + "/status"]: "open" });
  },
  // As outras opções desaparecem, a escolhida vai ao centro, vira papel e entra na urna.
  async vote(d) {
    if (S.mine === d.o || $("fx").firstChild) return;
    const o = cat(d).opts[d.o], q = document.querySelector(`#stage .op[data-o="${d.o}"]`).getBoundingClientRect();
    const saved = save({ [`votes/${d.e}/${d.c}/${be.uid}`]: d.o });
    if (!STILL) await flyVote({ ...o, id: d.o }, q);
    const ok = await saved;
    S.fresh = ok; render(); S.fresh = false;
    $("stage").className = "back"; $("fx").innerHTML = "";
    setTimeout(() => { $("stage").className = ""; }, 500);
  },
  shut: d => save({ [path(d) + "/status"]: "closed" }),
  reopen: d => save({ [path(d) + "/status"]: "open" }),
  cancel: d => save({ [path(d) + "/status"]: "draft", [`votes/${d.e}/${d.c}`]: null }, "Votação cancelada"),
  tally(d) { pick = new Set(leaders(S.events[d.e] && { ...S.events[d.e], id: d.e }, { ...cat(d), id: d.c })); act.sheet(d); },
  sheet: d => tallySheet({ ...S.events[d.e], id: d.e }, { ...cat(d), id: d.c }),
  reveal(d) {
    const l = leaders({ id: d.e }, { ...cat(d), id: d.c });
    if (l.length !== 1) { toast(l.length ? "Empate. Escolhe quem ganha." : "Ninguém votou. Escolhe tu."); return act.tally(d); }
    pick = new Set(l); return act.give(d);
  },
  pick(d) { pick.has(d.o) ? pick.delete(d.o) : pick.add(d.o); act.sheet(d); },
  give(d) {
    const c = cat(d), w = {};
    for (const id of pick) if (c.opts?.[id]) w[id] = { name: c.opts[id].name, by: c.opts[id].by || "" };
    close();
    return save({ [path(d) + "/winners"]: w, [path(d) + "/status"]: "revealed" });
  },
  redo: d => save({ [path(d) + "/status"]: "draft", [path(d) + "/winners"]: null, [`votes/${d.e}/${d.c}`]: null }, "Pronto para votar outra vez"),
  // gerir
  edit(d) { S.edit = d.e; render(); },
  evname: d => save({ [`events/${d.e}/name`]: $("en").value.trim() || S.events[d.e].name }, "Guardado"),
  evstate(d) {
    if (current()) return toast("Acaba primeiro a votação aberta");
    const ends = d.s === "done" ? { ...S.events[d.e] } : d.s === "live" && live()?.id !== d.e ? live() : null;
    if (ends && missing(ends)) return toast(`${ends.name} ${missing(ends)}${d.s === "live" ? ". Acaba-o ou passa-o a Futuro." : "."}`);
    const ch = { [`events/${d.e}/state`]: d.s };
    if (d.s === "live") for (const e of events()) if (e.id !== d.e && e.state === "live") ch[`events/${e.id}/state`] = "done";
    return save(ch);
  },
  async addev() {
    const name = $("ne").value.trim(); if (!name) return;
    const es = events(), id = newId(), cats = {};
    list(es[es.length - 1]?.cats).forEach((c, i) => cats[newId()] = { name: c.name, shape: c.shape, status: "draft", order: i + 1 });
    if (await save({ [`events/${id}`]: { name, state: es.length ? "future" : "live", order: nextOrder(S.events), cats } })) { S.edit = id; $("ne").value = ""; render(); scrollTo(0, 0); }
  },
  delev: d => save({ [`events/${d.e}`]: null, [`votes/${d.e}`]: null }, "Evento apagado"),
  async addcat(d) {
    const name = $("cn").value.trim(); if (!name) return;
    const cs = S.events[d.e].cats, used = new Set(Object.values(cs || {}).map(c => c.shape));
    const shape = Object.keys(SHAPES).find(s => !used.has(s)) || "cup";
    if (await save({ [`events/${d.e}/cats/${newId()}`]: { name, shape, status: "draft", order: nextOrder(cs) } })) { $("cn").value = ""; $("cn").focus(); }
  },
  rename: d => save({ [path(d) + "/name"]: $("r-" + d.c).value.trim() || cat(d).name }, "Guardado"),
  shape: d => save({ [path(d) + "/shape"]: d.s }),
  async addopt(d) {
    const name = $("n-" + d.c).value.trim(), by = $("b-" + d.c).value.trim(); if (!name) return;
    if (await save({ [`${path(d)}/opts/${newId()}`]: { name, by, order: nextOrder(cat(d).opts) } })) { $("n-" + d.c).value = ""; $("b-" + d.c).value = ""; $("n-" + d.c).focus(); }
  },
  editopt(d) { S.optEdit = d.o; render(); const i = $("eo-" + d.o); i.focus(); i.setSelectionRange(i.value.length, i.value.length); },
  saveopt(d) {
    const name = $("eo-" + d.o).value.trim(), by = $("eb-" + d.o).value.trim(), p = path(d);
    if (!name) return;
    const ch = { [`${p}/opts/${d.o}/name`]: name, [`${p}/opts/${d.o}/by`]: by };
    if (cat(d).winners?.[d.o]) ch[`${p}/winners/${d.o}`] = { name, by }; // se já ganhou, a placa da vitrine acompanha
    S.optEdit = null;
    return save(ch).then(ok => { render(); return ok; });
  },
  delopt: d => save({ [`${path(d)}/opts/${d.o}`]: null }),
  prize(d) { S.optEdit = null; S.modal = { e: d.e, c: d.c }; render(); },
  shutprize() { const c = S.modal?.c; S.modal = null; render(); document.querySelector(`.prize[data-c="${c}"] .open`)?.focus({ preventScroll: true }); },
  delcat: d => save({ [path(d)]: null, [`votes/${d.e}/${d.c}`]: null }, "Prémio apagado"),
  // widget
  size(d) { S.size = d.s; if (d.k) S.key = d.k; render(); },
  pin: () => native.pinWidget(),
  done: () => native.done(),
  async ioscode() {
    const code = (S.ios || "").replace("__DB__", S.cfg.databaseURL.replace(/\/$/, "")).replace("__PAGE__", location.origin + location.pathname.replace(/[^/]*$/, ""));
    try { if (!S.ios) throw 0; await navigator.clipboard.writeText(code); toast("Código copiado"); } catch { toast("Não deu para copiar. Volta a abrir a página no Safari."); }
  },
  async ioschoice() {
    const { e, slots } = choice(S.size);
    if (!e) return toast("Ainda não há troféus entregues");
    try { await navigator.clipboard.writeText(`${e.id}|${slots.map(c => c?.id || "").join(",")}`); toast("Escolha copiada"); } catch { toast("Não deu para copiar. Tenta no Safari."); }
  },
  slot(d) {
    const { e, slots, all } = choice(S.size), i = +d.i;
    if (!all.length) return toast("Ainda não há troféus entregues");
    uid = 0; idp = "p";
    $("layer").innerHTML = `<div class="veil" data-out="close"><div class="sheet" role="dialog" aria-label="Escolher troféu"><h2>${esc(e.name)}</h2>${all.map(c => `<button class="pick" data-do="setslot" data-i="${i}" data-c="${c.id}" aria-pressed="${slots[i]?.id === c.id}">${trophy(c.shape)}<span>${esc(names(c))}<small>${esc(c.name)}</small></span></button>`).join("")}<div class="row"><button class="quiet" data-do="close">Fechar</button>${SPAN[S.size][2] > 1 && slots[i] ? `<button class="quiet" data-do="setslot" data-i="${i}" data-c="">Deixar vazio</button>` : ""}</div></div></div>`;
  },
  setslot(d) {
    const { e, slots } = choice(S.size), ids = slots.map(c => c?.id || "");
    const twin = d.c ? ids.indexOf(d.c) : -1;
    if (twin >= 0) ids[twin] = ids[+d.i]; // já estava noutro lugar: trocam
    ids[+d.i] = d.c;
    keepWidget({ e: e.id, ids }); close(); render();
  },
  // só na demonstração
  who(d) { S.modal = null; be.uid = d.u; mineKey = null; close(); if (S.tab === "admin") S.tab = "case"; sync(); render(); },
  reset() { if (confirm("Voltar ao exemplo inicial?")) { S.modal = null; known = null; S.page = null; S.w = {}; local.set("trofeus-widget", {}); close(); be.uid = "p1"; mineKey = null; be.reset(); goto(home()?.id, true); } },
};
const run = (el, ev) => { const fn = act[el.dataset.do]; if (fn) { ev.preventDefault(); fn(el.dataset); } };
document.addEventListener("click", ev => { const el = ev.target.closest("button[data-do]"); if (!el) return; if (el.dataset.do === "info") return tipOf === el ? hideTip() : showTip(el); run(el, ev); });
// Clicar fora da janela (ou Esc) fecha-a. Só conta se o toque também começou fora.
let downOn = null;
document.addEventListener("pointerdown", ev => { downOn = ev.target; });
document.addEventListener("click", ev => { const o = ev.target.dataset?.out; if (o && downOn === ev.target) act[o]({}); });
document.addEventListener("keydown", ev => { if (ev.key === "Escape" && tipOf) hideTip(); else if (ev.key === "Escape" && S.optEdit && S.modal) { S.optEdit = null; render(); } else if (ev.key === "Escape") { const v = [...document.querySelectorAll("[data-out]")].pop(); if (v) act[v.dataset.out]({}); } });

/* botões de manter premido: enchem e só atuam quando estão cheios */
const HOLD = 1300;
let holding = null;
function letGo(early) {
  if (!holding) return;
  clearTimeout(holding.t); holding.b.classList.remove("filling");
  if (early && Date.now() - holding.at < 400) toast(holding.b.dataset.hint);
  holding = null;
}
function press(b) {
  if (holding) return;
  $("toast").className = ""; b.classList.add("filling");
  holding = { b, at: Date.now(), t: setTimeout(() => { const d = { ...b.dataset }; letGo(); navigator.vibrate?.(30); act[d.hold](d); }, +b.dataset.ms || HOLD) };
}
document.addEventListener("pointerdown", ev => { const b = ev.target.closest("[data-hold]"); if (b && !ev.button) press(b); });
document.addEventListener("pointerup", () => letGo(true));
document.addEventListener("pointercancel", () => letGo()); // passou a ser um deslizar da página
document.addEventListener("pointermove", ev => { if (holding && document.elementFromPoint(ev.clientX, ev.clientY)?.closest(".hold") !== holding.b) letGo(); });
document.addEventListener("contextmenu", ev => { if (ev.target.closest(".hold,.grip")) ev.preventDefault(); });
document.addEventListener("keydown", ev => { const b = ev.target.closest?.("[data-hold]"); if (b && !ev.repeat && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); press(b); } });
document.addEventListener("keyup", ev => { if (ev.key === "Enter" || ev.key === " ") letGo(true); });

/* arrastar prémios */
// Serve para qualquer lista .sortable: cada linha tem data-id e a lista tem data-path.
const idsOf = box => [...box.children].map(x => x.dataset.id);
const reorder = (path, ids) => save(Object.fromEntries(ids.map((id, k) => [`${path}/${id}/order`, k + 1])));
document.addEventListener("keydown", async ev => {
  const g = ev.target.closest?.(".grip"), by = { ArrowUp: -1, ArrowDown: 1 }[ev.key];
  if (!g || !by) return;
  ev.preventDefault();
  const row = g.closest("[data-id]"), box = row.parentElement, ids = idsOf(box), id = row.dataset.id, i = ids.indexOf(id), j = i + by;
  if (j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  await reorder(box.dataset.path, ids);
  document.querySelector(`#${box.id} [data-id="${id}"] .grip`)?.focus();
});
document.addEventListener("pointerdown", ev => {
  const g = ev.target.closest(".grip");
  if (!g || ev.button || S.drag) return;
  ev.preventDefault();
  const row = g.closest("[data-id]"), box = row.parentElement, rows = [...box.children], from = rows.indexOf(row), h = row.offsetHeight;
  const win = box.closest(".win"), pane = win || document.scrollingElement, end0 = rows[rows.length - 1], q = win?.getBoundingClientRect();
  const top = win ? q.top + 90 : 130, bottom = win ? q.bottom - 60 : innerHeight - 130;
  const mid = rows.map(x => x.offsetTop + x.offsetHeight / 2), y0 = ev.clientY + pane.scrollTop;
  const lo = rows[0].offsetTop - row.offsetTop, hi = end0.offsetTop + end0.offsetHeight - h - row.offsetTop;
  let to = from, y = ev.clientY, on = true;
  S.drag = true; row.classList.add("held"); box.classList.add("sorting"); g.setPointerCapture(ev.pointerId);
  const place = () => {
    const dy = Math.max(lo, Math.min(y + pane.scrollTop - y0, hi)), at = mid[from] + dy;
    to = from;
    while (to < rows.length - 1 && at > mid[to + 1] - h / 2) to++;
    while (to > 0 && at < mid[to - 1] + h / 2) to--;
    rows.forEach((x, k) => { x.style.transform = x === row ? `translateY(${dy}px)` : k > from && k <= to ? `translateY(${-h}px)` : k < from && k >= to ? `translateY(${h}px)` : ""; });
  };
  // perto do limite, a página (ou a janela) acompanha
  const roll = () => { if (!on) return; const v = y < top ? -7 : y > bottom ? 7 : 0; if (v) { pane.scrollTop += v; place(); } requestAnimationFrame(roll); };
  const move = m => { y = m.clientY; place(); };
  const end = m => {
    on = false; S.drag = false;
    g.removeEventListener("pointermove", move); g.removeEventListener("pointerup", end); g.removeEventListener("pointercancel", end);
    rows.forEach(x => { x.style.transform = ""; }); row.classList.remove("held"); box.classList.remove("sorting");
    if (m.type === "pointerup" && to !== from) { const ids = idsOf(box); ids.splice(to, 0, ids.splice(from, 1)[0]); reorder(box.dataset.path, ids); }
    render();
  };
  g.addEventListener("pointermove", move); g.addEventListener("pointerup", end); g.addEventListener("pointercancel", end);
  requestAnimationFrame(roll);
});
document.addEventListener("submit", ev => run(ev.target, ev));
document.addEventListener("change", ev => { if (ev.target.id === "wev") { keepWidget({ e: ev.target.value, ids: [] }); render(); } });

/* ---------- arranque ---------- */
document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); }); // pode haver widgets novos no ecrã
let known = null, mineKey = null, mineStop = null, votesStop = null;
function sync() {
  const now = current(), key = now ? `votes/${now.e.id}/${now.c.id}/${be.uid}` : null;
  if (key !== mineKey) { mineStop?.(); mineStop = null; mineKey = key; S.mine = null; if (key) mineStop = be.watch(key, v => { S.mine = v; render(); }, () => {}); }
  if (isAdmin() && !votesStop) votesStop = be.watch("votes", v => { S.votes = v || {}; render(); }, () => {});
}
function onEvents(v) {
  S.events = v || {}; S.ready = true;
  const all = events().flatMap(e => list(e.cats).filter(won).map(c => ({ key: e.id + c.id, c })));
  const fresh = known && all.find(x => !known.has(x.key));
  known = new Set(all.map(x => x.key));
  if (S.admin !== undefined) sync();
  if (current() && $("layer").querySelector(".rev")) close(); // o admin avançou para o prémio seguinte
  render();
  if (fresh) reveal(fresh.c);
}
function onAdmin(v) {
  // O primeiro telemóvel a abrir a app fica administrador. As regras da base de dados só aceitam o primeiro.
  // No Android e no computador, abrir só o link não conta: é por aí que se descarrega a app.
  if (v === null && !demo && (native || IOS)) { be.update({ admin: be.uid }).catch(() => {}); return; }
  S.admin = v; if (S.ready) sync(); render();
}
(async () => {
  S.w = local.get("trofeus-widget") || {};
  const slow = setTimeout(() => { if (!S.ready) $("main").innerHTML = `<p class="wrap">Está a demorar. Vê se tens internet e volta a abrir.</p>`; }, 10000);
  try {
    const cfg = window.TROFEUS_CONFIG || await (await fetch("config.json", { cache: "no-store" })).json();
    demo = !cfg.apiKey; S.cfg = cfg;
    if (IOS && !demo) fetch("iphone-widget.js").then(x => x.text()).then(x => { S.ios = x; }).catch(() => {});
    if (wantedWidget) { S.tab = "widget"; S.key = wantedWidget; }
    be = demo ? demoBackend(window.DEMO_SEED || (() => ({ admin: "p1" }))) : await firebaseBackend(cfg);
    const fail = e => { console.error(e); if (!S.ready) $("main").innerHTML = `<p class="wrap">Sem acesso aos dados. Confirma as regras da base de dados no Firebase.</p>`; };
    be.watch("admin", onAdmin, fail);
    be.watch("events", onEvents, fail);
  } catch (e) {
    clearTimeout(slow); console.error(e);
    $("main").innerHTML = `<p class="wrap">Não foi possível ligar ao Firebase. Confirma o config.json e se o acesso anónimo está ligado.</p>`;
  }
})();
