/**
 * server.js — servidor MCP da "Calculadora de Rescisão CLT" para o ChatGPT (Apps SDK).
 * Transporte: Streamable HTTP (rota /mcp), stateless, pronto para serverless.
 */
import express from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import { calcularRescisao, formatarBRL } from "./calculo.js";
import WIDGET_HTML from "./widget.js";

const PORT = process.env.PORT || 3000;

function criarServidor() {
  const server = new McpServer({
    name: "calculadora-rescisao-clt",
    version: "0.1.0",
  });

  // Widget visual (spec 002): recurso ui:// servido como HTML inline (Apps SDK)
  server.registerResource(
    "rescisao-clt-widget",
    "ui://widget/rescisao-clt.html",
    { mimeType: "text/html+skybridge" },
    async () => ({
      contents: [
        { uri: "ui://widget/rescisao-clt.html", mimeType: "text/html+skybridge", text: WIDGET_HTML },
      ],
    })
  );

  server.registerTool(
    "calcular_rescisao",
    {
      title: "Calculadora de Rescisão CLT",
      description:
        "Calcula quanto o trabalhador vai receber na demissão (rescisão CLT). " +
        "Use quando a pessoa perguntar: 'quanto vou receber se for demitido', " +
        "'calcular rescisão', 'verbas rescisórias', 'multa do FGTS', 'aviso prévio', " +
        "'13º proporcional', 'férias proporcionais', 'fui demitido sem justa causa' " +
        "ou 'pedi demissão, quanto recebo'. Retorna cada verba com base de cálculo, " +
        "totais em reais e avisos legais, em português do Brasil.",
      inputSchema: {
        salario_bruto: z.number().positive().max(1e9).describe("Salário mensal bruto em reais (ex.: 3500.00)"),
        data_admissao: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Data de admissão no formato AAAA-MM-DD"),
        data_demissao: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Data de demissão (último dia trabalhado) no formato AAAA-MM-DD"),
        motivo: z.enum(["sem_justa_causa", "pedido_demissao"]).describe("Motivo do desligamento"),
        fgts_saldo: z.number().nonnegative().max(1e9).optional().describe("Saldo atual do FGTS em reais, se conhecido (torna a multa de 40% exata em vez de estimada)"),
        ferias_vencidas_nao_quitadas: z.boolean().optional().describe("True se existe período aquisitivo anterior inteiro não quitado (férias vencidas em aberto)"),
        aviso: z.enum(["indenizado", "trabalhado"]).optional().describe("Tipo de aviso prévio (padrão: indenizado, no caso de demissão sem justa causa)"),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
      _meta: { ui: { outputTemplate: "ui://widget/rescisao-clt.html" } },
    },
    async (entrada) => {
      let resultado;
      try {
        resultado = calcularRescisao(entrada);
      } catch (erro) {
        return {
          content: [{ type: "text", text: `Não consegui calcular: ${erro.message}` }],
          isError: true,
        };
      }

      const linhas = resultado.verbas.map(
        (v) =>
          `- ${v.verba}${v.condicional ? " (condicional — confirme no TRCT)" : ""}: ${formatarBRL(v.centavos)} (${v.base})`
      );
      const t = resultado.totais;
      const texto = [
        "**Estimativa de rescisão CLT**",
        "",
        ...linhas,
        "",
        `**Total das verbas (TRCT): ${formatarBRL(t.verbas_trct_centavos)}**`,
        "",
        `Multa de 40% do FGTS${t.multa_fgts_estimada ? " (estimada)" : ""}: ${formatarBRL(t.multa_fgts_40_centavos)}`,
        `**Total geral bruto: ${formatarBRL(t.total_geral_bruto_centavos)}**`,
        "",
        ...resultado.avisos.map((a) => `ℹ️ ${a}`),
      ].filter((l) => l !== "").join("\n");

      const structuredContent = {
        ...resultado,
        // args_base: dados originais para os botões de variação do widget
        args_base: {
          salario_bruto: entrada.salario_bruto,
          data_admissao: entrada.data_admissao,
          data_demissao: entrada.data_demissao,
          motivo: entrada.motivo,
          ...(entrada.fgts_saldo !== undefined ? { fgts_saldo: entrada.fgts_saldo } : {}),
          ...(entrada.ferias_vencidas_nao_quitadas !== undefined
            ? { ferias_vencidas_nao_quitadas: entrada.ferias_vencidas_nao_quitadas }
            : {}),
          ...(entrada.aviso !== undefined ? { aviso: entrada.aviso } : {}),
        },
      };

      return {
        content: [{ type: "text", text: texto }],
        structuredContent,
      };
    }
  );

  return server;
}

const app = express();
// Corpo limitado (defesa contra payload gigante / DoS)
app.use(express.json({ limit: "100kb" }));

// Rate limit simples por IP (defesa contra abuso em serverless — cada instância conta localmente)
const RATE_LIMIT = 30; // req/min por IP
const janelaPorIp = new Map();
setInterval(() => janelaPorIp.clear(), 60_000).unref();
app.use((req, res, next) => {
  const ip = req.ip || req.socket?.remoteAddress || "?";
  const n = (janelaPorIp.get(ip) || 0) + 1;
  janelaPorIp.set(ip, n);
  if (n > RATE_LIMIT) {
    return res.status(429).json({ jsonrpc: "2.0", error: { code: -32002, message: "Muitas requisições — tente novamente em instantes" }, id: null });
  }
  next();
});

// Proteção DNS-rebinding (recomendação oficial do Apps SDK):
// requisições de navegador com Origin fora da allowlist são rejeitadas.
// Clientes MCP oficiais (sem navegador) não enviam Origin e passam direto.
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS ||
  "http://localhost:3000,https://chatgpt.com,https://ab.chatgpt.com")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && !ALLOWED_ORIGINS.includes(origin)) {
    return res.status(403).json({ jsonrpc: "2.0", error: { code: -32001, message: "Origin não permitida" }, id: null });
  }
  next();
});

// Stateless: nova transport por requisição (padrão oficial para serverless)
app.post("/mcp", async (req, res) => {
  try {
    const corpo = req.body ?? {};
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on("close", () => transport.close());
    await criarServidor().connect(transport);
    await transport.handleRequest(req, res, corpo);
  } catch (erro) {
    console.error("Erro MCP:", erro);
    if (!res.headersSent) {
      res.status(500).json({ jsonrpc: "2.0", error: { code: -32603, message: "Erro interno" }, id: null });
    }
  }
});

// GET/DELETE não suportados no modo stateless sem sessão
app.get("/mcp", (_req, res) => res.status(405).json({ error: "Method Not Allowed" }));
app.delete("/mcp", (_req, res) => res.status(405).json({ error: "Method Not Allowed" }));

app.get("/health", (_req, res) => res.json({ ok: true, app: "calculadora-rescisao-clt" }));

if (!process.env.VERCEL) {
  app.listen(PORT, () => console.log(`Calculadora de Rescisão CLT — MCP em http://localhost:${PORT}/mcp`));
}

export default app;
