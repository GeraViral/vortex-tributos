# Personalizar

Quase tudo fica em `src/config.js`:

| Campo | O que muda |
|---|---|
| `empresa` | Nome no topo do site |
| `logo` | Caminho da logo na pasta `public` (ex.: `"/logo.png"`). Vazio = ícone de % |
| `cor` | Cor principal (foco, seleção, gráficos). O lima dos botões é `--destaque` no `src/style.css` |
| `ufPadrao` / `municipioPadrao` | Estado e código IBGE da cidade que já vêm escolhidos. Ache o código em https://www.ibge.gov.br/explica/codigos-dos-municipios.php |
| `classificacoesFavoritas` | Botões de atalho no simulador (as classificações que a empresa mais usa) |
| `rodape` | Texto do rodapé |

## Ideias pra pedir ao Claude Code
- "Coloque um campo de custo e margem e mostre por quanto eu preciso vender pra manter a margem depois do imposto."
- "Salve as simulações no navegador e mostre um histórico."
- "Faça um modo pro meu cliente: link com o catálogo dele já carregado."
- "Compare o mesmo produto em todas as capitais."
- "Gere um PDF da simulação com a minha logo pra mandar pro cliente."

Antes de mexer, peça pra ele ler o `CLAUDE.md`: lá estão as regras (nunca calcular imposto por conta própria,
sempre pela calculadora oficial).
