const Q_FROM = "en", Q_TO = "pt";  
const A_FROM = "pt", A_TO = "en";  
const DEFAULT_GLOSSARY = { "lobo guara": "maned wolf" }; 
const IGNORE = /^(menu|dive in|daily dive|unlimited|puffer party|archive|themed packs|my krillion|friends|settings|faq|merch|descending)/i;

const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
const store = {
  get: (k) => new Promise((r) => chrome.storage.local.get(k, (v) => r(v[k]))),
  set: (k, v) => chrome.storage.local.set({ [k]: v }),
};
const tr = (text, from, to) =>
  new Promise((res) =>
    chrome.runtime.sendMessage({ type: "translate", text, from, to }, (r) => res(r || { ok: false }))
  );

let custom = {};                     // glossário pessoal (salvo no navegador)
let qSel = null;                     // seletor da pergunta (marcado por você)
store.get("glossary").then((g) => { if (g) custom = g; });
store.get("qsel").then((s) => { qSel = s || null; refreshQuestion(true); });
const glossaryGet = (k) => custom[k] || DEFAULT_GLOSSARY[k];

const host = document.createElement("div");
host.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483647";
const root = host.attachShadow({ mode: "open" });
root.innerHTML = `
<style>
  *{box-sizing:border-box;font:13px/1.4 system-ui,sans-serif}
  #q{position:fixed;top:10px;left:50%;transform:translateX(-50%);max-width:min(640px,90vw);
     pointer-events:auto;background:#0b1730ee;color:#e6f0ff;border:1px solid #2a4a7a;
     border-radius:999px;padding:6px 8px 6px 16px;display:flex;gap:6px;align-items:center;
     box-shadow:0 4px 20px #0007}
  #qt{font-size:14px}
  #q button{background:transparent;border:0;cursor:pointer;opacity:.6;font-size:14px;padding:2px 4px}
  #q button:hover{opacity:1}
  #hl{position:fixed;border:2px solid #58a6ff;background:#58a6ff22;pointer-events:none}
  #pop{position:fixed;display:flex;flex-wrap:wrap;gap:6px;max-width:440px;pointer-events:auto}
  .chip{background:#0b1730;color:#e6f0ff;border:1px solid #2a4a7a;border-radius:999px;
        padding:3px 11px;cursor:pointer}
  .chip:hover{border-color:#58a6ff}
  .chip.on{background:#1f6feb;border-color:#58a6ff}
  .chip.sm{opacity:.75}
  .note{color:#7ee787;padding:3px 6px}
</style>
<div id="q" hidden><span id="qt"></span>
  <button id="pick" title="Marcar a pergunta (Shift+clique: voltar ao automático)">📌</button>
  <button id="again" title="Retraduzir">⟳</button></div>
<div id="hl" hidden></div>
<div id="pop" hidden></div>`;
document.documentElement.appendChild(host);
const $ = (id) => root.getElementById(id);

// pergunta do dia
const visible = (el) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight;
};

function cssPath(el) {
  const parts = [];
  while (el && el !== document.body) {
    if (el.id) { parts.unshift("#" + CSS.escape(el.id)); break; }
    let p = el.tagName.toLowerCase();
    p += [...el.classList].filter((c) => !/\d{3,}/.test(c)).slice(0, 2).map((c) => "." + CSS.escape(c)).join("");
    const sibs = [...el.parentNode.children].filter((s) => s.tagName === el.tagName);
    if (sibs.length > 1) p += `:nth-of-type(${sibs.indexOf(el) + 1})`;
    parts.unshift(p);
    el = el.parentElement;
  }
  return parts.join(" > ");
}

function findQuestion() {
  if (qSel) {
    try {
      const el = document.querySelector(qSel);
      if (el && el.innerText.trim()) return el;
    } catch {}
  }
  const input = document.querySelector("input[type=text],input:not([type]),textarea");
  const ir = input && input.getBoundingClientRect();
  let best = null, bestScore = -1e9;
  for (const el of document.body.querySelectorAll("h1,h2,h3,h4,p,div,span,label")) {
    if (el.closest("nav,footer,button,a,[role=dialog],[role=menu]")) continue;
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(" ").trim();
    if (own.split(/\s+/).length < 2 || own.length > 200 || IGNORE.test(own) || !visible(el)) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    const dist = ir ? Math.abs(ir.top - el.getBoundingClientRect().bottom) : 0;
    const score = fs - dist / 150;
    if (score > bestScore) { bestScore = score; best = el; }
  }
  return best;
}

let lastQ = "";
async function refreshQuestion(force) {
  const el = findQuestion();
  if (!el) { $("q").hidden = true; lastQ = ""; return; }
  const text = el.innerText.trim().replace(/\s+/g, " ");
  if (!force && text === lastQ) return;
  lastQ = text;
  $("q").hidden = false;
  $("qt").textContent = "…";
  const r = await tr(text, Q_FROM, Q_TO);
  if (text !== lastQ) return;
  $("qt").textContent = r.ok ? r.text : "Falha ao traduzir";
  $("qt").title = text;
}

let timer;
new MutationObserver(() => {
  clearTimeout(timer);
  timer = setTimeout(() => refreshQuestion(false), 400);
}).observe(document.body, { childList: true, subtree: true, characterData: true });
$("again").onclick = () => refreshQuestion(true);

// Marcar a pergunta com um clique
let picking = false;
const stopPicking = () => { picking = false; document.body.style.cursor = ""; $("hl").hidden = true; };
$("pick").onclick = (e) => {
  if (e.shiftKey) { qSel = null; store.set("qsel", null); return refreshQuestion(true); }
  picking = true;
  document.body.style.cursor = "crosshair";
  $("qt").textContent = "Clique no texto da pergunta… (Esc cancela)";
};
document.addEventListener("mousemove", (e) => {
  if (!picking || e.target === host) return;
  const r = e.target.getBoundingClientRect();
  Object.assign($("hl").style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
  $("hl").hidden = false;
}, true);
document.addEventListener("click", (e) => {
  if (!picking || e.target === host) return;
  e.preventDefault(); e.stopPropagation();
  qSel = cssPath(e.target);
  store.set("qsel", qSel);
  stopPicking();
  refreshQuestion(true);
}, true);


const isField = (el) =>
  el instanceof HTMLTextAreaElement ||
  (el instanceof HTMLInputElement && ["text", "search", ""].includes(el.type));

function setValue(el, text) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value").set.call(el, text);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

let active = null;   
let cur = null;      

function place() {
  if (!active) return;
  const r = active.getBoundingClientRect();
  Object.assign($("pop").style, {
    left: r.left + "px",
    top: "auto",
    bottom: innerHeight - r.top + 8 + "px",
  });
}
const hidePop = () => { $("pop").hidden = true; };

function chip(label, cls, onAct) {
  const b = document.createElement("button");
  b.className = "chip " + cls;
  b.textContent = label;
  b.onmousedown = (e) => { e.preventDefault(); onAct(); };  // mantém o foco no campo
  return b;
}

function renderPop(note) {
  const pop = $("pop");
  pop.innerHTML = "";
  if (!active) return hidePop();
  if (!cur) {
    pop.append(chip("🌐 Traduzir · Alt+T", "", () => translateField(active)));
  } else {
    const seen = new Set();
    const add = (label, val, extra) => {
      if (!val || seen.has(val.toLowerCase())) return;
      seen.add(val.toLowerCase());
      const on = active.value.trim() === val;
      pop.append(chip(extra ? `${extra}: ${label}` : label, on ? "on" : "", () => {
        setValue(active, val);
        active.focus();
        renderPop();
      }));
    };
    add(cur.orig, cur.orig, "original");
    add(cur.main, cur.main);
    cur.alts.forEach((a) => add(a, a));
    const now = active.value.trim();
    if (now && norm(now) !== norm(cur.orig)) {
      pop.append(chip("💾 lembrar", "sm", () => {
        custom[norm(cur.orig)] = now;
        store.set("glossary", custom);
        renderPop("salvo!");
      }));
    }
  }
  if (note) { const n = document.createElement("span"); n.className = "note"; n.textContent = note; pop.append(n); }
  pop.hidden = false;
  place();
}

async function translateField(el) {
  const val = el.value.trim();
  if (!val) return;
  // 2ª vez: volta ao original
  if (cur && val === cur.main) { setValue(el, cur.orig); return renderPop(); }
  const key = norm(val);
  const g = glossaryGet(key);
  let main, alts = [];
  if (g) main = g;
  else {
    renderPop("traduzindo…");
    const r = await tr(val, A_FROM, A_TO);
    if (!r.ok) { cur = null; return renderPop("falha ao traduzir"); }
    main = r.text.trim(); alts = r.alts || [];
  }
  cur = { orig: val, main, alts };
  setValue(el, main);
  renderPop(g ? "do glossário" : "");
}

document.addEventListener("focusin", (e) => {
  if (!isField(e.target)) return;
  active = e.target; cur = null; renderPop();
});
document.addEventListener("focusout", (e) => {
  if (e.target === active) { active = null; cur = null; setTimeout(() => { if (!active) hidePop(); }, 150); }
});
document.addEventListener("input", (e) => {
  if (!e.isTrusted || e.target !== active) return;   // só quando VOCÊ digita
  cur = null; renderPop();
}, true);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { stopPicking(); hidePop(); return; }
  if (e.key === "Enter") { hidePop(); return; }       // Enter passa direto para o site
  if (e.altKey && e.code === "KeyT" && isField(e.target)) {
    e.preventDefault();
    active = e.target;
    translateField(e.target);
  }
}, true);
addEventListener("scroll", place, true);
addEventListener("resize", place);
