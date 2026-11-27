// Tela "Classificações": busca, filtros por tipo de tratamento e cartões.
import { classes, GRUPOS, grupo, selo, tom, reducao } from "./classes.js";
import { usarClasse } from "./simular.js";
import { $, $$, esc, semAcento, bate } from "./ui.js";

const PAGINA = 24;
let filtro = "todas", limite = PAGINA, pronto = false;

function realcar(texto, q) {
  const t = esc(texto);
  if (!q || q.length < 2) return t;
  const i = semAcento(texto).indexOf(q);
  if (i < 0) return t;
  return `${esc(texto.slice(0, i))}<mark>${esc(texto.slice(i, i + q.length))}</mark>${esc(texto.slice(i + q.length))}`;
}

function desenhar() {
  const q = semAcento($("#busca-classe").value.trim());
  const porBusca = classes.lista.filter((c) => !q || bate(semAcento(`${c.codigo} ${c.descricao} ${c.descricaoTratamentoTributario}`), q));
  const conta = Object.fromEntries(GRUPOS.map((g) => [g.id, g.id === "todas" ? porBusca.length : porBusca.filter((c) => grupo(c) === g.id).length]));
  $("#filtro-classes").innerHTML = GRUPOS.map((g) => `<button type="button" data-g="${g.id}" class="${g.id === filtro ? "on" : ""}" ${conta[g.id] ? "" : "disabled"}>${g.nome}<span>${conta[g.id]}</span></button>`).join("");
  const achadas = filtro === "todas" ? porBusca : porBusca.filter((c) => grupo(c) === filtro);
  $("#contagem-classes").innerHTML = `${achadas.length} ${achadas.length === 1 ? "classificação" : "classificações"}${classes.reserva ? ` · <span class="selo-mini aviso">tabela de ${classes.reserva}, pode estar desatualizada</span>` : ""}`;
  $("#lista-classes-consulta").innerHTML = achadas.slice(0, limite).map((c) => {
    const r = reducao(c);
    return `
    <article class="classe">
      <header><code>${realcar(c.codigo, q)}</code><span class="selo-mini ${tom(c)}">${esc(selo(c))}</span></header>
      <p>${realcar(c.descricao, q)}</p>
      <dl>
        <div><dt>Tratamento</dt><dd>${esc(c.descricaoTratamentoTributario || "-")}</dd></div>
        ${r ? `<div><dt>Redução</dt><dd>CBS ${(c.percentualReducaoCbs || 0).toLocaleString("pt-BR")}% · IBS ${(c.percentualReducaoIbsUf || 0).toLocaleString("pt-BR")}%</dd></div>` : ""}
        <div><dt>Vale para</dt><dd>${esc({ "NBS ou NCM": "produtos e serviços", NCM: "produtos (NCM)", NBS: "serviços (NBS)" }[c.nomenclatura] || c.nomenclatura || "-")}</dd></div>
        <div><dt>Crédito anterior</dt><dd>${esc(c.creditoOperacaoAntecedente || "-")}</dd></div>
      </dl>
      <footer><span class="notas">${(c.tiposDfeClassificacao || []).slice(0, 5).map((d) => `<i>${esc(d.sigla)}</i>`).join("")}${(c.tiposDfeClassificacao || []).length > 5 ? `<i>+${c.tiposDfeClassificacao.length - 5}</i>` : ""}</span><button class="link" data-usar="${c.codigo}">Simular com ela →</button></footer>
    </article>`;
  }).join("") || `<div class="vazio-lista"><h3>Nada com "${esc($("#busca-classe").value)}"</h3><p>Tente uma palavra mais geral (ex.: "alimento", "transporte") ou o código de 6 dígitos.</p></div>`;
  $("#mais-classes").hidden = achadas.length <= limite;
  $("#mais-classes").textContent = `Mostrar mais (${achadas.length - limite} restantes)`;
}

export function abrirConsulta() {
  if (!pronto) { pronto = true; classes.aoMudar(desenhar); }
}

export function iniciarConsultar() {
  if (matchMedia("(max-width: 760px)").matches) $("#busca-classe").placeholder = "Busque: saúde, educação, 200028…";
  $("#busca-classe").addEventListener("input", () => { limite = PAGINA; desenhar(); });
  $("#filtro-classes").addEventListener("click", (e) => { const b = e.target.closest("button[data-g]"); if (b && !b.disabled) { filtro = b.dataset.g; limite = PAGINA; desenhar(); } });
  $("#mais-classes").onclick = () => { limite += PAGINA * 2; desenhar(); };
  $("#lista-classes-consulta").addEventListener("click", (e) => {
    const b = e.target.closest("[data-usar]");
    if (!b) return;
    $('#abas button[data-aba="simular"]').click();
    usarClasse(b.dataset.usar);
  });
}
