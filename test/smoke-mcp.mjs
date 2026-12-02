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
