# CLAUDE.md · Vórtex Tributos

Calculadora da reforma tributária do consumo (CBS, IBS e Imposto Seletivo, LC 214/2025) pra dono de negócio,
em cima da calculadora oficial da Receita Federal (github.com/ReceitaFederal/calculadora-rtc-regime-regular, MIT).
Vite + JS puro, sem banco, sem chave. Fale em português simples: quem usa é dono de negócio.

## Regra de ouro
**Nunca calcule imposto por conta própria nem invente alíquota, NCM, NBS ou cClassTrib.** Todo número sai da
calculadora oficial. Se a pessoa perguntar "quanto de imposto vai em X", chame a API (abaixo) e mostre o
resultado com a memória de cálculo. Se não souber a classificação, consulte os dados abertos e mostre as
opções; quem decide é a pessoa com o contador.

## Arquivos
| Arquivo | O que é |
|---|---|
| `src/core.js` | Regras puras: `montarOperacao`, `lerResposta`, `lerCSV`, `gerarCSV`. Tem testes (`npm test`) |
| `src/main.js` | Casca: marca, abas, situação da calculadora (faixa de pausa com nova tentativa) |
| `src/simular.js` | Tela Simular: formulário, resultado, histórico (localStorage), link compartilhável (`#s=`) |
| `src/planilha.js` | Tela Planilha: soltar CSV, lotes, filtros, ordenação, baixar |
| `src/consultar.js` + `src/classes.js` | Tela Classificações: busca, grupos (imposto cheio, redução, zero...) e selos |
| `src/ui.js` | Peças: campo com busca (combobox acessível), máscaras, ícones, toast |
| `src/style.css` | Visual. Tokens no topo. Tema único, claro. Paleta: Ink `#0b0f14`, Navy `#0b1a5c`, Royal `#2f5bff` (`--cor`), Lime `#d4f53c` (`--destaque`, só no que pede clique) |
| `src/api.js` | Chamadas ao proxy e cache no navegador. Municípios vêm do IBGE; se a Receita cair, usa a última cópia |
| `src/dados/` | Estados (fixo), exemplo gravado e cópia de reserva das classificações (com data na tela) |
| `src/config.js` | Personalização (empresa, logo, cor, cidade padrão, atalhos) |
| `api/_proxy.js` + `api/rtc.js` | Função da Vercel `/api/rtc?p=<rota>`; o Vite usa a mesma no `npm run dev` |
| `scripts/calcular.mjs` | Calcula um CSV pela linha de comando |
| `calculadora-propria/` | Dockerfile da calculadora oficial pra rodar no servidor do usuário |

## A API (pra responder perguntas)
Base: `$CALCULADORA_URL` ou `https://piloto-cbs.tributos.gov.br/servico/calculadora-consumo/api/calculadora`.
A piloto tem firewall: **no máximo umas poucas chamadas seguidas**, junte itens numa operação só.

- Calcular (erros por item, não derruba o resto): `POST /observabilidade/regime-geral`
  ```json
  {"id":"x","versao":"1.0.0","dhFatoGerador":"2026-12-10T12:00:00-03:00","municipio":3131307,"uf":"MG",
   "itens":[{"numero":1,"ncm":"84713012","cst":"000","cClassTrib":"000001","baseCalculo":1000.00,"quantidade":1,"unidade":"UN"}]}
  ```
  Serviço usa `"nbs"` (9 dígitos) no lugar de `"ncm"` (8). `cst` = 3 primeiros dígitos do `cClassTrib`.
  **A partir de 2027** cada item precisa de `"aliquotasNominais":{"cbs":..,"ibsEstadual":..,"ibsMunicipal":..}`; antes disso é proibido.
  Veja `estadoItem` de cada objeto: `CALCULADO`, `CALCULO_SIMULADO`, `INCONSISTENCIA_ENTRADA`, `NAO_IMPLEMENTADO`, `FALHA_TECNICA`.
- Pra gerar XML: `POST /regime-geral` (mesma entrada, falha inteira no 1º erro) e mande a resposta pra `POST /xml/generate?tipo=nfe`.
- Dados abertos (sempre com `data=AAAA-MM-DD`): `/dados-abertos/classificacoes-tributarias/cbs-ibs`,
  `/dados-abertos/classificacoes-tributarias/cbs-ibs/class-trib/{cClassTrib}`, `/dados-abertos/ncm?ncm=`, `/dados-abertos/nbs?nbs=`,
  `/dados-abertos/ufs`, `/dados-abertos/ufs/municipios?siglaUf=`, `/dados-abertos/aliquota-uniao`, `/aliquota-uf?codigoUf=`,
  `/aliquota-municipio?codigoMunicipio=`, `/dados-abertos/versao`.
- Planilha: `npm run calcular -- arquivo.csv --uf UF --municipio IBGE --data AAAA-MM-DD [--cbs --ibs-uf --ibs-mun]`.

A skill `.claude/skills/tributos` tem o passo a passo pra essas perguntas.

## Regras de código
- Toda regra nova de montagem/leitura vai em `src/core.js` com teste em `tests/`.
- O proxy só libera as rotas de `CAMINHOS_LIBERADOS` (core.js). Rota nova da API: acrescente lá e no teste.
- Não mande item por item para a piloto: lote de até 200 itens por chamada, 1,5 s entre lotes.
- Economize chamadas à Receita: nada de calcular a cada tecla, nada de buscar na Receita o que dá pra ter local (estados) ou no IBGE (municípios).
- Não use a View Transitions API (testada e tirada: a transição ficava presa em aba com desenho atrasado). Elemento `position: fixed` não pode ficar dentro de pai com `backdrop-filter`.
- **Um tema só, claro.** Não existe tema escuro (foi tirado: ficava ruim no celular). Não use `light-dark()` nem `prefers-color-scheme`.
- **Sem degradê**, em texto ou fundo (decisão de produto): cores chapadas. `grep -c gradient src/style.css` tem que dar 0.
- Título de tela: uma cor só e uma fonte só. O destaque (`<em>`) muda apenas o peso: resto em peso normal, palavra-chave em negrito. Nada de palavra colorida. E nada de rosa em lugar nenhum.
- Cards são de vidro (`--cartao` translúcido + `--vidro-desfoque`) e precisam se destacar do fundo (fundo da página mais escuro que o card, sem pontilhado).
- Celular: nenhum botão ou rótulo quebra em duas linhas, tabela vira lista de cartões, alvos de toque com 40 px ou mais, campos com fonte de 16 px (o iPhone não dá zoom). Campo `type="date"` precisa de `appearance: none` e `min-width: 0`, senão estoura a tela no Safari do iPhone. Erro de validação leva a pessoa até o campo e aparece no próprio campo (`data-erro`). Conferir em 390, 375 e 320 px; `scripts/auditar-celular.js` ajuda. Grade de uma coluna é sempre `minmax(0, 1fr)`.
- Todo estado tem tela: vazio, carregando, erro da Receita (em português), calculadora em pausa. Celular conferido a cada mudança visual.
- Nada de chave ou dado do cliente em log. O proxy não guarda nada.
- Texto da interface em português do Brasil, sem jargão sem explicação (CBS "federal, substitui PIS e Cofins" etc.).
