# Prompt de instalação (Claude Code)

Abra o Claude Code (aba **Code** do app do Claude) numa **pasta vazia** do seu computador e cole o texto abaixo inteiro.

```text
Quero instalar o Vórtex Tributos, uma calculadora da reforma tributária (CBS, IBS e Imposto Seletivo) que usa a calculadora oficial da Receita Federal, e deixar com a cara da minha empresa.
O código está em https://github.com/matheustillimt-tech/vortex-tributos (licença MIT).

Faça comigo, um passo de cada vez, sempre esperando eu confirmar antes de seguir:

1. Confira se tenho Node.js 20 ou mais novo e Git instalados. Se faltar algum, instale (no Mac use o Homebrew; no Windows, o instalador oficial) e me explique em uma frase o que é cada um.
2. Baixe o código nesta pasta com: git clone https://github.com/matheustillimt-tech/vortex-tributos.git . e rode npm install e npm test.
3. Rode npm run dev, abra http://localhost:5191 no meu navegador e faça comigo uma simulação de exemplo (NCM 84713012, classificação 000001, R$ 1.000, na minha cidade). Explique o resultado em linguagem simples: o que é CBS, IBS estadual, IBS municipal e por que o preço final é o valor mais o tributo.
4. Personalize: leia o PERSONALIZAR.md e o src/config.js e me pergunte, UMA pergunta por vez: nome da empresa, se tenho logo (se tiver, peça pra eu colocar o arquivo na pasta public), a cor da marca, o estado e a cidade onde emito as notas, e as classificações que eu mais uso (se eu não souber, me ajude a achar na aba Consultar classificação a partir do que eu vendo). Depois de cada resposta, atualize o src/config.js e me mostre no navegador.
5. Pergunte se eu tenho uma planilha dos meus produtos ou serviços. Se tiver, ajude a montar o CSV no formato do exemplos/catalogo.csv (descricao, ncm ou nbs, cClassTrib, valor), calcule com npm run calcular e me mostre o total e as linhas com erro, explicando cada erro.
6. Quando eu aprovar, publique na internet: crie o repositório no MEU GitHub (gh repo create, privado se eu preferir) e me guie pra importar na Vercel (Framework: Vite, build "npm run build", pasta "dist"). Me dê o link no final e teste uma simulação nele.
7. Me explique o limite da calculadora piloto da Receita (bloqueia por alguns minutos quem faz muitas chamadas) e pergunte se eu quero instalar a calculadora própria agora (calculadora-propria/README.md) ou deixar pra depois.
8. Rode o checklist do INSTALACAO.md comigo antes de considerar pronto.

Regras: nunca me peça senha ou chave no chat. Se precisar logar em algum serviço (GitHub, Vercel, Railway), rode o comando de login no terminal e deixe eu fazer. Antes de qualquer coisa que gere custo, me avise e espere o meu ok. Explique os termos técnicos em linguagem simples. Lembre que o resultado é simulação: o contador confirma antes de emitir nota.
```
