# Rascunho de post — LinkedIn, TOM TÉCNICO (NÃO PUBLICAR AINDA)

> Status: RASCUNHO · 02/12/2026 05:41 (BRT) · Aprovação e publicação: só o Igor
> Público-alvo: engenheiros/arquitetos (Java, .NET, plataforma) e líderes técnicos.
> Imagem sugerida: o diagrama de arquitetura do repo (docs/ARQUITETURA.md) OU screenshot do widget com o JSON do structuredContent ao lado.

---

Construí um app do ChatGPT — servidor MCP em produção, não chatbot com prompt.

O caso de uso é mundano de propósito: calculadora de verbas rescisórias CLT. A pergunta "fui demitido sem justa causa, quanto recebo?" é uma keyword com volume real, e a resposta vira uma ferramenta com UI renderizada dentro da conversa.

Decisões de arquitetura que valem a troca de experiência:

**1. Protocolo antes de prompt.**
Tool única (`calcular_rescisao`) sobre MCP com transporte Streamable HTTP stateless — uma transport nova por requisição, o padrão que sobrevive em serverless. A descoberta não vem de magia: a `description` da tool é escrita com as frases que o usuário digita. O modelo escolhe a tool por texto; descrição técnica genérica = app que ninguém encontra.

**2. Aritmética monetária sem float.**
Tudo em centavos inteiros. Percentual com helper half-up em inteiros (`floor((c*n+50)/100)`) — nunca `c * 0.08`. Arredondamento no TOTAL da verba a partir da fração exata do dia (`base/30`), não por dia truncado: truncar antes de multiplicar acumula perda silenciosa (R$ 0,10 no saldo, R$ 1,50 num aviso de 45 dias — bug real que os fixtures pegaram).

**3. O bug de datas que passou por 2 revisões.**
Diferença de `Date` em JS é milissegundos. Eu comparava essa diferença com "≥15" como se fossem dias: qualquer 1 dia trabalhado no mês contava como avo inteiro de 13º/férias. Um contrato de 4 dias saía com 13º integral. Foi um teste de fronteira (15 vs 14 dias) que pegou — fixtures de ano cheio passavam por coincidência. Lição registrada: bug de unidade não se pega com happy path, se pega com fronteira.

**4. Uma resposta, duas representações.**
A tool devolve `content` (markdown, fallback universal) + `structuredContent` (JSON com os mesmos centavos) + `_meta.ui.outputTemplate → ui://widget/*.html`. O widget (vanilla JS inline, zero build) renderiza o painel em iframe sandbox e re-chama a tool via `window.openai.callTool` para simulações. Números nunca recalculam no cliente — texto e UI são só formatadores do mesmo payload.

**5. Serverless com as arestas cobertas.**
Handler Vercel com `maxDuration` explícito; allowlist de `Origin` contra DNS-rebinding (exigência de review do Apps SDK); erros de domínio como `{isError: true}` com mensagem em PT-BR; smoke test ponta a ponta com o client MCP oficial (handshake → resources/read → tools/call) antes de qualquer "funciona".

Resultado: 14 testes unitários verdes, smoke E2E, docs de arquitetura com ADRs e especificação técnica com as fórmulas formais — tudo no repo público.

O ponto que quero defender: **agentes e apps de IA são sistemas distribuídos comuns** — contratos explícitos, idempotência, testes de fronteira, observabilidade. O hype muda a interface; engenharia continua sendo engenharia.

Repo completo (arquitetura, spec técnica, testes, ADRs) nos comentários. Críticas ao design são bem-vindas — é pra isso que está público.

#MCP #ModelContextProtocol #IA #EngenhariaDeSoftware #ArquiteturaDeSoftware #LLM #IntegracaoContinua

---

## Notas de publicação (apagar antes de postar)
- [ ] Só publicar APÓS CA3/CA6 (widget testado no ChatGPT modo dev).
- [ ] Link do repo nos comentários (1 link, não no corpo).
- [ ] Versões alternativas: rascunho storytelling em docs/POST-LINKEDIN-RASCUNHO.md — escolher UMA por post; a outra vira o 2º post da sequência.
- [ ] Vídeo de 30s do widget + JSON do structuredContent visível = prova social técnica.
- [ ] Terça a quinta, 8h-10h.
