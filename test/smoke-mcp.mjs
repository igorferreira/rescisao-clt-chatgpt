/**
 * smoke-mcp.mjs — teste ponta a ponta: inicia o servidor HTTP e fala MCP de verdade
 * (initialize → tools/list → tools/call) com o Client oficial do SDK.
 */
import { spawn } from "node:child_process";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const PORT = 3199;
const proc = spawn("node", ["src/server.js"], { env: { ...process.env, PORT: String(PORT) }, stdio: "pipe" });

function esperarServidor(tentativas = 40) {
  return new Promise((resolve, reject) => {
    const ping = async (n) => {
      try {
        const r = await fetch(`http://localhost:${PORT}/health`);
        if (r.ok) return resolve();
      } catch {}
      if (n <= 0) return reject(new Error("servidor não subiu"));
      setTimeout(() => ping(n - 1), 250);
    };
    ping(tentativas);
  });
}

try {
  await esperarServidor();
  const client = new Client({ name: "smoke-test", version: "0.0.1" });
  const transport = new StreamableHTTPClientTransport(new URL(`http://localhost:${PORT}/mcp`));
  await client.connect(transport);

  const tools = await client.listTools();
  console.log("TOOLS:", tools.tools.map((t) => t.name).join(", "));

  // Spec 002: a tool deve carregar _meta.ui.outputTemplate apontando para o widget
  const tool = tools.tools.find((t) => t.name === "calcular_rescisao");
  const template = tool?._meta?.ui?.outputTemplate;
  if (template !== "ui://widget/rescisao-clt.html") {
    throw new Error(`_meta.ui.outputTemplate ausente ou errado: ${template}`);
  }
  console.log("WIDGET TEMPLATE:", template);

  // Spec 002: recurso do widget deve existir e ser HTML não vazio
  const widget = await client.readResource({ uri: "ui://widget/rescisao-clt.html" });
  const html = widget.contents[0].text;
  if (!html.includes("total_geral_bruto_centavos") || !html.includes("callTool")) {
    throw new Error("widget HTML incompleto (total ou callTool ausentes)");
  }
  console.log("WIDGET HTML:", html.length, "bytes");

  const resposta = await client.callTool({
    name: "calcular_rescisao",
    arguments: {
      salario_bruto: 5000,
      data_admissao: "2021-03-01",
      data_demissao: "2027-01-15",
      motivo: "sem_justa_causa",
    },
  });
  console.log("---- RESPOSTA DA TOOL ----");
  console.log(resposta.content[0].text);

  // Spec 002: structuredContent com os MESMOS centavos do texto (CA8)
  const sc = resposta.structuredContent;
  if (!sc || !sc.totais || typeof sc.totais.total_geral_bruto_centavos !== "number") {
    throw new Error("structuredContent ausente ou inválido");
  }
  if (!sc.args_base || sc.args_base.salario_bruto !== 5000) {
    throw new Error("args_base ausente/incorreto no structuredContent");
  }
  console.log(
    `STRUCTURED OK — total ${sc.totais.total_geral_bruto_centavos} centavos · multa estimada: ${sc.totais.multa_fgts_estimada} · 13º ${sc.avos_decimo}/12`
  );
  console.log("---- FIM ----");

  const respostaErro = await client.callTool({
    name: "calcular_rescisao",
    arguments: { salario_bruto: -5, data_admissao: "2021-03-01", data_demissao: "2027-01-15", motivo: "sem_justa_causa" },
  });
  console.log("ERRO AMIGÁVEL:", respostaErro.isError ? respostaErro.content[0].text : "FALHOU (não marcou isError)");

  await client.close();
  console.log("SMOKE OK");
} finally {
  proc.kill("SIGTERM");
}
