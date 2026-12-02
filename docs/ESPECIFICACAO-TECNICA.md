# Especificação Técnica — Calculadora de Rescisão CLT

> v1.0 · 02/12/2026 (BRT) · Complementa `docs/ARQUITETURA.md`. Fonte da verdade: `src/calculo.js` + testes.

## 1. Interface da tool `calcular_rescisao`

### 1.1 Entrada (schema Zod)

| Campo | Tipo | Obrigatório | Regra |
|---|---|---|---|
| `salario_bruto` | number | sim | > 0; reais; converte p/ centavos com half-up (`brlParaCentavos`) |
| `data_admissao` | string | sim | `AAAA-MM-DD`; validada como data real |
| `data_demissao` | string | sim | `AAAA-MM-DD`; ≥ admissão; último dia trabalhado |
| `motivo` | enum | sim | `sem_justa_causa` \| `pedido_demissao` |
| `fgts_saldo` | number | não | ≥ 0; saldo atual do FGTS (multa 40% vira exata) |
| `ferias_vencidas_nao_quitadas` | boolean | não | true → férias vencidas + 1/3 entram |
| `aviso` | enum | não | `indenizado` (padrão) \| `trabalhado`; só aplica em sem justa causa |

Erros de domínio (data inválida, demissão < admissão) → `{ isError: true, content: [mensagem PT-BR] }`.
Erros de tipo → erro padrão do SDK (-32602).

### 1.2 Saída — `structuredContent` (shape exato)

```jsonc
{
  "motivo": "sem_justa_causa",
  "aviso": "indenizado",                    // pedido_demissao força "trabalhado"
  "salario_base_centavos": 500000,
  "dias_aviso": 45,                          // 0 em pedido de demissão
  "projecao_fim_contrato": "2027-03-01",     // fim projetado pelo aviso indenizado
  "avos_decimo": 2,                          // 0–12, ano da demissão (com projeção)
  "avos_ferias_proporcionais": 12,           // 0–12, período aquisitivo vigente
  "verbas": [
    { "verba": "Saldo de salário", "base": "15 dias × R$ 5.000,00/30", "centavos": 250000, "condicional": false },
    { "verba": "Aviso prévio indenizado", "base": "45 dias (30 + 3/ano, máx 90) — Lei 12.506/2011", "centavos": 750000, "condicional": false },
    { "verba": "13º salário proporcional", "base": "2/12 de R$ 5.000,00", "centavos": 83333, "condicional": false }
    // ... férias proporcionais (12/12 → 500000), 1/3 constitucional (166667),
    //     férias vencidas (condicional quando ferias_vencidas_nao_quitadas)
  ],
  "totais": {
    "verbas_trct_centavos": 1750000,         // soma das verbas do TRCT
    "fgts_deposito_rescisorio_centavos": 140000,
    "multa_fgts_40_centavos": 56000,         // 40% × depósito estimado
    "multa_fgts_estimada": true,             // false quando fgts_saldo informado
    "total_geral_bruto_centavos": 1806000    // TRCT + multa (caso real do smoke)
  },
  "avisos": ["Estimativa de verbas BRUTAS — não substitui o TRCT ..."],
  "args_base": { "salario_bruto": 5000, "data_admissao": "...", "data_demissao": "...", "motivo": "..." }
}
```

`content[0].text` = markdown com os MESMOS centavos formatados (`formatarBRL`).

## 2. Regras de cálculo (especificação formal)

Convenção geral: **aritmética em centavos inteiros**; arredondamento **half-up no TOTAL
da verba** a partir da fração exata do dia (`baseC / 30` — nunca truncar o dia antes
de multiplicar). Percentuais via helper inteiro: `pct(c, n) = floor((c*n + 50) / 100)`.

Datas processadas em **UTC** (diferenças são múltiplos exatos de 86.400.000 ms).

| Verba | Fórmula | Notas |
|---|---|---|
| Saldo de salário | `round(baseC/30 × dias_no_mês_da_demissão)` | dias do mês civil da demissão (projeção não altera) |
| Aviso indenizado | `round(baseC/30 × (30 + 3×anos_completos))`, teto 90 dias | Lei 12.506/2011; só em sem justa causa com aviso `indenizado`; **projeta o fim do contrato** (`projecao_fim_contrato`) |
| 13º proporcional | `round(baseC × avos/12)` | avos = meses de ≥15 dias entre `max(admissão, 1º/jan do ano da demissão)` e o fim projetado |
| Férias proporcionais + 1/3 | `round(baseC × avos/12)` e `pct(feriasC, 33)` | avos do período aquisitivo VIGENTE (início = admissão se 0 anos, senão último aniversário contratual) |
| Férias vencidas + 1/3 | igual à acima, sobre 12/12 | só se `ferias_vencidas_nao_quitadas = true` |
| FGTS sobre verbas | `pct(total_verbas_trct, 8)` | depósito rescisório (não é recebido na mão) |
| Multa 40% FGTS | `pct(saldo_informado + depósito, 40)`; sem saldo: `pct(depósito, 40)` | flag `multa_fgts_estimada` registra a condição |
| Pedido de demissão | sem aviso indenizado, sem projeção, sem multa 40% | saldo + 13º + férias proporcionais permanecem |

Contagem de avos (≥15 dias): `floor((fimEfetivo − inícioEfetivo) / 86.400.000) + 1 ≥ 15`.
⚠️ Diferença de `Date` em JS é milissegundos — comparar direto com 15 é o bug clássico
(corrigido; casos de regressão G e H na suíte).

## 3. Endpoints HTTP

| Rota | Método | Comportamento |
|---|---|---|
| `/mcp` | POST | Protocolo MCP (Streamable HTTP, stateless — 1 transport por requisição) |
| `/mcp` | GET/DELETE | 405 |
| `/health` | GET | `{ ok: true, app: "calculadora-rescisao-clt" }` |
| qualquer origem | — | Header `Origin` fora da allowlist → 403 (`ALLOWED_ORIGINS`, default: localhost, chatgpt.com, ab.chatgpt.com) |

Deploy: Vercel, `api/index.js` (`export default app`), `maxDuration: 30s`.
Local: `PORT=<n> node src/server.js`.

## 4. Widget (Apps SDK)

- Contrato: `_meta.ui.outputTemplate = "ui://widget/rescisao-clt.html"`; recurso com mimeType `text/html+skybridge`.
- Host injeta `window.openai.toolOutput` (o resultado da tool). O widget lê `structuredContent` e renderiza.
- Variações: `window.openai.callTool("calcular_rescisao", { ...args_base, motivo|aviso: novo })`; re-render com o novo `structuredContent`.
- Dark mode por `prefers-color-scheme`; números via `structuredContent` apenas (nunca recalcula no cliente).

## 5. Matriz de testes

| Grupo | Cobertura |
|---|---|
| Unitários (`node --test`, 14) | conversão BRL↔centavos (incl. casos sujos), formatação, Caso A (ano cheio), B (pedido de demissão), C (férias vencidas), D (aviso trabalhado), E (multa exata c/ saldo), F (base não divisível por 30), **G** (regressão avos <15 dias), **H** (fronteira exata 15/14 dias), validações |
| Smoke (`test/smoke-mcp.mjs`) | handshake MCP real → `_meta.ui.outputTemplate` → `resources/read` do widget (HTML com total e callTool) → `tools/call` com `structuredContent`/`args_base` conferidos → erro amigável |

## 6. Conformidade e riscos

- Submissão ao diretório: exige verificação de conta OpenAI (ação do Igor) — não automatizável.
- Requisições podem custar >1s só de cold start em serverless; `maxDuration 30` cobre o cálculo com folga (cálculo é O(meses do contrato)).
- Sem PII: a tool recebe apenas salário/datas/motivo; nada é persistido.
