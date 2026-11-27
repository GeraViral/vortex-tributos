#!/usr/bin/env node
// Calcula uma planilha inteira pela linha de comando (é o que o Claude Code usa quando você
// pede "calcula o imposto dessa planilha").
//
//   node scripts/calcular.mjs exemplos/catalogo.csv --uf MG --municipio 3131307 --data 2026-12-10
//   node scripts/calcular.mjs catalogo.csv --uf SP --municipio 3550308 --data 2027-03-01 --cbs 8,8 --ibs-uf 0,05 --ibs-mun 0,05
//
// Saída: <arquivo>-resultado.csv ao lado do original e o resumo no terminal.
// Usa CALCULADORA_URL se existir (a sua calculadora própria); senão, a piloto da Receita.
import { readFileSync, writeFileSync } from "node:fs";
import { API_PILOTO, montarOperacao, lerResposta, lerCSV, gerarCSV, ehBloqueioDoFirewall, brl, pct, exigeAliquotas } from "../src/core.js";

const args = process.argv.slice(2);
const arquivo = args.find((a) => !a.startsWith("--") && !args[args.indexOf(a) - 1]?.startsWith("--"));
const opt = (nome, padrao) => { const i = args.indexOf(`--${nome}`); return i >= 0 ? args[i + 1] : padrao; };

if (!arquivo) {
  console.log("Uso: node scripts/calcular.mjs <planilha.csv> --uf UF --municipio CODIGO_IBGE --data AAAA-MM-DD [--cbs X --ibs-uf Y --ibs-mun Z]");
  process.exit(1);
}

const BASE = (process.env.CALCULADORA_URL || API_PILOTO).replace(/\/+$/, "");
const data = opt("data", new Date().toISOString().slice(0, 10));
const ctx = {
  data,
  uf: String(opt("uf", "")).toUpperCase(),
  municipio: opt("municipio", ""),
  aliquotas: exigeAliquotas(data) ? { cbs: opt("cbs"), ibsEstadual: opt("ibs-uf"), ibsMunicipal: opt("ibs-mun") } : undefined,
};

const linhas = lerCSV(readFileSync(arquivo, "utf8"));
console.log(`${linhas.length} linhas · ${ctx.uf} ${ctx.municipio} · ${data} · calculadora: ${BASE}`);

const LOTE = 200;
const resultados = new Array(linhas.length).fill(null);
const total = { base: 0, cbs: 0, ibs: 0, is: 0, total: 0 };
for (let ini = 0; ini < linhas.length; ini += LOTE) {
  const parte = linhas.slice(ini, ini + LOTE);
  const m = montarOperacao({ ...ctx, itens: parte });
  m.invalidos.forEach((inv) => (resultados[ini + inv.linha - 1] = { estado: "INCONSISTENCIA_ENTRADA", erros: inv.erros }));
  if (!m.operacao.itens.length) continue;
  const resp = await fetch(`${BASE}/observabilidade/regime-geral`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(m.operacao) });
  const texto = await resp.text();
  if (ehBloqueioDoFirewall(texto)) { console.error("A calculadora piloto da Receita barrou por excesso de chamadas. Espere alguns minutos."); process.exit(2); }
  if (!resp.ok) { console.error(`Erro ${resp.status}: ${texto.slice(0, 500)}`); process.exit(2); }
  const r = lerResposta(JSON.parse(texto), m.mapa);
  r.itens.forEach((it) => (resultados[ini + it.linha - 1] = it));
  for (const k of Object.keys(total)) total[k] += r.total[k];
  if (ini + LOTE < linhas.length) await new Promise((ok) => setTimeout(ok, 1500));
}

const saida = arquivo.replace(/\.csv$/i, "") + "-resultado.csv";
const cols = [
  ["descricao", (l) => l.descricao], ["ncm", (l) => l.ncm], ["nbs", (l) => l.nbs], ["cClassTrib", (l) => l.cClassTrib], ["valor", (l) => l.r.base],
  ["cbs", (l) => l.r.cbs], ["aliquota_cbs", (l) => l.r.aliquota?.cbs], ["ibs_estadual", (l) => l.r.ibsUF], ["ibs_municipal", (l) => l.r.ibsMun],
  ["imposto_seletivo", (l) => l.r.is], ["total_tributo", (l) => l.r.total], ["carga_percentual", (l) => l.r.cargaSobreValor], ["preco_final", (l) => l.r.precoFinal],
  ["situacao", (l) => (l.r.erros?.length ? l.r.erros.join(" | ") : l.r.estado)],
].map(([titulo, valor]) => ({ titulo, valor }));
writeFileSync(saida, gerarCSV(linhas.map((l, i) => ({ ...l, r: resultados[i] || {} })), cols));

const erros = resultados.filter((r) => r?.erros?.length).length;
console.log(`Vendas ${brl(total.base)} · CBS ${brl(total.cbs)} · IBS ${brl(total.ibs)}${total.is ? ` · IS ${brl(total.is)}` : ""} · total ${brl(total.total)} (${total.base ? pct(Math.round((total.total / total.base) * 10000) / 100) : "0%"})`);
if (erros) console.log(`${erros} linha(s) com erro (veja a coluna situacao).`);
console.log(`Resultado: ${saida}`);
