// Tela "Planilha": solta o CSV, calcula em lotes, filtra e baixa o resultado.
import { api } from "./api.js";
import { contexto } from "./simular.js";
import { montarOperacao, lerResposta, lerCSV, gerarCSV, exigeAliquotas, brl, pct, paraNumero } from "./core.js";
import { $, $$, esc, toast, baixar, dataBR, icone } from "./ui.js";

const LOTE = 200; // itens por chamada (a calculadora piloto bloqueia quem chama demais)
let linhas = [], resultados = null, filtro = "todas", ordem = null;

const ok = (x) => x && !x.erros?.length && ["CALCULADO", "CALCULO_SIMULADO"].includes(x.estado);

function passo(n) { $$("#trilha li").forEach((li, i) => { li.classList.toggle("on", i === n - 1); li.classList.toggle("feito", i < n - 1); }); }

export function atualizarContextoPlanilha() {
  const c = contexto();
  const falta = !c.municipio;
  $("#contexto-planilha").innerHTML = `
    <span class="rotulo-mini">Calcula com</span>
    <span class="chip-fixo ${falta ? "ruim" : ""}">${falta ? "escolha o município" : `${esc(c.nomeMunicipio)}/${esc(c.uf)}`}</span>
    <span class="chip-fixo">${dataBR(c.data)}</span>
    ${exigeAliquotas(c.data) ? `<span class="chip-fixo">CBS ${esc(c.aliquotas.cbs)}% · IBS ${esc(c.aliquotas.ibsEstadual)}% + ${esc(c.aliquotas.ibsMunicipal)}%</span>` : ""}
    <button type="button" class="link" id="mudar-contexto">Alterar</button>`;
  $("#mudar-contexto").onclick = () => $('#abas button[data-aba="simular"]').click();
}

async function receber(arq) {
  if (!arq) return;
  if (!/\.csv$/i.test(arq.name) && !/csv|text/.test(arq.type)) { toast("Preciso de um arquivo CSV. No Excel: Arquivo → Salvar como → CSV.", "erro"); return; }
  linhas = lerCSV(await arq.text());
  resultados = null; filtro = "todas"; ordem = null;
  if (!linhas.length) { toast("Não achei linhas nessa planilha. Confira se a primeira linha tem os nomes das colunas.", "erro"); return; }
  const semColuna = !linhas.some((l) => l.ncm || l.nbs) ? "ncm ou nbs" : !linhas.some((l) => l.cClassTrib) ? "cClassTrib" : !linhas.some((l) => l.valor) ? "valor" : "";
  $("#solta").classList.add("cheia");
  $("#solta-titulo").textContent = arq.name;
  $("#solta-sub").textContent = `${linhas.length.toLocaleString("pt-BR")} ${linhas.length === 1 ? "linha" : "linhas"} · solte outra pra trocar`;
  $("#resumo-planilha").innerHTML = semColuna ? `<p class="fita aviso">${icone.alerta}<span>Não achei a coluna <b>${semColuna}</b>. Baixe a planilha modelo pra ver os nomes das colunas.</span></p>` : "";
  $("#barra-tabela").hidden = false;
  $("#tabela-rolagem").hidden = false;
  $("#baixar-resultado").hidden = true;
  $("#calcular-planilha").hidden = false;
  passo(3);
  desenhar();
}

async function calcular() {
  const b = $("#calcular-planilha"), barra = $("#progresso"), ctx = contexto();
  if (!ctx.municipio) { toast("Escolha o município na aba Simular antes de calcular.", "erro"); return; }
  b.disabled = true; b.classList.add("ocupado");
  barra.hidden = false; barra.firstElementChild.style.width = "4%";
  const res = new Array(linhas.length).fill(null);
  const total = { base: 0, cbs: 0, ibs: 0, is: 0, total: 0 };
  try {
    for (let ini = 0; ini < linhas.length; ini += LOTE) {
      const m = montarOperacao({ ...ctx, itens: linhas.slice(ini, ini + LOTE) });
      m.invalidos.forEach((inv) => (res[ini + inv.linha - 1] = { estado: "INCONSISTENCIA_ENTRADA", erros: inv.erros }));
      if (m.operacao.itens.length) {
        const { dados } = await api.calcular(m.operacao);
        const r = lerResposta(dados, m.mapa);
        r.itens.forEach((it) => (res[ini + it.linha - 1] = it));
        for (const k of Object.keys(total)) total[k] += r.total[k];
      }
      barra.firstElementChild.style.width = `${Math.min(100, ((ini + LOTE) / linhas.length) * 100)}%`;
      if (ini + LOTE < linhas.length) await new Promise((fim) => setTimeout(fim, 1500));
    }
    resultados = res;
    const erros = res.filter((r) => !ok(r)).length;
    $("#resumo-planilha").innerHTML = `
      <div class="resumo">
        <div><span class="rotulo-mini">Vendas</span><b>${brl(total.base)}</b></div>
        <div><span class="rotulo-mini"><i class="bolinha t-cbs"></i>CBS</span><b>${brl(total.cbs)}</b></div>
        <div><span class="rotulo-mini"><i class="bolinha t-ibs"></i>IBS</span><b>${brl(total.ibs)}</b></div>
        ${total.is ? `<div><span class="rotulo-mini"><i class="bolinha t-is"></i>Imposto Seletivo</span><b>${brl(total.is)}</b></div>` : ""}
        <div class="forte"><span class="rotulo-mini">Total de imposto</span><b>${brl(total.total)}</b><small>${total.base ? pct(Math.round((total.total / total.base) * 10000) / 100) : "0%"} sobre as vendas</small></div>
      </div>
      ${erros ? `<p class="fita aviso">${icone.alerta}<span><b>${erros}</b> ${erros === 1 ? "linha não foi calculada" : "linhas não foram calculadas"}. O total soma só as calculadas. <button type="button" class="link" id="ver-erros">Ver quais</button></span></p>` : ""}`;
    if (erros) $("#ver-erros").onclick = () => $('#filtro-planilha button[data-f="erro"]').click();
    $("#baixar-resultado").hidden = false;
    b.hidden = true;
    passo(4);
    desenhar();
  } catch (e) { toast(e.message, "erro"); }
  finally { b.disabled = false; b.classList.remove("ocupado"); setTimeout(() => (barra.hidden = true), 500); }
}

function desenhar() {
  const r = resultados;
  let idx = linhas.map((_, i) => i);
  if (r && filtro !== "todas") idx = idx.filter((i) => (filtro === "ok") === ok(r[i]));
  if (r && ordem) idx.sort((a, b) => ((r[b]?.[ordem.k] || 0) - (r[a]?.[ordem.k] || 0)) * ordem.dir);
  $$("#filtro-planilha button").forEach((b) => { b.classList.toggle("on", b.dataset.f === filtro); b.hidden = !r && b.dataset.f !== "todas"; });
  const cab = (k, t) => `<th class="num"><button type="button" data-ord="${k}" class="${ordem?.k === k ? "on" : ""}">${t}${ordem?.k === k ? (ordem.dir > 0 ? " ↓" : " ↑") : ""}</button></th>`;
  const mostra = idx.slice(0, 400);
  $("#tabela-planilha").innerHTML = `
    <thead><tr><th>#</th><th>Descrição</th><th>Código</th><th>Classif.</th><th class="num">Valor</th>${r ? `${cab("cbs", "CBS")}${cab("ibs", "IBS")}${cab("total", "Imposto")}${cab("cargaSobreValor", "%")}<th>Situação</th>` : ""}</tr></thead>
    <tbody>${mostra.map((i) => {
      const l = linhas[i], x = r?.[i], bom = ok(x);
      // data-r: rótulo de cada célula quando a linha vira cartão no celular
      return `<tr class="${r && !bom ? "ruim" : ""}"><td class="fraco c-n">${i + 1}</td><td class="c-desc">${esc(l.descricao || "-")}</td><td class="mono" data-r="${l.nbs && !l.ncm ? "NBS" : "NCM"}">${esc(l.ncm || l.nbs || "-")}</td><td class="mono" data-r="Classificação">${esc(l.cClassTrib || "-")}</td><td class="num" data-r="Valor">${brl(paraNumero(l.valor) || 0)}</td>${r ? (bom
        ? `<td class="num" data-r="CBS">${brl(x.cbs)}</td><td class="num" data-r="IBS">${brl(x.ibs)}</td><td class="num c-total" data-r="Imposto"><b>${brl(x.total)}</b></td><td class="num" data-r="% do valor">${pct(x.cargaSobreValor)}</td><td class="c-sit"><span class="selo-mini bom">calculada</span></td>`
        : `<td colspan="4" class="erro-linha">${esc((x?.erros || []).map((e) => e.replace(/^[A-Z]+-\d+:\s*/, "")).join("; ") || x?.estado || "sem resposta")}</td><td class="c-sit"><span class="selo-mini ruim">erro</span></td>`) : ""}</tr>`;
    }).join("") || `<tr><td colspan="10" class="fraco centro-td">Nenhuma linha nesse filtro.</td></tr>`}</tbody>
    ${idx.length > 400 ? `<caption>Mostrando 400 de ${idx.length.toLocaleString("pt-BR")}. O arquivo baixado tem todas.</caption>` : ""}`;
}

function baixarResultado() {
  const dados = linhas.map((l, i) => ({ ...l, r: resultados[i] || {} }));
  const cols = [
    ["descricao", (l) => l.descricao], ["ncm", (l) => l.ncm], ["nbs", (l) => l.nbs], ["cClassTrib", (l) => l.cClassTrib], ["valor", (l) => paraNumero(l.valor)],
    ["cbs", (l) => l.r.cbs], ["aliquota_cbs", (l) => l.r.aliquota?.cbs], ["ibs_estadual", (l) => l.r.ibsUF], ["ibs_municipal", (l) => l.r.ibsMun],
    ["imposto_seletivo", (l) => l.r.is], ["total_imposto", (l) => l.r.total], ["percentual_sobre_valor", (l) => l.r.cargaSobreValor], ["preco_final", (l) => l.r.precoFinal],
    ["situacao", (l) => (l.r.erros?.length ? l.r.erros.join(" | ") : l.r.estado)],
  ].map(([titulo, valor]) => ({ titulo, valor }));
  baixar("resultado-vortex-tributos.csv", gerarCSV(dados, cols), "text/csv");
  toast("Resultado baixado");
}

export function iniciarPlanilha() {
  const solta = $("#solta");
  $("#arquivo-csv").addEventListener("change", (e) => receber(e.target.files[0]));
  ["dragenter", "dragover"].forEach((ev) => solta.addEventListener(ev, (e) => { e.preventDefault(); solta.classList.add("sobre"); }));
  ["dragleave", "drop"].forEach((ev) => solta.addEventListener(ev, (e) => { e.preventDefault(); solta.classList.remove("sobre"); }));
  solta.addEventListener("drop", (e) => receber(e.dataTransfer.files[0]));
  $("#baixar-modelo").onclick = () => { baixar("modelo-vortex-tributos.csv", "﻿descricao;ncm;nbs;cClassTrib;valor\r\nNotebook;84713012;;000001;4500,00\r\nArroz tipo 1 (5 kg);10063021;;200003;32,90\r\nMensalidade escolar;;122011200;200028;1200,00\r\n", "text/csv"); if (!linhas.length) passo(2); };
  $("#calcular-planilha").onclick = calcular;
  $("#baixar-resultado").onclick = baixarResultado;
  $("#filtro-planilha").addEventListener("click", (e) => { const b = e.target.closest("button[data-f]"); if (b) { filtro = b.dataset.f; desenhar(); } });
  $("#tabela-planilha").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-ord]");
    if (!b) return;
    ordem = ordem?.k === b.dataset.ord ? (ordem.dir > 0 ? { k: ordem.k, dir: -1 } : null) : { k: b.dataset.ord, dir: 1 };
    desenhar();
  });
}
