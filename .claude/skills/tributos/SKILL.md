---
name: tributos
description: Calcula CBS, IBS e Imposto Seletivo (reforma tributária, LC 214/2025) de uma venda ou de uma planilha pela calculadora oficial da Receita Federal e explica em português simples. Use quando perguntarem "quanto de imposto vai nessa venda", "calcula o IBS e a CBS dessa planilha", "qual a classificação tributária de X", "como fica o preço com a reforma".
---

# Tributos (calculadora oficial da Receita)

Nunca calcule de cabeça nem invente código ou alíquota. Tudo sai da API (base no CLAUDE.md do projeto).

## Uma venda
1. Pegue: produto (NCM, 8 dígitos) ou serviço (NBS, 9 dígitos), classificação (cClassTrib, 6 dígitos), valor, cidade (código IBGE) e UF, data.
   - Não sabe o NCM/NBS? Peça a nota de compra ou o cadastro do produto; confira com `GET /dados-abertos/ncm?ncm=...&data=...`.
   - Não sabe a classificação? Busque em `GET /dados-abertos/classificacoes-tributarias/cbs-ibs?data=...` pelo assunto e mostre 2 ou 3 opções com a redução de cada uma. Quem escolhe é a pessoa (com o contador).
   - Código IBGE da cidade: `GET /dados-abertos/ufs/municipios?siglaUf=XX`.
2. Monte a operação (formato no CLAUDE.md). Data 2027+ exige `aliquotasNominais`: pergunte quais usar ou use as últimas de `aliquota-uniao/uf/municipio` avisando que é estimativa.
3. `POST /observabilidade/regime-geral` com curl (uma chamada só).
4. Responda: CBS, IBS estadual, IBS municipal, IS (se houver), total, % sobre o valor, preço final (valor + tributo, porque é "por fora"), a redução se houver, e a frase da memória de cálculo. Feche lembrando que é simulação e o contador confirma.

## Uma planilha
1. Garanta o CSV com `descricao;ncm;nbs;cClassTrib;valor;quantidade` (veja `exemplos/catalogo.csv`).
2. `npm run calcular -- arquivo.csv --uf UF --municipio IBGE --data AAAA-MM-DD`
3. Mostre o total e explique cada linha com erro (o erro da Receita vem na coluna `situacao`).

## Se der "Request Rejected" ou 429
É o firewall da calculadora piloto. Espere alguns minutos, não insista em loop. Pra uso pesado, sugira `calculadora-propria/README.md`.
