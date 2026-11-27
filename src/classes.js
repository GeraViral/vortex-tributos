// Classificações tributárias (cClassTrib): carregamento único, grupos e rótulos em linguagem simples.
import { api } from "./api.js";

let lista = [];
let reserva = false;
const ouvintes = new Set();

export const classes = {
  get lista() { return lista; },
  get reserva() { return reserva; },
  porCodigo: (c) => lista.find((x) => x.codigo === String(c ?? "").replace(/\D/g, "").padStart(6, "0")),
  aoMudar(fn) { ouvintes.add(fn); if (lista.length) fn(); },
  async carregar(data) {
    const r = await api.classificacoes(data);
    lista = r.lista;
    reserva = r.reserva;
    ouvintes.forEach((fn) => fn());
  },
};

export const GRUPOS = [
  { id: "todas", nome: "Todas" },
  { id: "integral", nome: "Imposto cheio" },
  { id: "reducao", nome: "Com redução" },
  { id: "zero", nome: "Zero, isenção e imunidade" },
  { id: "suspensao", nome: "Suspensão e diferimento" },
  { id: "especifico", nome: "Regimes específicos" },
];

export function reducao(c) { return Math.max(c?.percentualReducaoCbs || 0, c?.percentualReducaoIbsUf || 0, c?.percentualReducaoIbsMun || 0); }

export function grupo(c) {
  const t = String(c.descricaoTratamentoTributario || "").toLowerCase();
  const r = reducao(c);
  if (/suspens|diferimento/.test(t)) return "suspensao";
  if (r >= 100 || /al[ií]quota zero|isen|imunidade/.test(t)) return "zero";
  if (r > 0 || /reduzid|redu[cç][aã]o/.test(t)) return "reducao";
  if (t.startsWith("tributação integral")) return "integral";
  return "especifico";
}

// Selo curto que aparece ao lado do código.
export function selo(c) {
  if (!c) return "";
  const g = grupo(c), r = reducao(c);
  if (g === "integral") return "imposto cheio";
  if (g === "reducao" && r) return `redução de ${r.toLocaleString("pt-BR")}%`;
  if (g === "zero") return r >= 100 ? "alíquota zero" : (c.descricaoTratamentoTributario || "").split(" ")[0].toLowerCase();
  if (g === "suspensao") return /diferimento/i.test(c.descricaoTratamentoTributario) ? "diferimento" : "suspensão";
  return "regime específico";
}

export const tom = (c) => ({ integral: "neutro", reducao: "bom", zero: "bom", suspensao: "aviso", especifico: "neutro" })[grupo(c)];
