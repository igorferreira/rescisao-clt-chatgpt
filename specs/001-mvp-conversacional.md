# SPEC 001 — MVP conversacional: MCP server + tool calcular_rescisao

> v1.0 · 02/12/2026 05:07 (BRT) · Status: **APROVADA** — decisões D1-D5 fechadas pelo orquestrador (delegação do Igor: "decisão mais técnica possível")

## User stories
- **US1:** Como trabalhador CLT, quero perguntar no ChatGPT "quanto vou receber se for demitido sem justa causa, ganho R$ 5.000, entrei em 01/03/2021 e saio em 15/01/2027" e receber o total com o detalhe por verba.
- **US2:** Como trabalhador CLT, quero simular pedido de demissão para comparar quanto recebo em cada cenário.
- **US3:** Como recrutador, quero abrir o repo no GitHub e entender a arquitetura (MCP, testes, deploy) em 2 minutos de leitura.

## Requisitos funcionais
- **RF1:** Tool MCP `calcular_rescisao` com entrada: `salario_bruto` (obrigatório), `data_admissao`, `data_demissao`, `motivo` (`sem_justa_causa` | `pedido_demissao`), `fgts_saldo` (opcional), `aviso_previo` (`indenizado` | `trabalhado` | `auto`).
- **RF2:** Saída estruturada: lista de verbas (nome, base de cálculo, valor) + totais (bruto a receber, descontos INSS/IRRF estimados se aplicável, líquido estimado) + avisos ("estimativa, não substitui TRCT").
- **RF3:** Cálculos suportados: saldo de salário; aviso prévio; 13º proporcional; férias proporcionais + 1/3; férias vencidas + 1/3; multa 40% FGTS; saque FGTS (informativo, conforme motivo).
- **RF4:** Resposta em PT-BR, com valores em BRL e arredondamento em centavos (Decimal, nunca float).
- **RF5:** Erros amigáveis: datas inválidas, salário ≤ 0, motivo inválido.

## Requisitos não-funcionais
- **RNF1:** HTTPS público com cert válido (exigência do ChatGPT).
- **RNF2:** Resposta do tool < 2s no cold start.
- **RNF3:** Zero segredos no repo público; dados do usuário não persistidos (stateless).
- **RNF4:** Cobertura de testes do módulo de cálculo ≥ 90%.

## Critérios de aceite (contrato de verificação)
- **CA1:** `calcular_rescisao` responde corretamente aos casos de teste do skill `calculo-rescisao-clt` (portados como fixtures) — 100% de match em centavos.
- **CA2:** Caso manual do Igor conferido verba a verba (ex.: cenário da rescisão real dele, se ele fornecer).
- **CA3:** App responde no ChatGPT (modo dev/preview) a uma pergunta em linguagem natural e invoca o tool sem erro.
- **CA4:** Repo público no GitHub com README que explica arquitetura em ≤ 2 min de leitura + instruções de rodar local.
- **CA5:** `pytest`/`vitest` verde no CI local (comando único).

## Fora de escopo desta fase
UI visual no ChatGPT (spec 002), publicação no diretório (spec 003), justa causa/acordo/determinado, monetização.

## Decisões abertas (herdadas do PRD)
D2 (stack — recomendação TypeScript), D3 (deploy — recomendação Vercel), D4 (fonte das regras — portar skill), D5 (repo público).
