# Vórtex Tributos

**Demonstração no ar:** https://vortex-tributos.vercel.app

**Quanto de CBS, IBS e Imposto Seletivo vai em cada venda, calculado pela calculadora oficial da Receita Federal.**

Em novembro de 2026 a Receita Federal publicou no GitHub, em código aberto (licença MIT, feito com o Serpro),
a calculadora da reforma tributária do consumo (LC 214/2025). Ela é uma API para programadores. O Vórtex
Tributos coloca uma tela de dono de negócio na frente dela:

- **Simular venda:** produto (NCM) ou serviço (NBS), classificação tributária, valor, cidade e data.
  Mostra CBS, IBS estadual, IBS municipal e Imposto Seletivo, a alíquota cheia e a com redução,
  o preço final ao cliente e a memória de cálculo da Receita.
- **Planilha:** sobe o catálogo inteiro em CSV e baixa de volta com o imposto de cada linha e o total.
- **Consultar classificação:** as mais de 200 classificações (cClassTrib) vigentes, com redução,
  crédito e notas fiscais em que valem. Busca por palavra ("saúde", "cesta básica").
- **XML da NF-e:** gera o grupo de tributação IBS/CBS pronto pra conferir com o emissor de notas.
- **Feito pra usar:** tema claro e escuro, celular, busca de cidade e de classificação por palavra, histórico das
  últimas simulações, link pra compartilhar uma simulação e aviso com nova tentativa quando a Receita pausa.
- **No Claude Code:** pergunte "quanto de imposto vai nessa planilha?" e ele calcula (veja `CLAUDE.md`).

O site **não tem regra de imposto própria**: toda conta é feita pela calculadora oficial. Assim, quando
a Receita atualiza tabelas e vigências, o site acompanha sozinho.

## Como instalar
Abra o Claude Code numa pasta vazia e cole o prompt do [PROMPT-DE-INSTALACAO.md](PROMPT-DE-INSTALACAO.md).
Detalhes e checklist em [INSTALACAO.md](INSTALACAO.md). Pra deixar com a cara da sua empresa: [PERSONALIZAR.md](PERSONALIZAR.md).

Na mão:
```bash
npm install
npm run dev          # http://localhost:5191
npm test             # regras (montar a operação, ler a resposta, CSV)
npm run calcular -- exemplos/catalogo.csv --uf MG --municipio 3131307 --data 2026-12-10
```

## Como funciona por dentro
```
navegador ──► /api/rtc?p=<rota>  (função da Vercel, api/rtc.js)
                 │  só deixa passar as rotas usadas, guarda as tabelas em cache por 6 h
                 ▼
          calculadora oficial da Receita
          (piloto da Receita, ou a sua: variável CALCULADORA_URL)
```
- `src/core.js`: monta a operação no formato da API e lê a resposta (sem rede, com testes em `tests/`).
- `src/main.js`: as telas. `src/api.js`: chamadas e cache no navegador.
- `api/_proxy.js`: o repasse até a calculadora (a da Receita não aceita chamada direta do navegador).
- `calculadora-propria/`: Dockerfile pra rodar a calculadora oficial no seu servidor.

## Limites que você precisa saber
- A **calculadora piloto** da Receita tem firewall: muitas chamadas seguidas bloqueiam o seu endereço por
  alguns minutos. O site manda a planilha em lotes de 200 itens por chamada, mas pra uso diário pesado
  instale a [calculadora própria](calculadora-propria/README.md).
- **2026** usa as alíquotas de referência cadastradas pela Receita. **De 2027 em diante** a calculadora
  exige que você informe as alíquotas (as definitivas dependem de resolução do Senado): o site preenche com
  as últimas publicadas e você pode mudar.
- Calcula o **regime regular**. Empresas do Simples Nacional têm uma calculadora própria da Receita
  ([calculadora-rtc-simples-nacional](https://github.com/ReceitaFederal/calculadora-rtc-simples-nacional)), ainda na versão 0.0.x.
- Mostra o **débito** de cada venda. O crédito das compras (a não cumulatividade) entra na apuração da empresa.
- É simulação para planejamento e precificação. Confirme com o seu contador antes de emitir nota.

## Créditos
Calculadora oficial: Receita Federal do Brasil e Serpro, [github.com/ReceitaFederal](https://github.com/ReceitaFederal) (MIT).
Interface: Grupo Vórtex (MIT). Veja [LICENSE](LICENSE).
