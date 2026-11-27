import { test } from "node:test";
import assert from "node:assert/strict";
import { montarOperacao, lerResposta, lerCSV, gerarCSV, caminhoLiberado, exigeAliquotas, paraNumero, ehBloqueioDoFirewall } from "../src/core.js";

test("números no formato brasileiro e americano", () => {
  assert.equal(paraNumero("1.234,56"), 1234.56);
  assert.equal(paraNumero("R$ 1.000,00"), 1000);
  assert.equal(paraNumero("1234.5"), 1234.5);
  assert.ok(Number.isNaN(paraNumero("")));
});

test("proxy só libera os caminhos usados", () => {
  assert.ok(caminhoLiberado("regime-geral"));
  assert.ok(caminhoLiberado("observabilidade/regime-geral"));
  assert.ok(caminhoLiberado("dados-abertos/ufs/municipios"));
  assert.ok(caminhoLiberado("xml/generate"));
  assert.ok(!caminhoLiberado("dados-abertos/../../actuator"));
  assert.ok(!caminhoLiberado("actuator/env"));
  assert.ok(!caminhoLiberado("https://evil.com"));
});

test("alíquotas nominais só a partir de 2027", () => {
  assert.equal(exigeAliquotas("2026-12-31"), false);
  assert.equal(exigeAliquotas("2027-01-01"), true);
});

test("monta a operação, separa linhas inválidas e mantém o número da linha", () => {
  const { operacao, invalidos, mapa } = montarOperacao({
    data: "2026-12-10", uf: "MG", municipio: "3131307",
    itens: [
      { ncm: "8471.30.12", cClassTrib: "000001", valor: "1.000,00", quantidade: "2" },
      { ncm: "123", cClassTrib: "000001", valor: "10" },
      { nbs: "1.2201.12.00", cClassTrib: "200028", valor: "1200" },
    ],
  });
  assert.equal(operacao.itens.length, 2);
  assert.deepEqual(operacao.itens[0], { numero: 1, cst: "000", cClassTrib: "000001", baseCalculo: 1000, ncm: "84713012", quantidade: 2, unidade: "UN" });
  assert.equal(operacao.itens[1].nbs, "122011200");
  assert.equal(operacao.itens[1].cst, "200");
  assert.equal(operacao.dhFatoGerador, "2026-12-10T12:00:00-03:00");
  assert.equal(operacao.municipio, 3131307);
  assert.equal(invalidos.length, 1);
  assert.equal(invalidos[0].linha, 2);
  assert.deepEqual(mapa, { 1: 1, 2: 3 });
  assert.equal(operacao.itens[0].aliquotasNominais, undefined);
});

test("2027 exige e manda as alíquotas", () => {
  assert.throws(() => montarOperacao({ data: "2027-03-10", uf: "RS", municipio: 4314902, itens: [{ ncm: "10063021", cClassTrib: "200003", valor: 100 }] }), /alíquotas/);
  const { operacao } = montarOperacao({ data: "2027-03-10", uf: "RS", municipio: 4314902, aliquotas: { cbs: "8,8", ibsEstadual: "0,05", ibsMunicipal: "0,05" }, itens: [{ ncm: "10063021", cClassTrib: "200003", valor: 100 }] });
  assert.deepEqual(operacao.itens[0].aliquotasNominais, { cbs: 8.8, ibsEstadual: 0.05, ibsMunicipal: 0.05 });
});

test("lê a resposta real da calculadora (redução de 60%) e volta pra linha original", () => {
  const resp = {
    objetos: [{ nObj: 2, estadoItem: "CALCULADO", tribCalc: { IBSCBS: { CST: "200", cClassTrib: "200028", gIBSCBS: {
      vBC: "1000.00",
      gIBSUF: { pIBSUF: "0.05", gRed: { pRedAliq: "60.00", pAliqEfet: "0.02" }, vIBSUF: "0.20" },
      gIBSMun: { pIBSMun: "0.05", gRed: { pRedAliq: "60.00", pAliqEfet: "0.02" }, vIBSMun: "0.20" },
      vIBS: "0.40",
      gCBS: { pCBS: "11.20", gRed: { pRedAliq: "60.00", pAliqEfet: "4.48" }, vCBS: "44.80" },
    } } } }],
    total: { tribCalc: { IBSCBSTot: { vBCIBSCBS: "1000.00", gIBS: { vIBS: "0.40" }, gCBS: { vCBS: "44.80" } } } },
  };
  const r = lerResposta(resp, { 2: 3 });
  const it = r.itens[0];
  assert.equal(it.linha, 3);
  assert.equal(it.total, 45.2);
  assert.equal(it.cargaSobreValor, 4.52);
  assert.equal(it.precoFinal, 1045.2);
  assert.equal(it.aliquota.cbs, 4.48);
  assert.equal(it.aliquota.cbsCheia, 11.2);
  assert.equal(it.aliquota.reducao, 60);
  assert.deepEqual(r.total, { base: 1000, cbs: 44.8, ibs: 0.4, is: 0, total: 45.2 });
});

test("item com erro da observabilidade", () => {
  const r = lerResposta({ objetos: [{ nObj: 1, estadoItem: "INCONSISTENCIA_ENTRADA", erros: [{ code: "REG-011", detail: "NCM não vinculada" }] }] });
  assert.equal(r.itens[0].estado, "INCONSISTENCIA_ENTRADA");
  assert.deepEqual(r.itens[0].erros, ["REG-011: NCM não vinculada"]);
});

test("CSV do Excel brasileiro (; e BOM) com apelidos de coluna", () => {
  const linhas = lerCSV("﻿Produto;NCM;Classificação;Preço\r\nNotebook;84713012;000001;\"4.500,00\"\r\n\r\nArroz;10063021;200003;32,90\r\n");
  assert.deepEqual(linhas, [
    { descricao: "Notebook", ncm: "84713012", cClassTrib: "000001", valor: "4.500,00" },
    { descricao: "Arroz", ncm: "10063021", cClassTrib: "200003", valor: "32,90" },
  ]);
});

test("CSV com vírgula e aspas", () => {
  assert.deepEqual(lerCSV('descricao,ncm,cClassTrib,valor\n"Caneta, azul",96081000,000001,2.5\n'), [{ descricao: "Caneta, azul", ncm: "96081000", cClassTrib: "000001", valor: "2.5" }]);
});

test("gera CSV com ; e vírgula decimal", () => {
  const csv = gerarCSV([{ a: 'x;"y"', b: 1.5 }], [{ titulo: "a", valor: (l) => l.a }, { titulo: "b", valor: (l) => l.b }]);
  assert.equal(csv, '﻿a;b\r\n"x;""y""";1,5');
});

test("detecta o bloqueio do firewall da Receita", () => {
  assert.ok(ehBloqueioDoFirewall("<html><head><title>Request Rejected</title>"));
  assert.ok(!ehBloqueioDoFirewall('{"objetos":[]}'));
});
