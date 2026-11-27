import { defineConfig } from "vite";
import { proxy } from "./api/_proxy.js";

// No computador, o próprio Vite responde /api/rtc com a mesma função da Vercel.
const apiLocal = {
  name: "api-local",
  configureServer(server) {
    server.middlewares.use("/api/rtc", async (req, res) => {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const request = new Request(`http://localhost${req.originalUrl}`, {
        method: req.method,
        headers: req.headers,
        body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks),
      });
      const resp = await proxy(request);
      res.statusCode = resp.status;
      resp.headers.forEach((v, k) => res.setHeader(k, v));
      res.end(Buffer.from(await resp.arrayBuffer()));
    });
  },
};

export default defineConfig({
  plugins: [apiLocal],
  server: { port: 5191 },
});
