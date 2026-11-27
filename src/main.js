// Casca do site: marca, tema, abas, situação da calculadora.
import { config } from "./config.js";
import { api, conexao } from "./api.js";
import { classes } from "./classes.js";
import { $, $$, esc, icone, hoje, dataBR, transicao } from "./ui.js";
import { iniciarSimular } from "./simular.js";
import { iniciarPlanilha, atualizarContextoPlanilha } from "./planilha.js";
import { iniciarConsultar, abrirConsulta } from "./consultar.js";

// ---------- marca e ícones ----------
document.documentElement.style.setProperty("--cor", config.cor);
$("#marca").innerHTML = config.logo
  ? `<img src="${esc(config.logo)}" alt="" /><span>${esc(config.empresa)}</span>`
  : `<span class="logo" aria-hidden="true">%</span><span>${esc(config.empresa)}</span>`;
$("#rodape").textContent = config.rodape;
$$("[data-ic]").forEach((el) => (el.innerHTML = icone[el.dataset.ic] || ""));

// ---------- tema ----------
const escuroAgora = () => (document.documentElement.dataset.tema || (matchMedia("(prefers-color-scheme: dark)").matches ? "escuro" : "claro")) === "escuro";
function pintarTema() { $("#tema").innerHTML = escuroAgora() ? icone.sol : icone.lua; }
$("#tema").onclick = () => {
  transicao(() => {
    const novo = escuroAgora() ? "claro" : "escuro";
    document.documentElement.dataset.tema = novo;
    try { localStorage.setItem("vt:tema", novo); } catch { /* sem espaço */ }
    pintarTema();
  });
};
pintarTema();

// ---------- abas ----------
const ABAS = ["simular", "planilha", "consultar", "sobre"];
function abrirAba(nome, empurrar = true) {
  if (!ABAS.includes(nome)) nome = "simular";
  transicao(() => {
    $$("#abas button").forEach((b) => { const on = b.dataset.aba === nome; b.classList.toggle("on", on); on ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"); });
    $$(".aba").forEach((s) => s.classList.toggle("on", s.id === `aba-${nome}`));
  });
  if (nome === "consultar") abrirConsulta();
  if (nome === "planilha") atualizarContextoPlanilha();
  if (empurrar) history.pushState({ aba: nome }, "", nome === "simular" ? location.pathname : `#${nome}`);
  window.scrollTo({ top: 0 });
}
$("#abas").addEventListener("click", (e) => { const b = e.target.closest("button[data-aba]"); if (b) abrirAba(b.dataset.aba); });
$("#marca").addEventListener("click", (e) => { e.preventDefault(); abrirAba("simular"); });
addEventListener("popstate", () => abrirAba(location.hash.slice(1), false));

// ---------- situação da calculadora ----------
let relogio = null;
async function conferir() {
  try {
    const v = await api.versao();
    const app = String(v.versaoApp || "").split("-")[0];
    $("#status-txt").textContent = `Receita ${app}`;
    $("#status").title = `Calculadora oficial ${v.versaoApp} · tabelas de ${dataBR(v.dataVersaoDb)}`;
    $("#versao-detalhe").textContent = `Em uso agora: calculadora ${v.versaoApp}, tabelas ${v.versaoDb} de ${dataBR(v.dataVersaoDb)}.`;
    if (classes.reserva) classes.carregar(hoje()).catch(() => {});
  } catch { /* o estado já mudou em api.js */ }
}

conexao.ouvir((estado) => {
  const s = $("#status"), faixa = $("#faixa");
  s.dataset.estado = estado;
  clearInterval(relogio);
  if (estado === "ok" || estado === "conectando") { faixa.hidden = true; return; }
  $("#status-txt").textContent = estado === "bloqueado" ? "Em pausa" : "Fora do ar";
  let falta = 120;
  const texto = estado === "bloqueado"
    ? "A calculadora da Receita pausou este endereço por excesso de chamadas. Costuma voltar em alguns minutos."
    : "A calculadora da Receita não está respondendo.";
  const pintar = () => { faixa.innerHTML = `<span class="faixa-ic">${icone.alerta}</span><span>${texto} Nova tentativa em <b>${Math.floor(falta / 60)}:${String(falta % 60).padStart(2, "0")}</b>.</span><button type="button" class="link" id="tentar-agora">Tentar agora</button>`; $("#tentar-agora").onclick = () => { falta = 120; conferir(); }; };
  faixa.hidden = false;
  pintar();
  relogio = setInterval(() => { falta -= 1; if (falta <= 0) { falta = 120; conferir(); } pintar(); }, 1000);
});
$("#status").onclick = conferir;

// ---------- etapas da transição: marca onde estamos ----------
const anoAgora = Number(hoje().slice(0, 4));
$$("#etapas li").forEach((li) => {
  if (anoAgora > Number(li.dataset.ate)) li.classList.add("passou");
  else if (anoAgora >= Number(li.dataset.de)) li.classList.add("agora");
});

// ---------- dicas (?) no toque ----------
document.addEventListener("click", (e) => { $$(".dica.aberta").forEach((d) => d !== e.target && d.classList.remove("aberta")); if (e.target.classList?.contains("dica")) e.target.classList.toggle("aberta"); });

// ---------- início ----------
iniciarPlanilha();
iniciarConsultar();
conferir();
iniciarSimular().then(() => { const h = location.hash.slice(1); if (ABAS.includes(h)) abrirAba(h, false); });
