// Função da Vercel: /api/rtc?p=<caminho da calculadora>
import { proxy } from "./_proxy.js";

export const GET = (request) => proxy(request);
export const POST = (request) => proxy(request);
