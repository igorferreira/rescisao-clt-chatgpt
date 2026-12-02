# STUDY — chatgpt-app-rescisao

> Documento de ESTUDO do projeto (não é changelog). Cada passo do SDD gera entrada na Parte C.
> v0.1 · 02/12/2026

## Parte A — O que é SDD (Spec-Driven Development)

SDD é trabalhar de trás pra frente: antes de escrever código, escreve-se **o que** vai existir e **como saber que ficou pronto**. O ciclo:

1. **PRD** — a visão: problema, público, escopo, riscos, decisões abertas.
2. **Spec por fase** — contrato de verificação: user stories, requisitos, critérios de aceite (CA). Só se implementa com a spec APROVADA.
3. **Implementação** — a DevSquad executa a spec, nunca "o que achar melhor".
4. **Verificação** — checar cada CA, um a um. Sem CA verde, a fase não terminou.
5. **Registro** — cada passo entra na Parte C deste arquivo, com data/hora.

Neste projeto: a fase 001 é o MVP conversacional (tool de cálculo dentro do ChatGPT); 002 é a interface visual; 003 é publicar no diretório; 004 é colher o fruto (LinkedIn + CV).

## Parte B — Ferramentas e conceitos usados

### B1 — Apps SDK / "plugins" do ChatGPT
- **O que é:** framework oficial da OpenAI para construir apps que rodam DENTRO do ChatGPT. Substituiu os antigos "plugins" e os Custom GPTs como camada de extensão. Desde 17/12/2025 os desenvolvedores podem submeter apps para o diretório oficial do ChatGPT.
- **Como usaremos:** construir um app cujo servidor MCP expõe a tool `calcular_rescisao`. Quando o usuário fizer uma pergunta de rescisão, o ChatGPT pode recomendar/invocar nosso app e mostrar o resultado na conversa.

### B2 — MCP (Model Context Protocol)
- **O que é:** protocolo aberto (criado pela Anthropic, adotado pela OpenAI) que padroniza como modelos de IA chamam ferramentas externas. Um "servidor MCP" publica tools com nome, descrição e schema JSON.
- **Como usaremos:** nosso backend é um servidor MCP com uma tool. A descrição da tool usa as palavras que o povo digita ("rescisão", "demitido", "quanto vou receber") — isso é o "SEO" que faz o ChatGPT recomendar o app.

### B3 — Cálculo de rescisão CLT
- **O que é:** conjunto de verbas previstas na CLT (saldo de salário, aviso prévio, 13º proporcional, férias + 1/3, multa de 40% do FGTS...), com regras que dependem do motivo da saída.
- **Como usaremos:** a lógica já existe no skill `calculo-rescisao-clt` do Hermes (usado na rescisão real do Igor em nov/2026). Vamos portá-la para um módulo puro e testável, com casos reais como fixtures.

### B4 — DevSquad (perfis Hermes)
- **O que é:** squad de agentes especialistas do Igor: `devsquad-lead` (orquestra), `po`, `architect`, `backend`, `frontend`, `qa`, `devsecops`, `reviewer` — e o novo `devsquad-chatgpt-apps` (Gepeto), especialista em Apps SDK/MCP do ChatGPT.
- **Como usaremos:** fluxo `po → architect → backend → qa → reviewer`, com o Gepeto revisando tudo que for específico do Apps SDK (manifesto, schema da tool, guias de submissão).

### B5 — Deploy serverless (Vercel / Cloudflare)
- **O que é:** hospedagem que roda código sob demanda em HTTPS, sem servidor próprio.
- **Como usaremos:** publicar o servidor MCP em HTTPS público, requisito para o ChatGPT alcançar o app.

### B6 — Portfólio como ativo de carreira
- **O que é:** artefato público verificável (repo + app no ar + post) vale mais que auto-declaração no currículo.
- **Como usaremos:** README de portfólio, posts no LinkedIn e linha no CV "Arquiteto IA — autor de app publicado no diretório do ChatGPT".

## Parte C — Log dos passos do SDD

### Passo 001 — 02/12/2026 05:10 BRT
- **Pedido/decisão:** Igor aprovou a ideia (reel do edward.builds + reframe dele: ROI = currículo + LinkedIn) e mandou criar o projeto com SDD + DevSquad com agente especialista em apps do ChatGPT.
- **Feito:** pasta `~/projetos/chatgpt-app-rescisao/` criada; PRD.md v0.1 (DRAFT); spec 001-mvp-conversacional.md v0.1 (DRAFT); este STUDY; agente `devsquad-chatgpt-apps` (Gepeto) criado na DevSquad.
- **Decisões:** codinome provisório do projeto; 5 decisões abertas no PRD (D1-D5) aguardando o Igor.
- **Próximo passo:** Igor aprova/ajusta PRD + spec 001 e responde D1-D5 → só então a DevSquad implementa.
- **Estudo relacionado:** B1, B2, B4, B6.

### Passo 002 — 02/12/2026 05:07 BRT
- **Pedido/decisão:** Igor delegou as decisões técnicas ("decisão mais técnica possível") e mandou continuar.
- **Feito:** D1-D5 fechadas no PRD (nome "Calculadora de Rescisão CLT", JS ESM puro + MCP SDK, Vercel, regras CLT genéricas com Lei 12.506, repo público pós-testes); spec 001 → v1.0 APROVADA.
- **Estudo relacionado:** B1, B2, B5.

### Passo 003 — 02/12/2026 05:30 BRT (implementação fase 001)
- **Feito:** módulo puro `src/calculo.js` (centavos inteiros, projeção do aviso, avos ≥15 dias, multa FGTS); servidor MCP `src/server.js` (Streamable HTTP stateless + allowlist de Origin contra DNS-rebinding); handler Vercel; 12 testes `node:test` verdes (fixtures conferidos à mão); smoke ponta a ponta com o client MCP oficial OK.
- **Revisão Gepeto (devsquad-chatgpt-apps):** veredito CORRIGIR → 3 achados aplicados: (1) FGTS sem float (`pct()` inteiro half-up); (2) body vazio não estoura 500; (3) vercel.json moderno com maxDuration 30. Reteste: 12/12 + SMOKE OK.
- **Correção de convenção:** arredondamento do valor-dia passou a ser no TOTAL da verba (skill: "cada dia = base/30") — caso R$ 5.000/15 dias: R$ 2.500,00 e não R$ 2.499,90.
- **Verificação contra os CA:** CA1 ✅ (fixtures 100%); CA4 ✅ (repo público github.com/igorferreira/rescisao-clt-chatgpt, README ≤2min); CA5 ✅ (`npm test` 12/12). CA2 ⏳ (caso manual do Igor); CA3 ⏳ (preview no ChatGPT — ação do Igor).
- **Próximo passo:** Igor testa no ChatGPT (CA3) e fornece/confere um caso real (CA2) → fase 001 completa; depois spec 002 (UI) ou 003 (publicação).
- **Estudo relacionado:** B1, B2, B3, B4, B5.

### Passo 004 — 02/12/2026 05:15 BRT (rodada 2 de revisão — pedido do Igor)
- **Pedido:** "Devsquad corrige os erros antes de continuar."
- **Feito:** (1) os 3 achados da 1ª rodada verificados no código (pct() inteiro, body ?? {}, vercel.json moderno, allowlist Origin); (2) 2ª rodada com o Gepeto achou BUG GRAVE: avosComQuinzeDias comparava milissegundos com >=15 — qualquer 1 dia coberto contava como avo; (3) o teste de regressão expôs um 2º bug (meu): 13º contava avos desde 1º/jan mesmo com contrato começado no meio do ano → ancorado em max(admissão, 1º/jan); (4) 2 testes de regressão novos (casos G e H); (5) 14/14 testes verdes + smoke MCP OK; commit b2a9a7a no repo público.
- **Lição:** teste de fronteira (15/14 dias) é o que pega esse bug — fixtures "de ano cheio" passavam por coincidência.
- **Verificação contra os CA:** CA1 ✅ CA4 ✅ CA5 ✅ (agora 14 testes); CA2 ⏳ CA3 ⏳ (com o Igor).
- **Estudo relacionado:** B3.

### Passo 005 — 02/12/2026 05:25 BRT (fase 002 — UI visual)
- **Pedido:** Igor aprovou a spec 002 ("Aprovada") com as recomendações D6-D8 (vanilla JS, variação só aviso+motivo, sem landing).
- **Feito:** `src/widget.js` (HTML inline vanilla, dark mode, total em destaque, verbas, bloco multa FGTS, 4 botões de variação via window.openai.callTool); `src/server.js` (registerResource ui://widget/rescisao-clt.html mimeType text/html+skybridge; _meta.ui.outputTemplate na tool; structuredContent = retorno do cálculo + args_base); smoke-mcp.mjs estendido (valida template, recurso HTML, structuredContent/args_base). 14/14 testes + smoke OK. Revisão Gepeto 3ª rodada: LIBERADO (campos conferidos 1:1, escapes OK).
- **Verificação contra os CA:** CA7/CA8 ✅ automatizados no smoke; CA6 ⏳ (renderização real no ChatGPT — modo dev, ação do Igor).
- **Estudo relacionado:** B1 (Apps SDK UI), B3.

### Passo 006 — 02/12/2026 05:30 BRT (documentação completa)
- **Pedido:** Igor pediu docs de arquitetura, especificação técnica e docs SDD completos.
- **Feito:** docs/ARQUITETURA.md (componentes, fluxo de dados, contratos, 8 ADRs, segurança, limitações); docs/ESPECIFICACAO-TECNICA.md (schema entrada/saída campo a campo com exemplo real conferido por execução, fórmulas formais de cada verba, endpoints, contrato do widget, matriz de testes); PRD → v1.0 APROVADO; README com índice da documentação. Exemplo JSON da spec validado por execução real (avos_ferias 12, não 11 — corrigido antes de commitar).
- **Estudo relacionado:** B5.

### Passo 007 — 02/12/2026 05:45 BRT (auditoria de segurança — pedido do Igor)
- **Pedido:** "Vc rodou um agente de segurança nesse código?" — não tinha rodado; corrigido.
- **Feito:** (1) npm audit: zod <4.6.6 HIGH (exaustão de memória) → upgrade zod 4.6.7, 0 vulnerabilidades, testes/smoke continuam verdes; (2) varredura de segredos hardcoded: limpa; (3) auditoria com agente de segurança (devsecops-governance-senior; perfil devsquad-devsecops com state.db travado — storage_unavailable): veredito CORRIGIR não-bloqueante → aplicado: teto zod (salário/FGTS ≤ R$ 1 bi), limites de domínio no calculo.js (R$ 1 bi e 50 anos de horizonte, erro amigável), body limit 100kb, rate limit 30 req/min por IP no /mcp. XSS: BAIXO (textContent em tudo); injeção/vazamento: nenhuma superfície.
- **Verificação:** 15/15 testes (Caso I novo: limites) + smoke OK + npm audit 0.
- **Nota:** simulação de demissão futura continua permitida de propósito (caso de uso legítimo) — o guard é de horizonte (50 anos), não de data ≤ hoje.
- **Estudo relacionado:** B5.

### Passo 008 — 02/12/2026 05:47 BRT (plano de deploy Vercel — pedido do Igor)
- **Pedido:** "Pede ao devsquad para montar esse plano pra subir na vercel e deixar pendente somente o q eu tenho q fazer mesmo."
- **Feito:** Gepeto (devsquad-chatgpt-apps) montou docs/plano-deploy-vercel.md — seção (A) automatizável/pronto (tudo já no repo; aplicado: .vercel no .gitignore; regions gru1 anotado como opcional/Hobby-ignora) e seção (B) os 9 passos SÓ do Igor (login vercel → link → env ALLOWED_ORIGINS com o domínio final → deploy preview → curl /health → --prod → app no ChatGPT modo dev com /mcp → teste no chat → submissão ao diretório). Riscos: região gru1, cold start 1-3s, ALLOWED_ORIGINS com domínio exato, stateless sem sessões.
- **Estudo relacionado:** B4, B5.
