import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import type { IncomingMessage, ServerResponse } from "node:http";

function netlifyAnalyzeDevPlugin(): Plugin {
  return {
    name: "netlify-analyze-dev-api",
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), "");
      for (const [key, value] of Object.entries(env)) {
        if (!(key in process.env)) {
          process.env[key] = value;
        }
      }

      server.middlewares.use(
        "/api/analyze",
        async (
          req: IncomingMessage & { originalUrl?: string },
          res: ServerResponse
        ) => {
          try {
            const chunks: Buffer[] = [];
            for await (const chunk of req) {
              chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
            }
            const body = Buffer.concat(chunks);

            const origin = `http://${req.headers.host ?? "localhost:5173"}`;
            const url = new URL(req.originalUrl ?? "/api/analyze", origin);

            const headers = new Headers();
            for (const [key, value] of Object.entries(req.headers)) {
              if (typeof value === "string") {
                headers.set(key, value);
              } else if (Array.isArray(value)) {
                headers.set(key, value.join(", "));
              }
            }

            const method = req.method ?? "GET";
            const webRequest = new Request(url, {
              method,
              headers,
              body: method === "GET" || method === "HEAD" ? undefined : body,
            });

            const mod = await server.ssrLoadModule(
              "/netlify/functions/analyze.ts"
            );
            const response: Response = await mod.default(webRequest);

            res.statusCode = response.status;
            response.headers.forEach((value, key) => {
              res.setHeader(key, value);
            });
            const responseBuffer = Buffer.from(await response.arrayBuffer());
            res.end(responseBuffer);
          } catch (error) {
            res.statusCode = 500;
            res.setHeader("Content-Type", "application/json");
            res.end(
              JSON.stringify({
                error: "Something went wrong. Please try again in a moment.",
                detail: error instanceof Error ? error.message : String(error),
              })
            );
          }
        }
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), netlifyAnalyzeDevPlugin()],
});
