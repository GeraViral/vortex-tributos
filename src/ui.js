// Peças de interface reutilizadas pelas telas.
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const semAcento = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
// Busca por começo de palavra ("educa" acha "educação", não "redução"); número casa em qualquer posição.
export function bate(textoSemAcento, consulta) {
  const termos = semAcento(consulta).replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  return termos.every((t) => (/^\d+$/.test(t) ? textoSemAcento.includes(t) : new RegExp("(^|[^a-z0-9])" + t).test(textoSemAcento)));
}
export const hoje = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
export const dataBR = (iso) => String(iso || "").slice(0, 10).split("-").reverse().join("/");
export const calmo = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export const icone = {
  calc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/></svg>',
  tabela: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9.5h18M3 14.5h18M9 4v16"/></svg>',
  busca: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>',
  livro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/></svg>',
  sol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  lua: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  alerta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.2h.01"/></svg>',
  copiar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></svg>',
  baixar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 19.5h14"/></svg>',
  subir: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V5m0 0-4 4m4-4 4 4M5 19.5h14"/></svg>',
  seta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m0 0-5-5m5 5-5 5"/></svg>',
  relogio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>',
};

// ---------- avisos rápidos ----------
export function toast(msg, tipo = "ok") {
  const t = $("#toast");
  t.innerHTML = `<span class="toast-ic">${tipo === "erro" ? icone.alerta : icone.check}</span><span>${esc(msg)}</span>`;
  t.className = `toast on ${tipo}`;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (t.className = "toast"), tipo === "erro" ? 7000 : 2600);
}

export function baixar(nome, conteudo, tipo) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------- máscaras ----------
export const mascaraNCM = (v) => { const d = String(v).replace(/\D/g, "").slice(0, 8); return [d.slice(0, 4), d.slice(4, 6), d.slice(6, 8)].filter(Boolean).join("."); };
export const mascaraNBS = (v) => { const d = String(v).replace(/\D/g, "").slice(0, 9); return [d.slice(0, 1), d.slice(1, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join("."); };
export function mascaraMoeda(v) {
  const d = String(v).replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  if (!d) return "";
  const cent = d.padStart(3, "0");
  return `${Number(cent.slice(0, -2)).toLocaleString("pt-BR")},${cent.slice(-2)}`;
}

// ---------- número que conta até o valor ----------
export function contar(el, ate, formatar, ms = 650) {
  if (calmo() || !Number.isFinite(ate)) { el.textContent = formatar(ate); return; }
  const ini = performance.now();
  const passo = (agora) => {
    const p = Math.min(1, (agora - ini) / ms);
    el.textContent = formatar(ate * (1 - Math.pow(1 - p, 4)));
    if (p < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

// ---------- campo com busca (combobox acessível) ----------
// opcoes: [{ valor, titulo, sub, selo, busca }]
export function criarCombo(raiz, { placeholder = "", vazio = "Nada encontrado", aoEscolher = () => {}, limite = 60, id } = {}) {
  raiz.classList.add("combo");
  const idLista = `${id || raiz.id}-lista`;
  raiz.innerHTML = `
    <span class="combo-ic">${icone.busca}</span>
    <input type="text" role="combobox" autocorrect="off" autocapitalize="off" aria-expanded="false" aria-autocomplete="list" aria-controls="${idLista}" autocomplete="off" spellcheck="false" placeholder="${esc(placeholder)}" ${id ? `id="${id}"` : ""} />
    <button type="button" class="combo-limpar" aria-label="Limpar" hidden>${icone.x}</button>
    <ul class="combo-lista" role="listbox" id="${idLista}" hidden></ul>`;
  const input = $("input", raiz), lista = $("ul", raiz), limpar = $(".combo-limpar", raiz);
  let opcoes = [], visiveis = [], ativo = -1, escolhida = null;

  const rotulo = (o) => (o ? (o.rotulo || o.titulo) : "");
  function abrir() { lista.hidden = false; input.setAttribute("aria-expanded", "true"); }
  function fechar() { lista.hidden = true; input.setAttribute("aria-expanded", "false"); ativo = -1; }
  function desenhar() {
    const q = semAcento(input.value.trim());
    const filtrar = q && (!escolhida || rotulo(escolhida) !== input.value);
    const achadas = filtrar ? opcoes.filter((o) => bate(o._b, q)) : opcoes;
    visiveis = achadas.slice(0, limite);
    ativo = visiveis.length ? Math.max(0, visiveis.indexOf(escolhida)) : -1;
    lista.innerHTML = visiveis.length
      ? visiveis.map((o, i) => `<li role="option" id="${idLista}-${i}" data-i="${i}" aria-selected="${o === escolhida}" class="${i === ativo ? "ativo" : ""}">
          <span class="combo-txt"><b>${esc(o.titulo)}</b>${o.sub ? `<small>${esc(o.sub)}</small>` : ""}</span>${o.selo ? `<span class="selo-mini ${o.tom || ""}">${esc(o.selo)}</span>` : ""}</li>`).join("")
        + (achadas.length > limite ? `<li class="combo-mais" aria-hidden="true">+ ${achadas.length - limite} resultados. Digite mais pra refinar.</li>` : "")
      : `<li class="combo-vazio" aria-hidden="true">${esc(vazio)}</li>`;
    marcar(false);
  }
  function marcar(rolar = true) {
    $$("li[role=option]", lista).forEach((li, i) => li.classList.toggle("ativo", i === ativo));
    if (ativo >= 0) { input.setAttribute("aria-activedescendant", `${idLista}-${ativo}`); if (rolar) $(`#${CSS.escape(`${idLista}-${ativo}`)}`, lista)?.scrollIntoView({ block: "nearest" }); }
    else input.removeAttribute("aria-activedescendant");
  }
  function escolher(o, avisar = true) {
    escolhida = o || null;
    input.value = rotulo(escolhida);
    limpar.hidden = !escolhida;
    raiz.classList.toggle("tem-valor", !!escolhida);
    fechar();
    if (avisar) aoEscolher(escolhida);
  }

  input.addEventListener("focus", () => { input.select(); desenhar(); abrir(); });
  input.addEventListener("input", () => { if (escolhida && input.value !== rotulo(escolhida)) { escolhida = null; limpar.hidden = true; raiz.classList.remove("tem-valor"); aoEscolher(null); } desenhar(); abrir(); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (lista.hidden) { desenhar(); abrir(); return; }
      if (!visiveis.length) return;
      ativo = (ativo + (e.key === "ArrowDown" ? 1 : -1) + visiveis.length) % visiveis.length;
      marcar();
    } else if (e.key === "Enter") {
      if (!lista.hidden && ativo >= 0) { e.preventDefault(); escolher(visiveis[ativo]); }
    } else if (e.key === "Escape") {
      if (!lista.hidden) { e.stopPropagation(); fechar(); input.value = rotulo(escolhida); }
    }
  });
  input.addEventListener("blur", () => setTimeout(() => { if (!raiz.contains(document.activeElement)) { fechar(); input.value = rotulo(escolhida); } }, 120));
  lista.addEventListener("mousedown", (e) => e.preventDefault());
  lista.addEventListener("click", (e) => { const li = e.target.closest("li[data-i]"); if (li) escolher(visiveis[+li.dataset.i]); });
  limpar.addEventListener("click", () => { escolher(null); input.focus(); });

  return {
    input,
    definirOpcoes(novas) { opcoes = novas.map((o) => ({ ...o, _b: semAcento(`${o.titulo} ${o.sub || ""} ${o.selo || ""} ${o.busca || ""}`) })); if (escolhida) escolher(opcoes.find((o) => String(o.valor) === String(escolhida.valor)) || null, false); },
    get valor() { return escolhida?.valor ?? ""; },
    get opcao() { return escolhida; },
    definir(valor, avisar = false) { escolher(opcoes.find((o) => String(o.valor) === String(valor)) || null, avisar); },
    carregando(sim) { raiz.classList.toggle("carregando", sim); input.disabled = sim; if (sim) input.placeholder = "Carregando…"; else input.placeholder = placeholder; },
  };
}

// Roda a troca na hora. (A View Transitions API foi testada e tirada: em aba com desenho
// atrasado a transição ficava presa com a tela antiga por cima.)
export function transicao(fn) { fn(); }
