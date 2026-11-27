// Cole no console do navegador (ou rode pelo Claude) com a tela em tamanho de celular.
// Lista o que quebra: rolagem lateral, botão/selo com texto em 2 linhas, texto cortado, alvo de toque pequeno.
(() => {
  const visivel = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; };
  const nome = (e) => `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}${e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : ""} "${(e.innerText || e.value || "").trim().replace(/\s+/g, " ").slice(0, 28)}"`;
  const aba = document.querySelector(".aba.on");
  const alvos = [...aba.querySelectorAll("button, .botao, .selo-mini, .chip-fixo, .trilha li, th, .res-num b, .res-preco strong, .res-total, .resumo b, label.solta strong"), ...document.querySelectorAll("#abas button, .topo-fim > *")].filter(visivel);
  const duasLinhas = [], cortado = [], pequeno = [], fora = [];
  for (const e of alvos) {
    const cs = getComputedStyle(e), r = e.getBoundingClientRect();
    const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.5;
    const range = document.createRange(); range.selectNodeContents(e);
    const linhas = new Set([...range.getClientRects()].filter((x) => x.width > 1).map((x) => Math.round(x.top / (lh * 0.6)))).size;
    const colunaDeProposito = cs.flexDirection === "column" || e.querySelector("small, .rec-nome, .combo-txt");
    if (linhas > 1 && !colunaDeProposito) duasLinhas.push(nome(e));
    if (e.scrollWidth > e.clientWidth + 1 && cs.overflow !== "visible" && cs.textOverflow !== "ellipsis") cortado.push(nome(e));
    if (r.right > innerWidth + 1 || r.left < -1) { if (!e.closest(".rolaveis, .trilha, .tabela-rolagem")) fora.push(nome(e) + " → " + Math.round(r.right)); }
    if (e.matches("button, .botao") && (r.height < 36 || r.width < 36) && !e.matches(".link, .dica, .combo-limpar, th button")) pequeno.push(nome(e) + ` ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  return { largura: innerWidth, rolagemLateral: document.documentElement.scrollWidth > innerWidth ? document.documentElement.scrollWidth : false, duasLinhas, cortado, fora, pequeno };
})();
