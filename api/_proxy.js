// Proxy até a calculadora oficial. O navegador não pode chamar a API da Receita direto
// (ela não libera CORS), então o site chama /api/rtc?p=<caminho> e esta função repassa.
// Usado pela Vercel (api/rtc.js) e pelo servidor local do Vite (vite.config.js).
import { API_PILOTO, caminhoLiberado, ehBloqueioDoFirewall } from "../src/core.js";

// CALCULADORA_URL: a sua própria instalação da calculadora oficial (ver calculadora-propria/).
// Sem ela, usa o ambiente piloto da Receita.
const BASE = () => (process.env.CALCULADORA_URL || API_PILOTO).replace(/\/+$/, "");
const LIMITE_CORPO = 2 * 1024 * 1024;

const json = (status, corpo, extra = {}) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json; charset=utf-8", ...extra } });

export async function proxy(request) {
  const url = new URL(request.url);
  const caminho = (url.searchParams.get("p") || "").replace(/^\/+/, "");
  if (!caminhoLiberado(caminho)) return json(400, { erro: "Caminho não permitido." });
  if (!["GET", "POST"].includes(request.method)) return json(405, { erro: "Método não permitido." });

  const repassar = new URLSearchParams(url.searchParams);
  repassar.delete("p");
  const destino = `${BASE()}/${caminho}${repassar.toString() ? "?" + repassar : ""}`;

  let corpo;
  if (request.method === "POST") {
    corpo = await request.text();
    if (corpo.length > LIMITE_CORPO) return json(413, { erro: "Operação grande demais. Divida a planilha em partes." });
  }

  let resp;
  try {
    resp = await fetch(destino, {
      method: request.method,
      headers: {
        accept: request.headers.get("accept") || "application/json, application/xml",
        ...(corpo !== undefined ? { "content-type": request.headers.get("content-type") || "application/json" } : {}),
      },
      body: corpo,
      signal: AbortSignal.timeout(25000),
    });
  } catch (e) {
    return json(502, { erro: "A calculadora não respondeu. Tente de novo em alguns segundos." });
  }

  const texto = await resp.text();
  if (ehBloqueioDoFirewall(texto)) {
    return json(429, {
      erro: "A calculadora piloto da Receita barrou por excesso de chamadas. Espere 1 a 2 minutos e tente de novo. Pra uso pesado, instale a calculadora oficial no seu servidor (veja calculadora-propria/).",
    });
  }

  const headers = { "content-type": resp.headers.get("content-type") || "application/json" };
  const aviso = resp.headers.get("x-warning-dados-simulados");
  if (aviso) headers["x-warning-dados-simulados"] = aviso;
  // Tabelas (dados abertos) mudam pouco: a Vercel guarda 6 h e evita bater na Receita a cada visita.
  if (request.method === "GET" && caminho.startsWith("dados-abertos/") && resp.ok) {
    headers["cache-control"] = "public, s-maxage=21600, stale-while-revalidate=86400";
  } else {
    headers["cache-control"] = "no-store";
  }
  return new Response(texto, { status: resp.status, headers });
}
