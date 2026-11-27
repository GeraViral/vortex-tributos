# Instalação

## O que precisa
- Node.js 20 ou mais novo e Git.
- Conta grátis no GitHub e na Vercel (pra colocar no ar).
- Nenhuma chave, nenhum banco de dados. A calculadora da Receita é pública.
- Opcional: Docker ou uma conta no Railway, se quiser a calculadora própria (sem limite de chamadas).

## Passo a passo
1. `git clone https://github.com/GeraViral/vortex-tributos.git` e `cd vortex-tributos`
2. `npm install`
3. `npm test` (tem que passar tudo)
4. `npm run dev` e abra http://localhost:5191
5. Personalize o `src/config.js` (veja PERSONALIZAR.md)
6. Suba pro seu GitHub e importe na Vercel:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - A pasta `api/` vira a função `/api/rtc` sozinha. Não precisa de variável de ambiente.
7. (Opcional) Calculadora própria: siga `calculadora-propria/README.md` e crie na Vercel a variável
   `CALCULADORA_URL` com o endereço dela terminando em `/api/calculadora`.

## Checklist antes de dizer que está pronto
- [ ] No topo aparece "Receita 1.x" com a bolinha verde (passe o mouse pra ver a data das tabelas).
- [ ] No celular: barra de navegação embaixo, nada estourando para o lado (inclusive o campo de data no iPhone) e, ao calcular com campo vazio, a tela vai até o campo que falta.
- [ ] Simulação de exemplo (NCM 84713012, classificação 000001, R$ 1.000) mostra CBS, IBS estadual e municipal.
- [ ] Uma classificação com redução (ex.: 200028, serviço de educação, NBS 122011200) mostra a alíquota cheia riscada e a reduzida.
- [ ] Combinação errada (ex.: NCM 02013000 com 200035) mostra o erro da Receita em português, sem travar.
- [ ] Data em 2027 abre os campos de alíquota, preenchidos.
- [ ] A planilha modelo calcula e o "Baixar resultado" abre certinho no Excel (acentos e vírgula decimal).
- [ ] "Gerar XML da NF-e" baixa o arquivo.
- [ ] No endereço da Vercel, a simulação funciona igual.

## Problemas comuns
| Sintoma | Causa | O que fazer |
|---|---|---|
| "barrou por excesso de chamadas" | Firewall da calculadora piloto | Espere alguns minutos. Pra uso pesado, calculadora própria |
| "Calculadora fora do ar" no topo | A piloto da Receita caiu ou a sua `CALCULADORA_URL` está errada | Abra `<CALCULADORA_URL>/dados-abertos/versao` no navegador |
| "NCM não vinculada" | A classificação não vale para esse produto | Aba Consultar: veja em "Vale para" e escolha outra |
| Excel abre tudo numa coluna | Separador | Use Dados → De Texto/CSV e escolha ponto e vírgula |
