// Resposta REAL da calculadora oficial (versão 1.7.3, tabelas de 26/11/2026), gravada em 27/11/2026.
// Serve pra mostrar como o resultado aparece quando a calculadora está fora do ar. Nunca é usada
// como cálculo: a tela avisa que é um exemplo gravado.
export const exemplo = {
  gravadoEm: "2026-11-27",
  form: { natureza: "produto", codigo: "84713012", classe: "000001", valor: "1000", data: "2026-12-10", uf: "MG", municipio: "3131307", nomeMunicipio: "Ipatinga" },
  resposta: {
    objetos: [{
      nObj: 1, estadoItem: "CALCULADO",
      tribCalc: { IBSCBS: { CST: "000", cClassTrib: "000001",
        gIBSCBS: { vBC: "1000.00", gIBSUF: { pIBSUF: "0.05", vIBSUF: "0.50" }, gIBSMun: { pIBSMun: "0.05", vIBSMun: "0.50" }, vIBS: "1.00", gCBS: { pCBS: "11.20", vCBS: "112.00" } },
        memoriaCalculo: {
          cbs: "Operação de consumo com enquadramento legal em LC 214/2025, tributada conforme Tributação integral. A base de cálculo utilizada é de R$ 1.000,00, com alíquota de 11,20%.",
          ibsUF: "Operação de consumo com enquadramento legal em LC 214/2025, tributada conforme Tributação integral. A base de cálculo utilizada é de R$ 1.000,00, com alíquota de 0,05%.",
          ibsMun: "Operação de consumo com enquadramento legal em LC 214/2025, tributada conforme Tributação integral. A base de cálculo utilizada é de R$ 1.000,00, com alíquota de 0,05%.",
        } } },
    }],
    total: { tribCalc: { IBSCBSTot: { vBCIBSCBS: "1000.00", gIBS: { vIBS: "1.00" }, gCBS: { vCBS: "112.00" } } } },
  },
};

// Estados com o código do IBGE (não muda: não precisa buscar na Receita).
export const UFS = [
  ["AC", 12, "Acre"], ["AL", 27, "Alagoas"], ["AP", 16, "Amapá"], ["AM", 13, "Amazonas"], ["BA", 29, "Bahia"], ["CE", 23, "Ceará"],
  ["DF", 53, "Distrito Federal"], ["ES", 32, "Espírito Santo"], ["GO", 52, "Goiás"], ["MA", 21, "Maranhão"], ["MT", 51, "Mato Grosso"],
  ["MS", 50, "Mato Grosso do Sul"], ["MG", 31, "Minas Gerais"], ["PA", 15, "Pará"], ["PB", 25, "Paraíba"], ["PR", 41, "Paraná"],
  ["PE", 26, "Pernambuco"], ["PI", 22, "Piauí"], ["RJ", 33, "Rio de Janeiro"], ["RN", 24, "Rio Grande do Norte"], ["RS", 43, "Rio Grande do Sul"],
  ["RO", 11, "Rondônia"], ["RR", 14, "Roraima"], ["SC", 42, "Santa Catarina"], ["SP", 35, "São Paulo"], ["SE", 28, "Sergipe"], ["TO", 17, "Tocantins"],
].map(([sigla, codigo, nome]) => ({ sigla, codigo, nome }));
