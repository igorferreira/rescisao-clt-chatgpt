# PRD — Calculadora de Rescisão CLT (chatgpt-app-rescisao)

> v1.0 · 02/12/2026 05:07 (BRT) · Status: APROVADO (decisões D1-D5 fechadas, Igor delegou ao orquestrador)
> Codinome provisório: `chatgpt-app-rescisao` — renomear a pasta + referências é 1 comando quando o Igor definir o nome oficial.
> Origem: reel edward.builds (Instagram) + reframe do Igor: o ROI é CURRÍCULO + LinkedIn + sustentar vaga Arquiteto IA R$ 18-24k (ideia I-007 em IDEIAS-GANHAR-DINHEIRO.md).

## 1. Visão
Um app do ChatGPT (Apps SDK / MCP) que calcula verbas rescisórias CLT no Brasil dentro da própria conversa — o usuário pergunta "quanto vou receber se for demitido sem justa causa?" e o app responde com o cálculo completo, verba por verba.

## 2. Problema
- Busca "calculadora rescisão CLT" tem volume enorme no Brasil; sites existentes são cheios de ads, desatualizados e não explicam.
- Nenhum app/plugin do ChatGPT domina esse nicho em PT-BR (janela de distribuição aberta — recomendação no meio da conversa).
- Para o Igor: artefato público raro que comprova execução em IA (Arquiteto de IA), alimenta o CV trilho A, o LinkedIn e entrevistas (Zenvia/Distrito e próximas).

## 3. Público
- Primário: trabalhador CLT demitido (ou prevendo demissão) que quer saber quanto vai receber.
- Secundário: recrutadores/tech leads que veem o post no LinkedIn e o app no ar (o "público" estratégico real do MVP).

## 4. Escopo do MVP
**Dentro:**
- MCP server com 1 tool: `calcular_rescisao` (salário bruto, datas admissão/demissão, motivo da saída, saldo FGTS opcional).
- Cálculo: saldo de salário, aviso prévio (indenizado/trabalhado), 13º proporcional, férias proporcionais + 1/3, férias vencidas + 1/3, multa 40% FGTS (e saque FGTS como item informativo).
- Motivos suportados no MVP: sem justa causa (iniciativa patrão) e pedido de demissão.
- Resposta estruturada (verba, base de cálculo, valor) que o ChatGPT apresenta na conversa.
- Repo público no GitHub + README de portfólio.
**Fora (MVP):**
- UI própria (componente visual no iframe do ChatGPT) — fase 2.
- Aviso prévio proporcional por tempo de serviço (art. 477 / lei 12.506) na versão MVP → fase 2 se simples.
- Justa causa, contrato determinado, acordo mútuo (477 §6º) → fases seguintes.
- Monetização/contas de usuário — não é objetivo (ROI é portfólio).
- Publicação no diretório do ChatGPT → fase 3 (depende de verificação de conta OpenAI — pode exigir ação do Igor).

## 5. Arquitetura (proposta)
- **Apps SDK (OpenAI)**: app = servidor MCP (Model Context Protocol) exposto em HTTPS + manifesto de submissão.
- **Linguagem:** TypeScript/Node (SDK de referência da OpenAI) — decisão D2.
- **Lógica de cálculo:** portada do skill `calculo-rescisao-clt` do Hermes (fonte das regras CLT), isolada em módulo puro e testável.
- **Deploy:** Cloudflare Workers ou Vercel (decisão D3) — HTTPS público exigido pelo ChatGPT.
- **Testes:** unitários do módulo de cálculo (contra casos do skill + exemplos manuais do Igor).

## 6. Fases SDD
- **001 — MVP conversacional:** MCP server + tool `calcular_rescisao` + testes + deploy + repo público (spec specs/001).
- **002 — UI no ChatGPT:** componente visual com o recibo da rescisão (tabela por verba).
- **003 — Publicação no diretório:** submissão, verificação OpenAI, keywords PT-BR na descrição.
- **004 — Posts LinkedIn + CV:** 2-3 posts (construção, lições, números) + linha no CV.

## 7. Premissas e riscos
- **Premissa:** contas Free do ChatGPT conseguem usar apps (a confirmar; se apps exigirem Plus, o alcance muda — risco R1).
- **R1:**Apps podem exigir assinatura paga para o usuário final → reduz "usuários reais" para o post; mitigar mostrando demonstração em vídeo.
- **R2:** verificação de desenvolvedor OpenAI pode pedir dados de empresa/individual — só o Igor executa (nada automático).
- **R3:** janela fecha (slots concorridos) — mitigado por nicho PT-BR mal servido.
- **R4:** regras CLT mudam (pisos, tabelas) — módulo de cálculo versionado, com fonte datada.

## 8. Métricas de sucesso
- MVP no ar com tool funcionando (verificação real no ChatGPT): sim/não.
- ≥ 1 post LinkedIn publicado com o app rodando.
- Nº de cálculos executados (se publicável) — métrica fase 3.
- Resultado estratégico: uso em entrevista/curriculo (sim/não).

## 9. Decisões fechadas (02/12/2026 05:07, Igor delegou ao orquestrador — "decisão mais técnica possível")
- **D1 — Nome:** app "Calculadora de Rescisão CLT" (nome = a query de busca; SEO direto). Repo: `rescisao-clt-chatgpt`.
- **D2 — Stack:** MCP SDK oficial (`@modelcontextprotocol/sdk`) + **JavaScript ESM puro** (evolução da recomendação TS: zero build-step, cold start mínimo em serverless, testes com `node:test` nativo). Aritmética em **centavos inteiros** (nunca float).
- **D3 — Deploy:** Vercel (conta/CLI já existem). MVP roda local (`node src/server.js`) com handler Vercel pronto em `api/`.
- **D4 — Regras de cálculo:** CLT genérica (Lei 12.506: aviso 30 + 3 dias/ano, máx 90). Aviso CCT FEAAC (39 dias) é caso-particular do Igor e NÃO entra no app público. Módulo portado do skill `calculo-rescisao-clt` com fixtures verificáveis centavo a centavo.
- **D5 — Repo:** público desde o primeiro push (portfólio), APÓS testes verdes; push só no fim da fase.
