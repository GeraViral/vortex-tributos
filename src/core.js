// Regras puras do Vórtex Tributos: montar a operação que a calculadora da Receita espera,
// ler a resposta, ler e gerar CSV. Sem rede e sem DOM, pra ser usado no site, no script
// de linha de comando (scripts/calcular.mjs) e nos testes.

// Endereço da calculadora oficial hospedada pela Receita (ambiente piloto, sem chave).
export const API_PILOTO = "https://piloto-cbs.tributos.gov.br/servico/calculadora-consumo/api/calculadora";

// Só esses caminhos passam pelo proxy (o resto da API não é usado e não fica aberto).
const CAMINHOS_LIBERADOS = [
  /^dados-abertos\/[a-z0-9\-/]+$/i,
  /^regime-geral$/,
  /^observabilidade\/regime-geral$/,
  /^observabilidade\/erros$/,
  /^base-calculo\/base-calculo-unificada(-nfse)?$/,
  /^xml\/(generate|validate)$/,
];

export function caminhoLiberado(caminho) {
  const c = String(caminho || "").replace(/^\/+/, "");
  if (c.includes("..")) return false;
  return CAMINHOS_LIBERADOS.some((re) => re.test(c));
}

// A partir de 2027 a calculadora exige as alíquotas nominais na entrada (as de referência
// só estão cadastradas para 2026); antes disso, ela proíbe o campo.
export const ANO_ALIQUOTA_INFORMADA = 2027;
export const exigeAliquotas = (data) => Number(String(data).slice(0, 4)) >= ANO_ALIQUOTA_INFORMADA;

const num = (v) => {
  if (v === null || v === undefined || v === "") return NaN;
  if (typeof v === "number") return v;
  let s = String(v).trim().replace(/^R\$\s*/i, "").replace(/\s/g, "");
  // "1.234,56" (brasileiro) ou "1234.56"
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  return Number(s);
};
export const paraNumero = num;

const soDigitos = (v) => String(v ?? "").replace(/\D/g, "");

// Data do fato gerador no formato que a API aceita (com fuso de Brasília).
export function dataHora(data) {
  const d = String(data || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new Error("Data inválida: use AAAA-MM-DD");
  return `${d}T12:00:00-03:00`;
}

// Um item da venda, do jeito que o dono de negócio preenche, vira um item da API.
// item: { descricao, ncm | nbs, cst, cClassTrib, valor, quantidade, unidade }
export function montarItem(item, numero, aliquotas) {
  const ncm = soDigitos(item.ncm);
  const nbs = soDigitos(item.nbs);
  const cClassTrib = soDigitos(item.cClassTrib).padStart(6, "0");
  const valor = num(item.valor);
  const erros = [];
  if (!ncm && !nbs) erros.push("informe o NCM (produto) ou o NBS (serviço)");
  if (ncm && ncm.length !== 8) erros.push("NCM tem 8 dígitos");
  if (nbs && nbs.length !== 9) erros.push("NBS tem 9 dígitos");
  // mensagem pra leigo: diz o que falta ou sobra, sem o nome técnico do campo
  const digitosClasse = soDigitos(item.cClassTrib).length;
  if (!digitosClasse) erros.push("Falta a classificação tributária (6 números)");
  else if (digitosClasse > 6) erros.push(`A classificação precisa ter 6 números. Aqui tem ${digitosClasse}.`);
  else if (cClassTrib === "000000") erros.push("A classificação 000000 não existe");
  if (!(valor > 0)) erros.push("valor precisa ser maior que zero");
  if (erros.length) return { erros };

  const saida = {
    numero,
    cst: soDigitos(item.cst) || cClassTrib.slice(0, 3),
    cClassTrib,
    baseCalculo: Math.round(valor * 100) / 100,
  };
  if (ncm) saida.ncm = ncm; else saida.nbs = nbs;
  const qtd = num(item.quantidade);
  if (qtd > 0) { saida.quantidade = qtd; saida.unidade = String(item.unidade || "UN").toUpperCase().slice(0, 6); }
  if (aliquotas) {
    saida.aliquotasNominais = {
      cbs: num(aliquotas.cbs),
      ibsEstadual: num(aliquotas.ibsEstadual),
      ibsMunicipal: num(aliquotas.ibsMunicipal),
    };
  }
  return { item: saida };
}

// Monta a operação inteira (vários itens numa chamada só: a API piloto tem firewall
// contra muitas chamadas seguidas, então planilha vai em lote, nunca item por item).
export function montarOperacao({ data, uf, municipio, itens, aliquotas, id }) {
  if (!/^[A-Z]{2}$/.test(String(uf || ""))) throw new Error("Escolha o estado (UF)");
  if (!/^\d{7}$/.test(String(municipio || ""))) throw new Error("Escolha o município");
  const usarAliquotas = exigeAliquotas(data);
  if (usarAliquotas) {
    for (const k of ["cbs", "ibsEstadual", "ibsMunicipal"]) {
      if (!(num(aliquotas?.[k]) >= 0)) throw new Error("A partir de 2027 informe as alíquotas de CBS, IBS estadual e IBS municipal");
    }
  }
  const montados = itens.map((it, i) => ({ linha: i + 1, ...montarItem(it, i + 1, usarAliquotas ? aliquotas : null) }));
  const validos = montados.filter((m) => m.item);
  // renumera em sequência só os válidos e guarda o mapa pra voltar à linha original
  const mapa = {};
  validos.forEach((m, i) => { m.item.numero = i + 1; mapa[i + 1] = m.linha; });
  return {
    operacao: {
      id: id || `vt-${Date.now().toString(36)}`,
      versao: "1.0.0",
      dhFatoGerador: dataHora(data),
      municipio: Number(municipio),
      uf,
      itens: validos.map((m) => m.item),
    },
    invalidos: montados.filter((m) => m.erros).map((m) => ({ linha: m.linha, erros: m.erros })),
    mapa,
  };
}

const n2 = (v) => (v === undefined || v === null || v === "" ? 0 : Number(v));

// Lê um item da resposta (a de /regime-geral ou a de /observabilidade/regime-geral).
export function lerResultadoItem(obj) {
  const ibscbs = obj?.tribCalc?.IBSCBS;
  const g = ibscbs?.gIBSCBS || {};
  const is = obj?.tribCalc?.IS;
  const base = n2(g.vBC);
  const cbs = n2(g.gCBS?.vCBS);
  const ibsUF = n2(g.gIBSUF?.vIBSUF);
  const ibsMun = n2(g.gIBSMun?.vIBSMun);
  const ibs = g.vIBS !== undefined ? n2(g.vIBS) : ibsUF + ibsMun;
  const vIS = n2(is?.gIS?.vIS ?? is?.vIS);
  const total = Math.round((cbs + ibs + vIS) * 100) / 100;
  return {
    estado: obj?.estadoItem || (ibscbs ? "CALCULADO" : "SEM_RESULTADO"),
    erros: (obj?.erros || []).map((e) => `${e.code ? e.code + ": " : ""}${e.detail || e.title || "erro"}`),
    cst: ibscbs?.CST,
    cClassTrib: ibscbs?.cClassTrib,
    base,
    cbs, ibsUF, ibsMun, ibs, is: vIS, total,
    aliquota: {
      cbs: n2(g.gCBS?.gRed?.pAliqEfet ?? g.gCBS?.pCBS),
      ibsUF: n2(g.gIBSUF?.gRed?.pAliqEfet ?? g.gIBSUF?.pIBSUF),
      ibsMun: n2(g.gIBSMun?.gRed?.pAliqEfet ?? g.gIBSMun?.pIBSMun),
      cbsCheia: n2(g.gCBS?.pCBS),
      ibsUFCheia: n2(g.gIBSUF?.pIBSUF),
      ibsMunCheia: n2(g.gIBSMun?.pIBSMun),
      reducao: n2(g.gCBS?.gRed?.pRedAliq),
    },
    // % do tributo sobre o valor (IBS e CBS são "por fora": o preço final é valor + tributo)
    cargaSobreValor: base > 0 ? Math.round((total / base) * 10000) / 100 : 0,
    precoFinal: Math.round((base + total) * 100) / 100,
    memoria: ibscbs?.memoriaCalculo || {},
  };
}

export function lerResposta(resposta, mapa = {}) {
  const itens = (resposta?.objetos || []).map((o) => ({ linha: mapa[o.nObj] ?? o.nObj, ...lerResultadoItem(o) }));
  const t = resposta?.total?.tribCalc?.IBSCBSTot || {};
  const isTot = n2(resposta?.total?.tribCalc?.ISTot?.vIS);
  const cbs = n2(t.gCBS?.vCBS);
  const ibs = n2(t.gIBS?.vIBS);
  const base = n2(t.vBCIBSCBS);
  return {
    itens,
    total: { base, cbs, ibs, is: isTot, total: Math.round((cbs + ibs + isTot) * 100) / 100 },
  };
}

// ---------- CSV (planilha) ----------
// Aceita ; ou , como separador (o Excel brasileiro salva com ;).
export function lerCSV(texto) {
  const t = String(texto || "").replace(/^﻿/, "");
  const primeira = t.split(/\r?\n/, 1)[0] || "";
  const sep = (primeira.match(/;/g) || []).length >= (primeira.match(/,/g) || []).length ? ";" : ",";
  const linhas = [];
  let campo = "", linha = [], aspas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) {
      if (c === '"' && t[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) { linha.push(campo); campo = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      linha.push(campo); campo = "";
      if (linha.some((x) => x.trim() !== "")) linhas.push(linha);
      linha = [];
    } else campo += c;
  }
  linha.push(campo);
  if (linha.some((x) => x.trim() !== "")) linhas.push(linha);
  if (!linhas.length) return [];
  const norm = (h) => h.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]/g, "");
  const APELIDOS = { descricao: "descricao", produto: "descricao", nome: "descricao", item: "descricao", ncm: "ncm", nbs: "nbs", cst: "cst", cclasstrib: "cClassTrib", classificacao: "cClassTrib", classtrib: "cClassTrib", valor: "valor", preco: "valor", basecalculo: "valor", quantidade: "quantidade", qtd: "quantidade", unidade: "unidade", un: "unidade" };
  const cab = linhas[0].map((h) => APELIDOS[norm(h)] || null);
  return linhas.slice(1).map((l) => {
    const o = {};
    cab.forEach((k, i) => { if (k) o[k] = (l[i] ?? "").trim(); });
    return o;
  });
}

export function gerarCSV(linhas, colunas) {
  const esc = (v) => {
    const s = v === undefined || v === null ? "" : typeof v === "number" ? String(v).replace(".", ",") : String(v);
    return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + [colunas.map((c) => c.titulo).join(";"), ...linhas.map((l) => colunas.map((c) => esc(c.valor(l))).join(";"))].join("\r\n");
}

export const brl = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const pct = (v) => `${Number(v || 0).toLocaleString("pt-BR", { maximumFractionDigits: 4 })}%`;

// A API piloto responde uma página HTML "Request Rejected" quando o firewall barra.
export const ehBloqueioDoFirewall = (texto) => /Request Rejected/i.test(String(texto || ""));
