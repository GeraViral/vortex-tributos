// Chamadas ao proxy /api/rtc. Desenhado pra bater o mínimo possível na calculadora da Receita
// (a piloto bloqueia quem chama demais): estados vêm do código, municípios vêm do IBGE,
// tabelas ficam guardadas no navegador e, se a Receita cair, usa-se a última cópia.
import { UFS } from "./dados/exemplo.js";

const HORA = 3600e3;
const ouvintes = new Set();
let estado = "conectando"; // conectando | ok | bloqueado | fora

export const conexao = {
  get estado() { return estado; },
  ouvir(fn) { ouvintes.add(fn); fn(estado); return () => ouvintes.delete(fn); },
};
function mudar(novo) { if (novo !== estado) { estado = novo; ouvintes.forEach((fn) => fn(estado)); } }

async function chamar(caminho, { params = {}, metodo = "GET", corpo, tipo = "json" } = {}) {
  const q = new URLSearchParams({ p: caminho, ...params });
  let resp;
  try {
    resp = await fetch(`/api/rtc?${q}`, {
      method: metodo,
      headers: corpo !== undefined ? { "content-type": "application/json" } : {},
      body: corpo === undefined ? undefined : typeof corpo === "string" ? corpo : JSON.stringify(corpo),
    });
  } catch {
    mudar("fora");
    const e = new Error("Sem conexão com o servidor. Confira a sua internet.");
    e.status = 0;
    throw e;
  }
  const texto = await resp.text();
  let dados = texto;
  if (tipo === "json" || !resp.ok) { try { dados = JSON.parse(texto); } catch { dados = { erro: texto.slice(0, 300) }; } }
  if (resp.status === 429) mudar("bloqueado");
  else if (resp.status >= 500) mudar("fora");
  else mudar("ok");
  if (!resp.ok) {
    const e = new Error((dados && (dados.erro || dados.detail || dados.title)) || `Erro ${resp.status}`);
    e.status = resp.status;
    e.dados = dados;
    throw e;
  }
  return { dados, simulado: resp.headers.get("x-warning-dados-simulados") };
}

// Guarda no navegador. Se a busca falhar e existir cópia antiga, devolve a antiga.
async function comCache(chave, horas, buscar) {
  const k = `vt:${chave}`;
  let salvo = null;
  try { salvo = JSON.parse(localStorage.getItem(k) || "null"); } catch { /* cache corrompido */ }
  if (salvo && Date.now() - salvo.t < horas * HORA) return salvo.v;
  try {
    const v = await buscar();
    try { localStorage.setItem(k, JSON.stringify({ t: Date.now(), v })); } catch { /* cheio */ }
    return v;
  } catch (e) {
    if (salvo) return salvo.v;
    throw e;
  }
}

const DA = "dados-abertos";
export const api = {
  ufs: () => UFS,

  // Sempre confere de verdade (é o "a calculadora está no ar?").
  async versao() { return (await chamar(`${DA}/versao`)).dados; },

  // IBGE direto (público, aceita chamada do navegador). Reserva: a própria calculadora.
  municipios: (siglaUf) => comCache(`mun2:${siglaUf}`, 24 * 30, async () => {
    try {
      const r = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${siglaUf}/municipios?orderBy=nome`);
      if (!r.ok) throw new Error("ibge");
      return (await r.json()).map((m) => ({ codigo: m.id, nome: m.nome }));
    } catch {
      return (await chamar(`${DA}/ufs/municipios`, { params: { siglaUf } })).dados;
    }
  }),

  // Devolve { lista, reserva }: reserva = true quando veio da cópia que acompanha o código.
  async classificacoes(data) {
    try {
      const lista = await comCache(`class:${data.slice(0, 7)}`, 12, async () => (await chamar(`${DA}/classificacoes-tributarias/cbs-ibs`, { params: { data } })).dados);
      return { lista, reserva: false };
    } catch {
      const m = await import("./dados/classificacoes-2026-11-26.json");
      return { lista: m.default, reserva: "26/11/2026" };
    }
  },

  ncm: (ncm, data) => comCache(`ncm:${ncm}:${data.slice(0, 7)}`, 24 * 7, async () => (await chamar(`${DA}/ncm`, { params: { ncm, data } })).dados),
  nbs: (nbs, data) => comCache(`nbs:${nbs}:${data.slice(0, 7)}`, 24 * 7, async () => (await chamar(`${DA}/nbs`, { params: { nbs, data } })).dados),

  aliquotas: (codigoUf, codigoMunicipio, data) => comCache(`aliq:${codigoMunicipio}:${data}`, 24, async () => {
    const [u, e, m] = await Promise.all([
      chamar(`${DA}/aliquota-uniao`, { params: { data } }),
      chamar(`${DA}/aliquota-uf`, { params: { codigoUf, data } }),
      chamar(`${DA}/aliquota-municipio`, { params: { codigoMunicipio, data } }),
    ]);
    const val = (r) => r.dados.aliquotaPropria ?? r.dados.aliquotaReferencia;
    return { cbs: val(u), ibsEstadual: val(e), ibsMunicipal: val(m) };
  }),

  calcular: (operacao) => chamar("observabilidade/regime-geral", { metodo: "POST", corpo: operacao }),
  calcularParaXml: (operacao) => chamar("regime-geral", { metodo: "POST", corpo: operacao }),
  gerarXml: (resultado, tipo = "nfe") => chamar("xml/generate", { metodo: "POST", corpo: resultado, params: { tipo }, tipo: "texto" }),
};
