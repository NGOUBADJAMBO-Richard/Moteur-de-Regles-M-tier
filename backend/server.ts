import { createServer } from "node:http";
import { evaluateRule, type Rule } from "../src/rulesEngine.js";

const port = Number(process.env.PORT ?? 3001);

const server = createServer(async (request, response) => {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (request.method === "OPTIONS") {
    response.writeHead(204);
    response.end();
    return;
  }

  if (request.method === "GET" && request.url === "/api/health") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ ok: true }));
    return;
  }

  if (request.method !== "POST" || request.url !== "/api/evaluate") {
    response.writeHead(404, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: "Route introuvable." }));
    return;
  }

  try {
    const body = await readJsonBody(request);
    const data = body.data;
    const rule = body.rule as Rule;

    if (data === undefined || rule === undefined) {
      response.writeHead(400, { "Content-Type": "application/json" });
      response.end(
        JSON.stringify({ error: "Les champs data et rule sont obligatoires." }),
      );
      return;
    }

    const evaluation = evaluateRule(data, rule);
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify(evaluation));
  } catch (error) {
    response.writeHead(400, { "Content-Type": "application/json" });
    response.end(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Requête invalide.",
      }),
    );
  }
});

server.listen(port, () => {
  console.log(`Backend règles métier disponible sur http://localhost:${port}`);
});

async function readJsonBody(
  request: NodeJS.ReadableStream,
): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];

  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  const rawBody = Buffer.concat(chunks).toString("utf-8");

  if (!rawBody.trim()) {
    return {};
  }

  return JSON.parse(rawBody) as Record<string, unknown>;
}
