# Documento de Arquitetura — Calculadora de Rescisão CLT (app do ChatGPT)

> v1.0 · 02/12/2026 (BRT) · Repositório: github.com/igorferreira/rescisao-clt-chatgpt
> App MCP (Apps SDK) que calcula verbas rescisórias CLT dentro da conversa do ChatGPT.

## 1. Visão geral

Sistema **serverless e stateless**: um servidor MCP exposto em HTTPS que o ChatGPT
descobre e chama no meio da conversa. Uma única tool (`calcular_rescisao`) executa
o cálculo e devolve o resultado em DUAS formas do mesmo payload — texto markdown
(fallback universal) e `structuredContent` (JSON que alimenta o widget visual).

```
┌─────────────────────────── ChatGPT ───────────────────────────┐
│  usuário: "fui demitido sem justa causa, quanto recebo?"      │
│                                                               │
│  ┌─── conversa (texto) ───┐   ┌── widget (iframe sandbox) ──┐  │
│  │ resposta em markdown   │   │ card do total + verbas +    │  │
│  │ com os mesmos números  │   │ botões de variação          │  │
│  └───────────▲────────────┘   └────────────▲────────────────┘  │
└──────────────│─────────────────────────────│───────────────────┘
               │ tools/call                  │ structuredContent
               ▼                             ▼
   ╔══════════════════════ MCP server (HTTPS, stateless) ═══════════════╗
   ║  Streamable HTTP  ·  POST /mcp  ·  GET /health                     ║
   ║                                                                    ║
   ║  ┌──────────────┐   ┌───────────────────┐   ┌──────────────────┐   ║
   ║  │ tool         │   │ recurso widget    │   │ middleware        │   ║
   ║  │ calcular_    │──▶│ ui://widget/      │   │ Origin allowlist  │   ║
   ║  │ rescisao     │   │ rescisao-clt.html │   │ (DNS-rebinding)   │   ║
   ║  └──────┬───────┘   └───────────────────┘   └──────────────────┘   ║
   ║         ▼                                                          ║
   ║  ┌──────────────────────────────────────────────┐                  ║
   ║  │ src/calculo.js — módulo puro de verbas CLT   │                  ║
   ║  │ (centavos inteiros, zero dependência, testado)│                 ║
   ║  └──────────────────────────────────────────────┘                  ║
   ╚════════════════════════════════════════════════════════════════════╝
                               │
                        deploy Vercel (api/index.js, maxDuration 30s)
```

## 2. Componentes

| Componente | Arquivo | Responsabilidade |
|---|---|---|
| Módulo de cálculo | `src/calculo.js` | Toda regra CLT. Função pura `calcularRescisao(entrada) → resultado`. Aritmética em centavos inteiros (nunca float). Sem I/O, sem dependência. |
| Servidor MCP | `src/server.js` | Registro da tool + do recurso de widget; transporte Streamable HTTP stateless; allowlist de Origin; erros amigáveis em PT-BR. |
| Widget | `src/widget.js` | HTML/JS inline (zero build) renderizado em iframe sandbox. Lê `window.openai.toolOutput.structuredContent`, re-chama a tool via `window.openai.callTool`. |
| Handler serverless | `api/index.js` | `export default app` — ponto de entrada Vercel. |
| Testes | `test/` | 14 unitários (`node --test`, fixtures centavo a centavo) + smoke ponta a ponta com o client MCP oficial. |

## 3. Fluxo de dados

1. Usuário pergunta na conversa; o ChatGPT casa a intenção com a `description` da tool (SEO PT-BR).
2. ChatGPT → `tools/call calcular_rescisao` com salário, datas, motivo e flags opcionais.
3. `calculo.js` valida (Zod nos tipos; validações de domínio na função) e calcula.
4. Resposta: `content[0].text` (markdown legível) + `structuredContent` (mesmos centavos) + `_meta.ui.outputTemplate → ui://widget/rescisao-clt.html`.
5. O ChatGPT busca o recurso do widget (`resources/read`) e renderiza o iframe com o `structuredContent` injetado.
6. Botões do widget re-chamam a tool com `args_base` (dados originais) variando só motivo ou tipo de aviso.

**Fonte única da verdade numérica:** o objeto retornado por `calcularRescisao()`.
Texto e widget NUNCA recalculam — ambos apenas formatam os mesmos centavos (CA8).

## 4. Contratos

- **Entrada da tool** (schema Zod): `salario_bruto` (número > 0, reais) · `data_admissao` · `data_demissao` (AAAA-MM-DD) · `motivo` (`sem_justa_causa` | `pedido_demissao`) · opcionais: `fgts_saldo` (torna a multa exata), `ferias_vencidas_nao_quitadas`, `aviso` (`indenizado` | `trabalhado`).
- **Saída (`structuredContent`)**: `motivo`, `aviso`, `salario_base_centavos`, `dias_aviso`, `projecao_fim_contrato`, `avos_decimo`, `avos_ferias_proporcionais`, `verbas[]` (`verba`, `base`, `centavos`, `condicional`), `totais` (verbas TRCT, depósito FGTS, multa 40% + flag estimada, total geral bruto), `avisos[]` (avisos legais) e `args_base` (eco da entrada p/ variações).
- **Recurso do widget**: `ui://widget/rescisao-clt.html`, mimeType `text/html+skybridge`, HTML inline.

Detalhe campo a campo em `docs/ESPECIFICACAO-TECNICA.md`.

## 5. Decisões de arquitetura (ADR resumido)

| # | Decisão | Justificativa |
|---|---|---|
| A1 | JavaScript ESM puro, zero build-step | Cold start mínimo em serverless; `node --test` nativo; diff legível no GitHub |
| A2 | MCP SDK oficial + Streamable HTTP stateless | Padrão exigido pelo ChatGPT; 1 transport por requisição escala em serverless |
| A3 | Centavos inteiros + arredondamento no total da verba | Float erra centavo; truncar o dia antes de multiplicar acumula perda (bug real corrigido na rodada 2) |
| A4 | Módulo de cálculo isolado do framework | Testável sem HTTP, portável, reutilizável |
| A5 | Texto E structuredContent na mesma resposta | Fallback universal + widget visual sem duplicar lógica (CA8) |
| A6 | Vanilla JS inline no widget | Card estático não justifica React/build; consistente com A1 |
| A7 | Origin allowlist (DNS-rebinding) | Exigência de review do Apps SDK; clientes MCP sem Origin passam |
| A8 | Regras CLT genéricas (Lei 12.506/2011) | Casos particulares (ex.: CCT FEAAC 39 dias) NÃO entram no app público |

## 6. Segurança

- Zero segredos no repo; app não persiste dados de usuário (stateless total).
- Origin fora da allowlist → 403; `GET/DELETE /mcp` → 405.
- Entrada validada em duas camadas (Zod + domínio); erros retornam `{isError: true}` com mensagem PT-BR.
- Aviso legal embutido no texto E no widget: estimativa ≠ TRCT.

## 7. Limitações conhecidas (MVP)

- Fora de escopo: justa causa, contrato determinado, acordo 484-A, INSS/IRRF, consignados, upload de holerite, autenticação, persistência, cobrança.
- Multa de 40% é estimada sem `fgts_saldo` informado.
- CA6 (renderização real no ChatGPT) depende do modo dev na conta do Igor.

## 8. Evolução

- Fase 003: publicação no diretório do ChatGPT (verificação de conta OpenAI — ação do Igor).
- Fase 004: post LinkedIn + CV (portfólio). Landing própria só se o post engajar (D8).
