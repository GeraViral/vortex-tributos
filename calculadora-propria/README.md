# Calculadora própria (opcional)

O site já funciona sem isto: ele usa a **calculadora piloto** que a Receita deixa no ar
(`piloto-cbs.tributos.gov.br`). Ela é ótima pra testar, mas tem um firewall que bloqueia por alguns
minutos quem faz muitas chamadas seguidas. Se a sua empresa (ou o seu cliente) vai calcular todo dia,
rode a **mesma calculadora oficial** no seu servidor. O cálculo é idêntico, porque é o mesmo código.

## Opção 1: Railway (mais simples)
1. Crie uma conta em railway.com (cobra pelo uso de memória e processador; confira o preço atual no site antes de ligar).
2. New Project → Deploy from GitHub repo → escolha o seu repositório do Vórtex Tributos.
3. Em Settings → Root Directory, coloque `calculadora-propria`. O Railway acha o `Dockerfile` sozinho.
4. Em Settings → Networking, clique em Generate Domain (porta 8080).
5. Abra `https://SEU-ENDERECO/api/calculadora/dados-abertos/versao`: tem que aparecer a versão.
6. Na Vercel do site, crie a variável `CALCULADORA_URL` = `https://SEU-ENDERECO/api/calculadora` e faça Redeploy.

## Opção 2: no seu computador (Docker)
```bash
docker build -t calculadora-rtc calculadora-propria
docker run -p 8080:8080 calculadora-rtc
```
Depois rode o site com `CALCULADORA_URL=http://localhost:8080/api/calculadora npm run dev`.

## Opção 3: no seu computador sem Docker
Precisa do Java 25. Siga o README oficial: https://github.com/ReceitaFederal/calculadora-rtc-regime-regular
(gerar o banco com o Flyway e subir com o perfil `offline`).

## Quanto de máquina
O primeiro build demora alguns minutos (baixa o Maven e gera o banco de tabelas). Rodando, a calculadora
usa em torno de 512 MB a 1 GB de memória.

## Manter atualizado
A Receita publica versão nova com frequência (tabelas, vigências, correções de arredondamento). Acompanhe
o CHANGELOG do repositório oficial e refaça o deploy. A tela "Como funciona" do site mostra a versão em uso.
