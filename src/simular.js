// Tela "Simular": formulário, resultado, histórico e link compartilhável.
import { config } from "./config.js";
import { api, conexao } from "./api.js";
import { classes, selo, tom } from "./classes.js";
import { exemplo } from "./dados/exemplo.js";
import { montarOperacao, lerResposta, exigeAliquotas, brl, pct, paraNumero } from "./core.js";
import { $, $$, esc, toast, baixar, icone, hoje, dataBR, criarCombo, contar, mascaraNCM, mascaraNBS, mascaraMoeda, calmo } from "./ui.js";

const form = $("#form-simular");
const f = (n) => form.elements[n];
const HIST = "vt:hist", FORM = "vt:form";
let ultimo = null; // { operacao, item, ctx, simulado }
let comboClasse, comboMunicipio;

const natureza = () => form.querySelector("input[name=natureza]:checked").value;
const ehProduto = () => natureza() === "produto";
const codigoLimpo = () => f("codigo").value.replace(/\D/g, "");

// ---------- contexto compartilhado com a planilha ----------
export function contexto() {
  return {
    data: f("data").value,
    uf: f("uf").value,
    municipio: String(comboMunicipio?.valor || ""),
    nomeMunicipio: comboMunicipio?.opcao?.titulo || "",
    aliquotas: { cbs: f("cbs").value, ibsEstadual: f("ibsEstadual").value, ibsMunicipal: f("ibsMunicipal").value },
  };
}

export function usarClasse(codigo) {
  comboClasse.definir(codigo, true);
  $("#campo-classe").scrollIntoView({ behavior: calmo() ? "auto" : "smooth", block: "center" });
}

// As tabelas da Receita trazem marcação no texto (ex.: cm<sup>2</sup>).
const limparTexto = (t) => String(t || "").replace(/<sup>2<\/sup>/gi, "²").replace(/<sup>3<\/sup>/gi, "³").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

// ---------- campos ----------
function aplicarNatureza() {
  const prod = ehProduto();
  $("#rotulo-codigo").textContent = prod ? "Código NCM" : "Código NBS";
  f("codigo").placeholder = prod ? "0000.00.00" : "0.0000.00.00";
  $("#campo-codigo .dica").dataset.dica = prod
    ? "Os 8 dígitos que identificam o produto. Estão na nota de compra ou no cadastro do produto."
    : "Os 9 dígitos da Nomenclatura Brasileira de Serviços. O seu contador sabe qual é o do seu serviço.";
  descreverCodigo();
}

let pedidoCodigo = 0;
async function descreverCodigo() {
  const cod = codigoLimpo(), prod = ehProduto(), tam = prod ? 8 : 9;
  const desc = $("#desc-codigo"), est = $("#estado-codigo"), campo = $("#campo-codigo");
  campo.classList.remove("invalido", "valido");
  est.innerHTML = "";
  if (cod.length < tam) { desc.textContent = prod ? "Está na nota de compra ou no cadastro do produto." : "Peça ao contador o NBS do seu serviço."; return; }
  const meu = ++pedidoCodigo;
  est.innerHTML = '<span class="gira"></span>';
  try {
    const r = prod ? await api.ncm(cod, f("data").value) : await api.nbs(cod, f("data").value);
    if (meu !== pedidoCodigo) return;
    const nome = limparTexto(r.descricao || r.subitem || r.item || r.subposicao || r.posicao || r.capitulo) || "Código encontrado";
    desc.textContent = nome;
    est.innerHTML = `<span class="ok-ic">${icone.check}</span>`;
    campo.classList.add("valido");
    campo.dataset.nome = nome;
  } catch (e) {
    if (meu !== pedidoCodigo) return;
    est.innerHTML = "";
    if (e.status === 404) { campo.dataset.erro = "Não achei esse código nas tabelas da Receita. Confira os dígitos."; campo.classList.add("invalido"); }
    else desc.textContent = "Não consegui conferir o código agora. Você pode calcular mesmo assim.";
  }
}

function descreverClasse() {
  const c = classes.porCodigo(comboClasse.valor);
  $("#desc-classe").innerHTML = c ? `<span class="selo-mini ${tom(c)}">${esc(selo(c))}</span> ${esc(c.descricao)}` : "";
  $$("#atalhos-classe button").forEach((b) => b.classList.toggle("on", b.dataset.classe === comboClasse.valor));
}

function preencherClasses() {
  comboClasse.definirOpcoes(classes.lista.map((c) => ({
    valor: c.codigo, titulo: `${c.codigo}`, rotulo: `${c.codigo} · ${c.descricao}`, sub: c.descricao, selo: selo(c), tom: tom(c), busca: c.descricaoTratamentoTributario,
  })));
  comboClasse.carregando(false);
  $("#atalhos-classe").innerHTML = config.classificacoesFavoritas.map((cod) => {
    const c = classes.porCodigo(cod);
    return c ? `<button type="button" data-classe="${cod}" title="${esc(c.descricao)}"><b>${cod}</b>${esc(selo(c))}</button>` : "";
  }).join("");
  descreverClasse();
}

async function carregarMunicipios(uf, selecionar) {
  comboMunicipio.carregando(true);
  try {
    const lista = await api.municipios(uf);
    comboMunicipio.definirOpcoes(lista.map((m) => ({ valor: m.codigo, titulo: m.nome })));
    comboMunicipio.carregando(false);
    comboMunicipio.definir(selecionar && lista.some((m) => String(m.codigo) === String(selecionar)) ? selecionar : "");
  } catch {
    comboMunicipio.carregando(false);
    toast("Não carreguei os municípios. Tente trocar o estado de novo.", "erro");
  }
  atualizarAliquotas();
}

async function atualizarAliquotas() {
  const data = f("data").value;
  const precisa = !!data && exigeAliquotas(data);
  $("#aliquotas").hidden = !precisa;
  $$("#chips-data button").forEach((b) => b.classList.toggle("on", b.dataset.data === "hoje" ? data === hoje() : data.startsWith(b.dataset.data)));
  if (!precisa || !comboMunicipio.valor) return;
  if (f("cbs").value && f("ibsEstadual").value && f("ibsMunicipal").value) return;
  try {
    const codigoUf = api.ufs().find((u) => u.sigla === f("uf").value)?.codigo;
    const a = await api.aliquotas(codigoUf, comboMunicipio.valor, hoje());
    const br = (v) => String(v ?? "").replace(".", ",");
    f("cbs").value ||= br(a.cbs); f("ibsEstadual").value ||= br(a.ibsEstadual); f("ibsMunicipal").value ||= br(a.ibsMunicipal);
  } catch { /* a pessoa digita */ }
}

// ---------- guardar e restaurar ----------
function lerForm() {
  return { natureza: natureza(), codigo: codigoLimpo(), classe: comboClasse.valor, valor: f("valor").value, data: f("data").value, uf: f("uf").value, municipio: String(comboMunicipio.valor || ""), cbs: f("cbs").value, ibsEstadual: f("ibsEstadual").value, ibsMunicipal: f("ibsMunicipal").value };
}
function salvarForm() { try { localStorage.setItem(FORM, JSON.stringify(lerForm())); } catch { /* sem espaço */ } }

async function aplicarForm(d, { manterData = true } = {}) {
  if (!d) return;
  if (d.natureza) form.querySelector(`input[name=natureza][value=${d.natureza === "servico" ? "servico" : "produto"}]`).checked = true;
  aplicarNatureza();
  if (d.codigo) f("codigo").value = (ehProduto() ? mascaraNCM : mascaraNBS)(d.codigo);
  if (d.valor) f("valor").value = /,/.test(d.valor) ? d.valor : mascaraMoeda(String(Math.round(paraNumero(d.valor) * 100)));
  if (manterData && /^\d{4}-\d{2}-\d{2}$/.test(d.data || "")) f("data").value = d.data;
  for (const k of ["cbs", "ibsEstadual", "ibsMunicipal"]) if (d[k]) f(k).value = d[k];
  if (d.uf && api.ufs().some((u) => u.sigla === d.uf)) f("uf").value = d.uf;
  await carregarMunicipios(f("uf").value, d.municipio || config.municipioPadrao);
  if (d.classe) comboClasse.definir(d.classe);
  descreverClasse();
  descreverCodigo();
}

function linkDaSimulacao() {
  const d = lerForm();
  const p = new URLSearchParams(Object.entries(d).filter(([, v]) => v));
  return `${location.origin}${location.pathname}#s=${encodeURIComponent(p.toString())}`;
}

// ---------- calcular ----------
function validar() {
  const erros = [];
  // a mensagem aparece no próprio campo (data-erro), não só no aviso lá embaixo
  const marca = (id, ruim, msg) => { const c = $(id); c.classList.toggle("invalido", ruim); c.dataset.erro = msg; };
  const tam = ehProduto() ? 8 : 9;
  const c1 = codigoLimpo().length !== tam; marca("#campo-codigo", c1, ehProduto() ? "Digite os 8 dígitos do NCM" : "Digite os 9 dígitos do NBS");
  if (c1) erros.push(ehProduto() ? "o NCM (8 dígitos)" : "o NBS (9 dígitos)");
  const c2 = !comboClasse.valor; marca("#campo-classe", c2, "Escolha uma classificação na lista");
  if (c2) erros.push("a classificação tributária");
  const c3 = !(paraNumero(f("valor").value) > 0); marca("#campo-valor", c3, "Digite o valor da venda");
  if (c3) erros.push("o valor da venda");
  const c4 = !comboMunicipio.valor; marca("#campo-municipio", c4, "Escolha a cidade na lista");
  if (c4) erros.push("o município");
  return erros;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const aviso = $("#erro-form");
  const faltando = validar();
  if (faltando.length) {
    aviso.hidden = false;
    aviso.textContent = `Falta preencher ${faltando.join(", ").replace(/, ([^,]*)$/, " e $1")}.`;
    // leva a pessoa até o primeiro campo que falta (no celular ele costuma estar fora da tela)
    const primeiro = form.querySelector(".campo.invalido");
    // rolagem direta, sem animação: no iPhone o teclado abrindo interrompia a rolagem suave
    primeiro?.scrollIntoView({ behavior: "auto", block: "center" });
    primeiro?.querySelector("input, select")?.focus({ preventScroll: true });
    return;
  }
  aviso.hidden = true;
  const ctx = contexto();
  let montada;
  try {
    montada = montarOperacao({ ...ctx, itens: [{ [ehProduto() ? "ncm" : "nbs"]: codigoLimpo(), cClassTrib: comboClasse.valor, valor: f("valor").value, quantidade: 1 }] });
    if (montada.invalidos.length) throw new Error(montada.invalidos[0].erros.join("; "));
  } catch (err) { aviso.hidden = false; aviso.textContent = err.message; return; }

  const botao = $("#botao-calcular");
  botao.disabled = true; botao.classList.add("ocupado");
  $("#resultado").classList.add("esperando");
  if (!ultimo) desenharEsqueleto();
  try {
    const { dados, simulado } = await api.calcular(montada.operacao);
    const item = lerResposta(dados, montada.mapa).itens[0];
    ultimo = { operacao: montada.operacao, item, ctx, simulado, form: lerForm(), nome: $("#campo-codigo").dataset.nome || "" };
    desenharResultado(ultimo);
    if (item && !item.erros.length) guardarHistorico(ultimo);
    salvarForm();
    if (matchMedia("(max-width: 900px)").matches) $("#resultado").scrollIntoView({ behavior: calmo() ? "auto" : "smooth", block: "start" });
  } catch (err) {
    desenharFalha(err);
  } finally {
    botao.disabled = false; botao.classList.remove("ocupado");
    $("#resultado").classList.remove("esperando");
  }
});

// ---------- resultado ----------
function desenharVazio() {
  const fora = ["bloqueado", "fora"].includes(conexao.estado);
  $("#resultado").innerHTML = `
    <div class="vazio">
      <div class="vazio-arte" aria-hidden="true"><span></span><span></span><span></span><i>%</i></div>
      <h3>O resultado aparece aqui</h3>
      <p>Preencha a venda e veja quanto vai de CBS e IBS, a alíquota de cada um e o preço final ao cliente.</p>
      <button class="botao fantasma" id="ver-exemplo" type="button">${fora ? "Ver um exemplo gravado" : "Preencher com um exemplo"}</button>
    </div>`;
  $("#ver-exemplo").onclick = async () => {
    await aplicarForm(exemplo.form);
    if (["bloqueado", "fora"].includes(conexao.estado)) {
      const item = lerResposta(exemplo.resposta).itens[0];
      desenharResultado({ item, ctx: { ...contexto(), data: exemplo.form.data, nomeMunicipio: exemplo.form.nomeMunicipio, uf: exemplo.form.uf }, exemploGravado: true, nome: "Notebook (exemplo)" });
    } else form.requestSubmit();
  };
}

function desenharEsqueleto() {
  $("#resultado").innerHTML = `<div class="esqueleto"><div class="e1"></div><div class="e2"></div><div class="e3"></div><div class="e3"></div><div class="e3"></div></div>`;
}

function desenharFalha(err) {
  const bloqueio = err.status === 429;
  $("#resultado").innerHTML = `
    <div class="falha">
      <span class="falha-ic">${icone.alerta}</span>
      <h3>${bloqueio ? "A calculadora pediu uma pausa" : "Não deu pra calcular agora"}</h3>
      <p>${esc(err.message)}</p>
      <button class="botao" type="button" id="tentar">Tentar de novo</button>
    </div>`;
  $("#tentar").onclick = () => form.requestSubmit();
}

const TRIBUTOS = [
  { k: "cbs", nome: "CBS", cor: "t-cbs", ali: "cbs", cheia: "cbsCheia", explica: () => "federal · substitui PIS e Cofins" },
  { k: "ibsUF", nome: "IBS estadual", cor: "t-ibs", ali: "ibsUF", cheia: "ibsUFCheia", explica: (c) => `${c.uf} · substitui o ICMS` },
  { k: "ibsMun", nome: "IBS municipal", cor: "t-mun", ali: "ibsMun", cheia: "ibsMunCheia", explica: (c) => `${c.nomeMunicipio} · substitui o ISS` },
  { k: "is", nome: "Imposto Seletivo", cor: "t-is", explica: () => "produtos nocivos à saúde ou ao meio ambiente" },
];

function desenharResultado(r) {
  const { item: it, ctx } = r;
  const alvo = $("#resultado");
  if (!it || it.erros.length || !["CALCULADO", "CALCULO_SIMULADO"].includes(it.estado)) {
    const naoVinculada = (it?.erros || []).some((x) => /n[aã]o vinculad/i.test(x));
    alvo.innerHTML = `
      <div class="falha">
        <span class="falha-ic">${icone.alerta}</span>
        <h3>A Receita não aceitou essa combinação</h3>
        <ul>${(it?.erros.length ? it.erros : [it?.estado || "Sem resposta"]).map((x) => `<li>${esc(x.replace(/^[A-Z]+-\d+:\s*/, ""))}</li>`).join("")}</ul>
        <p>${naoVinculada ? "Essa classificação não vale pra esse código. Veja as classificações e escolha outra." : "Confira o código e a classificação."}</p>
        <button class="botao" type="button" id="ir-classes">Ver classificações</button>
      </div>`;
    $("#ir-classes").onclick = () => $('#abas button[data-aba="consultar"]').click();
    return;
  }
  const a = it.aliquota;
  const c = classes.porCodigo(it.cClassTrib);
  const linhas = TRIBUTOS.filter((t) => t.k !== "is" || it.is > 0);
  const maior = Math.max(...linhas.map((t) => it[t.k]), 0.01);
  const partePreco = it.precoFinal > 0 ? (it.total / it.precoFinal) * 100 : 0;

  alvo.innerHTML = `
    ${r.exemploGravado ? `<p class="fita aviso">${icone.relogio}<span>Exemplo gravado em ${dataBR(exemplo.gravadoEm)}. A calculadora está fora do ar, então isto não é um cálculo novo.</span></p>` : ""}
    <header class="res-topo">
      <div>
        <span class="rotulo-mini">Imposto da venda</span>
        <strong class="res-total" id="res-total">${brl(it.total)}</strong>
        <span class="res-carga"><b>${pct(it.cargaSobreValor)}</b> sobre ${brl(it.base)}</span>
      </div>
      <div class="res-selos">
        ${a.reducao ? `<span class="selo-mini bom">redução de ${a.reducao.toLocaleString("pt-BR")}%</span>` : ""}
        ${r.simulado || it.estado === "CALCULO_SIMULADO" ? `<span class="selo-mini aviso" title="Calculado com as alíquotas que você informou">simulado</span>` : `<span class="selo-mini neutro">oficial</span>`}
      </div>
    </header>

    <div class="res-barra" role="img" aria-label="O imposto é ${pct(Math.round(partePreco * 100) / 100)} do preço final">
      <span class="seg valor" style="--w:${100 - partePreco}%"></span>
      ${linhas.map((t) => `<span class="seg ${t.cor}" style="--w:${it.precoFinal ? (it[t.k] / it.precoFinal) * 100 : 0}%"></span>`).join("")}
    </div>
    <div class="res-legenda"><span><i class="valor"></i>Valor da venda</span><span><i class="t-cbs"></i>Imposto</span></div>

    <ul class="res-linhas">
      ${linhas.map((t) => `
        <li>
          <span class="bolinha ${t.cor}"></span>
          <div class="res-nome"><b>${t.nome}</b><small>${esc(t.explica(ctx))}</small><span class="mini-barra"><span class="${t.cor}" style="--w:${(it[t.k] / maior) * 100}%"></span></span></div>
          <div class="res-num"><b>${brl(it[t.k])}</b>${t.ali ? `<small>${a.reducao && a[t.cheia] !== a[t.ali] ? `<s>${pct(a[t.cheia])}</s> ` : ""}${pct(a[t.ali])}</small>` : ""}</div>
        </li>`).join("")}
    </ul>

    <div class="res-preco">
      <div><span class="rotulo-mini">Preço final ao cliente</span><small>valor + imposto (o tributo vai por fora)</small></div>
      <strong>${brl(it.precoFinal)}</strong>
    </div>

    <p class="res-contexto">${esc(r.nome ? `${r.nome} · ` : "")}${esc(ctx.nomeMunicipio)}/${esc(ctx.uf)} · ${dataBR(ctx.data)}${c ? ` · classificação ${c.codigo}` : ""}</p>

    <details class="memoria"><summary>Como a Receita chegou nesse valor</summary>
      ${Object.entries(it.memoria).map(([k, v]) => `<p><b>${esc({ cbs: "CBS", ibsUF: "IBS estadual", ibsMun: "IBS municipal" }[k] || k)}</b>${esc(v)}</p>`).join("") || "<p>A resposta não trouxe a memória de cálculo.</p>"}
      ${c ? `<p><b>Crédito na compra anterior</b>${esc(c.creditoOperacaoAntecedente || "-")}</p>` : ""}
    </details>

    ${r.exemploGravado ? "" : `
    <div class="res-acoes">
      <button class="botao fantasma" id="copiar-resumo" type="button">${icone.copiar}Copiar resumo</button>
      <button class="botao fantasma" id="copiar-link" type="button">${icone.link}Copiar link</button>
      <button class="botao fantasma" id="gerar-xml" type="button">${icone.baixar}XML da NF-e</button>
    </div>`}`;

  if (!r.semAnimar) contar($("#res-total"), it.total, brl);
  requestAnimationFrame(() => alvo.classList.add("pronto"));
  if (r.exemploGravado) return;

  $("#copiar-resumo").onclick = () => {
    const txt = [`Venda de ${brl(it.base)} em ${ctx.nomeMunicipio}/${ctx.uf} (${dataBR(ctx.data)}), classificação ${it.cClassTrib}`,
      ...linhas.map((t) => `${t.nome}: ${brl(it[t.k])}${t.ali ? ` (${pct(a[t.ali])})` : ""}`),
      `Total de imposto: ${brl(it.total)} (${pct(it.cargaSobreValor)})`, `Preço final: ${brl(it.precoFinal)}`, "Calculado pela calculadora oficial da Receita Federal."].join("\n");
    navigator.clipboard.writeText(txt).then(() => toast("Resumo copiado"));
  };
  $("#copiar-link").onclick = () => navigator.clipboard.writeText(linkDaSimulacao()).then(() => toast("Link da simulação copiado"));
  $("#gerar-xml").onclick = gerarXml;
}

async function gerarXml() {
  if (!ultimo?.operacao) { toast("Calcule de novo pra gerar o XML.", "erro"); return; }
  const b = $("#gerar-xml");
  b.disabled = true; b.classList.add("ocupado");
  try {
    const { dados } = await api.calcularParaXml(ultimo.operacao);
    const { dados: xml } = await api.gerarXml(dados, "nfe");
    baixar(`ibs-cbs-nfe-${ultimo.operacao.id}.xml`, xml, "application/xml");
    toast("XML do grupo IBS/CBS baixado");
  } catch (e) { toast(e.message, "erro"); }
  finally { b.disabled = false; b.classList.remove("ocupado"); }
}

// ---------- histórico ----------
function lerHistorico() { try { return JSON.parse(localStorage.getItem(HIST) || "[]"); } catch { return []; } }
function guardarHistorico(r) {
  const chave = JSON.stringify(r.form);
  const lista = [{ quando: Date.now(), form: r.form, item: r.item, ctx: r.ctx, simulado: r.simulado, nome: r.nome }, ...lerHistorico().filter((h) => JSON.stringify(h.form) !== chave)].slice(0, 6);
  try { localStorage.setItem(HIST, JSON.stringify(lista)); } catch { /* sem espaço */ }
  desenharHistorico();
}
function desenharHistorico() {
  const lista = lerHistorico(), alvo = $("#recentes");
  alvo.hidden = !lista.length;
  if (!lista.length) return;
  alvo.innerHTML = `
    <div class="recentes-topo"><h3>Simulações recentes</h3><button type="button" class="link" id="limpar-hist">Limpar</button></div>
    <ul>${lista.map((h, i) => `
      <li><button type="button" data-h="${i}">
        <span class="rec-nome"><b>${esc(h.nome || (h.form.natureza === "servico" ? `NBS ${h.form.codigo}` : `NCM ${h.form.codigo}`))}</b><small>${esc(h.ctx.nomeMunicipio)}/${esc(h.ctx.uf)} · ${dataBR(h.ctx.data)} · ${esc(h.form.classe)}</small></span>
        <span class="rec-num"><b>${brl(h.item.total)}</b><small>${pct(h.item.cargaSobreValor)}</small></span>
      </button></li>`).join("")}</ul>`;
  $("#limpar-hist").onclick = () => { localStorage.removeItem(HIST); desenharHistorico(); };
  $$("button[data-h]", alvo).forEach((b) => (b.onclick = async () => {
    const h = lista[+b.dataset.h];
    await aplicarForm(h.form);
    ultimo = null;
    desenharResultado({ item: h.item, ctx: h.ctx, simulado: h.simulado, nome: h.nome });
    ultimo = { item: h.item, ctx: h.ctx, form: h.form };
    $("#resultado").scrollIntoView({ behavior: calmo() ? "auto" : "smooth", block: "nearest" });
  }));
}

// ---------- início ----------
export async function iniciarSimular() {
  comboClasse = criarCombo($("#combo-classe"), { id: "classe", placeholder: "Busque por código ou assunto: educação, saúde…", vazio: "Nenhuma classificação com esse termo", aoEscolher: () => { descreverClasse(); $("#campo-classe").classList.remove("invalido"); } });
  comboMunicipio = criarCombo($("#combo-municipio"), { id: "municipio", placeholder: "Digite o nome da cidade", vazio: "Cidade não encontrada nesse estado", aoEscolher: () => { $("#campo-municipio").classList.remove("invalido"); atualizarAliquotas(); } });
  comboClasse.carregando(true);

  f("uf").innerHTML = api.ufs().map((u) => `<option value="${u.sigla}">${u.sigla}</option>`).join("");
  f("uf").value = config.ufPadrao;
  f("data").value = hoje();

  // máscaras
  f("codigo").addEventListener("input", () => { f("codigo").value = (ehProduto() ? mascaraNCM : mascaraNBS)(f("codigo").value); $("#campo-codigo").classList.remove("invalido"); clearTimeout(descreverCodigo.t); descreverCodigo.t = setTimeout(descreverCodigo, 350); });
  f("valor").addEventListener("input", () => { f("valor").value = mascaraMoeda(f("valor").value); $("#campo-valor").classList.remove("invalido"); });
  form.addEventListener("change", (e) => {
    if (e.target.name === "natureza") { f("codigo").value = ""; aplicarNatureza(); }
    if (e.target.name === "uf") carregarMunicipios(f("uf").value);
    if (e.target.name === "data") { atualizarAliquotas(); classes.carregar(f("data").value); }
  });
  $("#chips-data").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-data]");
    if (!b) return;
    f("data").value = b.dataset.data === "hoje" ? hoje() : `${b.dataset.data}-01-15`;
    f("data").dispatchEvent(new Event("change", { bubbles: true }));
  });
  $("#atalhos-classe").addEventListener("click", (e) => { const b = e.target.closest("button[data-classe]"); if (b) comboClasse.definir(b.dataset.classe, true); });

  classes.aoMudar(preencherClasses);
  desenharVazio();
  desenharHistorico();
  conexao.ouvir(() => { if (!ultimo && $("#resultado .vazio")) desenharVazio(); });

  // link compartilhado > último formulário > padrão
  let inicial = null, doLink = false;
  const m = location.hash.match(/^#s=(.+)$/);
  if (m) { try { inicial = Object.fromEntries(new URLSearchParams(decodeURIComponent(m[1]))); doLink = true; } catch { /* link quebrado */ } }
  if (!inicial) { try { inicial = JSON.parse(localStorage.getItem(FORM) || "null"); } catch { /* ignora */ } }
  await classes.carregar(doLink && inicial?.data ? inicial.data : hoje()).catch(() => {});
  if (inicial) await aplicarForm(inicial, { manterData: doLink });
  else { aplicarNatureza(); await carregarMunicipios(config.ufPadrao, config.municipioPadrao); }
  if (doLink) { history.replaceState(null, "", location.pathname); if (!validar().length) form.requestSubmit(); else $$(".invalido").forEach((x) => x.classList.remove("invalido")); }
  else {
    // voltou pra página: mostra de novo a última simulação, sem chamar a Receita
    const h = lerHistorico()[0];
    if (h && JSON.stringify(h.form) === JSON.stringify(lerForm())) {
      desenharResultado({ item: h.item, ctx: h.ctx, simulado: h.simulado, nome: h.nome, semAnimar: true });
      ultimo = { item: h.item, ctx: h.ctx, form: h.form };
    }
  }
}
